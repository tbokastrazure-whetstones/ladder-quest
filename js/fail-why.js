/* =========================================================================
   不合格のわけ
     判定で落ちたとき、落ちた瞬間のラダー図を調べて
     「どのラングの、どの接点で電気が止まった(または通ってしまった)か」を
     リレーくんの言葉で説明する。
   ========================================================================= */
(function(){
  'use strict';

  // 判定で最後に動いた PLC を覚えておく(落ちた瞬間の状態がそのまま残る)
  let lastPLC = null;
  const origScan = PLC.prototype.scan;
  PLC.prototype.scan = function(prog, dt){
    lastPLC = this;
    return origScan.call(this, prog, dt);
  };

  const KIND = {NO:'a接点', NC:'b接点', P:'立ち上がり接点'};

  // マスの部品の呼び名(例:「PB1 の a接点」)
  function cellName(st, c){
    const k = KIND[c.t] || '接点';
    if(!c.a){
      return k;
    }
    return `${ioLabel(st, c.a)} の${k}`;
  }

  // 出力 a を動かしているラングの番号を全部さがす
  function rungsFor(prog, a){
    const list = [];
    prog.forEach((rg, i)=>{
      const o = rg.out;
      if(!o){
        return;
      }
      if(o.a === a || o.n === a){
        list.push(i);
      }
    });
    return list;
  }

  // ラングの中の部品マス(横線・空きは除く)を、通電の向きで分ける
  function partsOf(rg, vis){
    const open = [];
    const shut = [];
    rg.cells.forEach((row, r)=>{
      row.forEach((c, col)=>{
        if(!c || c.t === 'W'){
          return;
        }
        const item = {c, r, col};
        if(vis.closed[r][col]){
          shut.push(item);
        }else{
          open.push(item);
        }
      });
    });
    return {open, shut};
  }

  // 自分の出力の a接点がラングにあるか(自己保持)
  function hasSelfHold(rg, a){
    return rg.cells.some(row=>row.some(c=>c && c.t === 'NO' && c.a === a));
  }

  // テストで、落ちた時刻にボタンがもう離されているか
  function released(r){
    let any = false;
    let held = false;
    const now = {};
    r.steps.forEach(s=>{
      if(s.t > r.t){
        return;
      }
      for(const k in s.in){
        now[k] = s.in[k];
        if(s.in[k]){
          any = true;
        }
      }
    });
    for(const k in now){
      if(now[k] && kindOf(k) === 'I'){
        held = true;
      }
    }
    return any && !held;
  }

  function where(i, it){
    return `ラング${i + 1} の ${it.r + 1}行目・${it.col + 1}列目`;
  }

  // 説明の文(HTML)を作る。分からないときは空文字
  function explain(st, r){
    if(r.forbid || !r.addr || !lastPLC || !lastPLC.vis){
      return '';
    }
    const prog = G.prog;
    const name = esc(ioLabel(st, r.addr));
    const idx = rungsFor(prog, r.addr);
    const tips = [];

    if(idx.length === 0){
      tips.push(`<b>${name}</b> を動かす出力が、まだどのラングにもありません。右端に置こう。`);
      return box(tips);
    }
    if(idx.length > 1 && prog[idx[0]].out.t === 'COIL'){
      const nos = idx.map(i=>'ラング' + (i + 1)).join(' と ');
      tips.push(`<b>${name}</b> のコイルが ${nos} の2か所にあります(ダブルコイル)。下のラングの結果で上書きされるので、1か所にまとめよう。`);
    }

    const i = idx[idx.length - 1];
    const rg = prog[i];
    const vis = lastPLC.vis[i];
    if(!vis){
      return box(tips);
    }
    const p = partsOf(rg, vis);

    if(r.exp && !r.act){
      // つくはずが消えている:開いている接点が原因
      const list = p.open.slice(0, 3);
      if(list.length){
        list.forEach(it=>{
          tips.push(`${where(i, it)}:<b>${esc(cellName(st, it.c))}</b> が開いていて、ここで電気が止まっています。`);
        });
      }else if(rg.out.t !== 'COIL'){
        tips.push(`ラング${i + 1} に電気は届いています。タイマーやカウンタの設定値(時間・回数)を見直そう。`);
      }
      const selfHoldMissing = rg.out.t === 'COIL' && !hasSelfHold(rg, r.addr);
      if(selfHoldMissing && released(r)){
        tips.push(`この時はボタンがもう離されています。離しても <b>${name}</b> をつけたままにするには、<b>${name} の a接点</b>をボタンと並列に置く「自己保持」が必要です。`);
      }
    }else if(!r.exp && r.act){
      // 消えるはずがついている:閉じている接点を通って電気が届いた
      const list = p.shut.slice(0, 3).map(it=>esc(cellName(st, it.c)));
      if(list.length){
        tips.push(`ラング${i + 1} で、電気が ${list.join('、')} を通って <b>${name}</b> に届いています。`);
      }
      // 押していないボタンの b接点が電気を通している(a接点とb接点の取りちがえ)
      const ncIdle = p.shut.find(it=>it.c.t === 'NC' && it.c.a && kindOf(it.c.a) === 'I' && !lastPLC.get(it.c.a));
      if(ncIdle){
        const nm = esc(ioLabel(st, ncIdle.c.a));
        tips.push(`<b>b接点</b>は、<b>${nm}</b> を押して<b>いない</b>ときに電気を通します。押したときに動かしたいなら <b>a接点</b>にしよう。`);
      }else if(hasSelfHold(rg, r.addr)){
        tips.push(`自己保持の線を通って、電気が回り続けていませんか?止めるための <b>b接点</b>は、自己保持の並列部分の<b>外</b>(直列)に置こう。`);
      }else{
        tips.push(`止める条件(停止ボタンやセンサの <b>b接点</b>など)を、直列に入れよう。`);
      }
    }
    return box(tips);
  }

  function box(tips){
    if(!tips.length){
      return '';
    }
    const items = tips.map(t=>`<li>${t}</li>`).join('');
    return `<div class="why"><div class="why-h">どこがおかしい?</div><ul>${items}</ul></div>`;
  }

  // 不合格の画面に「どこがおかしい?」を足す
  const origFail = window.failHTML;
  window.failHTML = function(st, r){
    let extra = '';
    try{
      extra = explain(st, r);
    }catch(e){
      extra = '';
    }
    return origFail(st, r) + extra;
  };

  const css = document.createElement('style');
  css.textContent = [
    '.why{margin:10px 0 4px;padding:8px 10px;border-radius:10px;background:#fff7d6;border:1px solid #f0d36b;color:#4a3b00;font-size:13px;text-align:left}',
    '.why-h{font-weight:700;margin-bottom:4px;display:flex;align-items:center;gap:4px}',
    '.why-h svg{width:16px;height:16px}',
    '.why ul{margin:0;padding-left:18px}',
    '.why li{margin:3px 0;line-height:1.5}',
  ].join('\n');
  document.head.appendChild(css);
})();
