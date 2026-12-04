/* =========================================================================
   その場チェック:操作盤を自分で触ったとき、依頼の条件が 1 行ずつ「できた」に変わる
     ・裏で「お手本の回路」を同じ操作で動かし(影の PLC)、出力が同じかを比べる
     ・条件の行は live-rules.js のきまり(この状態で・こうなれば)と、お手本と同じ動きのときだけ ✓
     ・まだ何も触っていないのに、お手本では止まっている出力が動いていたら赤で知らせる
       (ふだんから通っている b接点など)
     ・反応するのはプレイヤーが操作したときだけ。判定(動作試験)はこれまでどおり
   ========================================================================= */
(function(){
  'use strict';

  // ボタンをすぐ離す人もいるので短め(スマホのタップは 150ms ほど)
  const HOLD_MS = 100;
  // 行の順番のちがいで 1〜2 スキャンずれることがあるので、少し続いたら「ちがう」とする
  const MISMATCH_MS = 60;
  const IDLE_WARN_MS = 300;

  let LC = null;

  function rulesOf(st){
    if(!st || !window.LIVE_RULES){
      return null;
    }
    const base = String(st.id).split('#')[0];
    return LIVE_RULES[base] || null;
  }

  // 'I0.0=1 Q0.0=0 DPL=3' を読む
  function parseCond(s){
    return String(s || '').trim().split(/\s+/).filter(Boolean).map(tok=>{
      const m = /^([^=]+)=(\d+)$/.exec(tok);
      return m ? {k:m[1], v:Number(m[2])} : null;
    }).filter(Boolean);
  }

  function readKey(plc, k){
    // 電源:停電中は inputs.PWR が false(power.js)
    if(k === 'PWR'){
      return plc.inputs && plc.inputs.PWR === false ? 0 : 1;
    }
    if(/^(DSW|DPL|D\d+|C\d+)$/.test(k) && plc.val){
      return plc.val(k);
    }
    return plc.get(A(k)) ? 1 : 0;
  }

  function holds(plc, conds){
    return conds.every(c=>readKey(plc, c.k) === c.v);
  }

  /* ---------- 始める・やり直す ---------- */

  function start(){
    clearMarks();
    const st = G.stage;
    const rules = rulesOf(st);
    if(!rules || !G.prog){
      LC = null;
      return;
    }
    const P = prep(st);
    const sh = new PLC();
    let sph = null;
    if(usesPhys(st)){
      sph = cloneObj(G.phys) || physInit(st);
      physSensors(st, sph, sh);
    }
    initNC(st, sh);
    LC = {
      st,
      key:JSON.stringify(G.prog),
      answer:P.answer,
      // 比べるのは出力(Q)。数を使うステージは表示(DPL)も
      outs:P.io.filter(x=>/Q/.test(x.a)).map(x=>x.a),
      nums:st.xcards ? ['DPL'] : [],
      sh, sph,
      // 1行が配列なら、その中のどの場面もできたら ✓
      rows:rules.map(r=>({
        subs:(Array.isArray(r) ? r : [r]).map(makeSub),
        done:false,
      })),
      seen:new Set(),
      prev:{},
      next:{},
      shortSt:{},
      touched:false,
      miss:0,
      idleBad:0,
      ready:false,
    };
  }

  function makeSub(r){
    return {
      r,
      w:parseCond(r.w),
      t:parseCond(r.t),
      was:parseCond(r.was),
      // saw:続けている間に、それぞれ一度は見えること(点滅など)
      saw:(r.saw || []).map(parseCond),
      sawHit:[],
      ms:r.ms || HOLD_MS,
      hold:0,
      dirty:false,
      done:false,
    };
  }

  function cloneObj(o){
    try{
      return o ? JSON.parse(JSON.stringify(o)) : null;
    }catch(e){
      return null;
    }
  }

  /* ---------- 毎スキャン ---------- */

  function step(dt){
    if(!LC || LC.st !== G.stage){
      start();
      if(!LC){
        return;
      }
    }
    if(JSON.stringify(G.prog) !== LC.key){
      start();
      return;
    }
    const st = LC.st;
    const sh = LC.sh;
    // お手本も同じ入力で動かす(センサは自分の装置の位置で決まる)
    // 数字スイッチ(inputs.DSW)も入力といっしょに写る
    Object.assign(sh.inputs, G.plc.inputs);
    if(LC.sph){
      physSensors(st, LC.sph, sh);
      physStep(st, LC.sph, sh, dt);
    }
    sh.scan(LC.answer, dt);

    const sameBits = LC.outs.every(a=>!!G.plc.get(a) === !!sh.get(a));
    const sameNums = LC.nums.every(k=>readKey(G.plc, k) === readKey(sh, k));
    const same = sameBits && sameNums;
    LC.miss = same ? 0 : LC.miss + dt;
    const match = LC.miss < MISMATCH_MS;

    // 「一度でもこうなった」を覚える
    LC.rows.forEach(row=>{
      row.subs.forEach(sub=>{
        sub.was.forEach(c=>{
          if(readKey(G.plc, c.k) === c.v){
            LC.seen.add(c.k + '=' + c.v);
          }
        });
        (sub.r.press || []).forEach(p=>notePress(p));
        if(sub.r.short){
          noteShort(sub.r.short);
        }
      });
    });
    savePrev();

    LC.rows.forEach((row, i)=>{
      if(row.done){
        // できた行も、ちがう動きを見張り続ける必要はない
        return;
      }
      const prevDone = i > 0 && LC.rows[i - 1].done;
      row.subs.forEach(sub=>stepSub(sub, dt, match, prevDone));
      if(row.subs.every(s=>s.done)){
        row.done = true;
        markRow(i);
      }
    });

    checkIdle(dt);
    checkReady();
  }

  /* ---------- press:「表示が X のときに押した」 ----------
     press:['I0.5 DPL=27'] = I0.5 が OFF→ON になった瞬間、その直前に DPL=27 だった */

  function pressParts(p){
    const parts = String(p).trim().split(/\s+/);
    return {inp:parts[0], cond:parseCond(parts.slice(1).join(' '))};
  }

  function notePress(p){
    const {inp, cond} = pressParts(p);
    const before = LC.prev[p];
    const now = readKey(G.plc, inp) === 1;
    if(now && before && !before.inp && before.cond){
      LC.seen.add('press:' + p);
    }
    LC.next[p] = {inp:now, cond:holds(G.plc, cond)};
  }

  function savePrev(){
    LC.prev = LC.next;
    LC.next = {};
  }

  function pressOK(sub){
    return (sub.r.press || []).every(p=>LC.seen.has('press:' + p));
  }

  /* ---------- short:'I0.7' = 0.5秒より短く押して離したばかり(1秒以内) ---------- */

  const SHORT_MS = 500;
  const SHORT_KEEP_MS = 1000;

  function noteShort(inp){
    const now = readKey(G.plc, inp) === 1;
    const t = G.plc.time || 0;
    const st = LC.shortSt[inp] || {on:false, from:0, at:-1e9};
    if(now && !st.on){
      st.from = t;
    }
    if(!now && st.on && t - st.from < SHORT_MS){
      st.at = t;
    }
    st.on = now;
    LC.shortSt[inp] = st;
  }

  function shortOK(sub){
    const inp = sub.r.short;
    if(!inp){
      return true;
    }
    const st = LC.shortSt[inp];
    return !!st && !st.on && (G.plc.time || 0) - st.at <= SHORT_KEEP_MS;
  }

  function stepSub(sub, dt, match, prevDone){
    const wOK = sub.r.idle ? !LC.touched : holds(G.plc, sub.w);
    if(!wOK){
      sub.dirty = false;
      resetHold(sub);
      return;
    }
    // 「この状態のとき」が決まっている行だけ、途中のちがいを覚えておく
    // (いつでもの行は、その瞬間に同じ動きなら良い)
    if(!match && (sub.w.length > 0 || sub.r.idle)){
      sub.dirty = true;
    }
    if(sub.done){
      return;
    }
    const wasOK = sub.was.every(c=>LC.seen.has(c.k + '=' + c.v));
    const seqOK = !sub.r.seq || prevDone;
    if(sub.dirty || !match || !wasOK || !seqOK || !pressOK(sub) || !shortOK(sub) || !holds(G.plc, sub.t)){
      resetHold(sub);
      return;
    }
    sub.hold += dt;
    sub.saw.forEach((c, k)=>{
      if(holds(G.plc, c)){
        sub.sawHit[k] = true;
      }
    });
    const sawOK = sub.saw.every((c, k)=>sub.sawHit[k]);
    if(sub.hold >= sub.ms && sawOK){
      sub.done = true;
    }
  }

  function resetHold(sub){
    sub.hold = 0;
    sub.sawHit = [];
  }

  // まだ触っていないのに、お手本では止まっている出力が動いている
  function checkIdle(dt){
    let bad = null;
    if(!LC.touched){
      bad = LC.outs.find(a=>G.plc.get(a) && !LC.sh.get(a)) || null;
    }
    LC.idleBad = bad ? LC.idleBad + dt : 0;
    if(bad && LC.idleBad >= IDLE_WARN_MS){
      showWarn(`まだ何も押していないのに「${showName(LC.st, bad) || bad}」が動いています。ふだんから通っている接点(b接点の向き)を確かめよう`);
    }else if(!bad){
      showWarn('');
    }
  }

  function checkReady(){
    const all = LC.rows.length > 0 && LC.rows.every(r=>r.done);
    if(all && !LC.ready){
      LC.ready = true;
      document.querySelectorAll('[data-act="judge"]').forEach(b=>b.classList.add('lc-ready'));
      if(window.SFX){
        SFX.play('okbeep');
      }
      if(typeof toast === 'function'){
        toast('条件がぜんぶそろった。判定してみよう');
      }
    }
  }

  /* ---------- 画面 ---------- */

  function markRow(i){
    const li = document.querySelectorAll('.msteps li')[i];
    if(li){
      li.classList.add('lc-ok');
    }
    if(window.SFX){
      SFX.play('tick');
    }
  }

  function clearMarks(){
    document.querySelectorAll('.msteps li.lc-ok').forEach(li=>li.classList.remove('lc-ok'));
    document.querySelectorAll('.lc-ready').forEach(b=>b.classList.remove('lc-ready'));
    showWarn('');
  }

  function showWarn(text){
    let w = document.getElementById('lc-warn');
    if(!text){
      if(w){
        w.remove();
      }
      return;
    }
    const m = document.getElementById('machine');
    if(!m){
      return;
    }
    if(!w){
      w = document.createElement('div');
      w.id = 'lc-warn';
      m.prepend(w);
    }
    if(w.textContent !== text){
      w.textContent = text;
    }
  }

  /* ---------- 本体につなぐ ---------- */

  const baseScan = PLC.prototype.scan;
  PLC.prototype.scan = function(prog, dt){
    const r = baseScan.apply(this, arguments);
    if(this === G.plc && prog === G.prog && G.running && G.stage){
      step(dt || SCAN_MS);
    }
    return r;
  };

  // 自分で入力を変えた = 触った
  const baseSetIn = setIn;
  setIn = function(a, v){
    if(LC && G.plc && !!G.plc.inputs[a] !== !!v){
      LC.touched = true;
    }
    return baseSetIn.apply(this, arguments);
  };

  const baseReset = resetRun;
  resetRun = function(){
    const r = baseReset.apply(this, arguments);
    LC = null;
    clearMarks();
    return r;
  };

  // 荷台を手で置き直したら、お手本の装置も同じ位置に
  document.addEventListener('click', e=>{
    if(e.target.closest && e.target.closest('[data-pal-move]')){
      setTimeout(()=>{
        if(LC && LC.sph){
          LC.sph = cloneObj(G.phys) || LC.sph;
        }
      }, 0);
    }
  }, true);

  const css = document.createElement('style');
  css.textContent = [
    '.msteps li.lc-ok{background:linear-gradient(90deg,#e3f7e8,transparent);border-radius:6px}',
    '.msteps li.lc-ok::before{content:"✓";display:inline-block;width:18px;height:18px;margin-right:4px;border-radius:50%;background:#2fa65a;color:#fff;font-size:12px;line-height:18px;text-align:center;font-weight:900}',
    '#lc-warn{margin:0 0 6px;padding:6px 10px;border-radius:8px;background:#fde8e8;border:1px solid #e08585;color:#9b1c1c;font-size:12px;font-weight:700}',
    '[data-act="judge"].lc-ready{box-shadow:0 0 0 3px #2fa65a,0 0 14px #2fa65a;animation:lcpulse 1.4s ease-in-out infinite}',
    '@keyframes lcpulse{50%{box-shadow:0 0 0 3px #2fa65a,0 0 4px #2fa65a}}',
  ].join('\n');
  document.head.appendChild(css);

  window.LIVE_CHECK = {state:()=>LC};
})();
