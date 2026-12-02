/* =========================================================================
   計算の命令(エリア8 から使う)
     ・BCD src dst :数を 7セグ表示用(BCD)に変えて送る。10 以上を表示するのに必要
     ・ADD a b dst :足し算(a + b → dst)
     ・SUB a b dst :引き算(a − b → dst。0 より小さくはしない)
   電気が届いている間、スキャンのたびに計算する(1回だけ足したいときは ↑接点で。三菱の ADDP と同じ考え)。
   表示 DPL は BCD で受け取る部品なので、MOV で 10 以上を送ると正しく出ない(E 表示)。
   手札は st.xcards.ops:['BCD C0 DPL', 'ADD D0 DSW D0'] のように決めたカードだけ。
   ========================================================================= */
(function(){
  'use strict';

  // MUL・DIV はエリア9から(DIV は割り切れない分を捨てる。0 で割るときは何もしない)
  const OPS = ['BCD', 'ADD', 'SUB', 'MUL', 'DIV'];
  const OP_NAME = {BCD:'BCD(表示用に変換)', ADD:'ADD(足し算)', SUB:'SUB(引き算)', MUL:'MUL(掛け算)', DIV:'DIV(割り算)'};
  const OP_SIGN = {ADD:'+', SUB:'−', MUL:'×', DIV:'÷'};

  /* ---------- PLC ---------- */

  const baseDoOut = PLC.prototype.doOut;
  PLC.prototype.doOut = function(o, p, dt){
    if(o && o.t === 'OP'){
      if(p){
        runOp(this, o.a.split(','));
      }
      return;
    }
    baseDoOut.call(this, o, p, dt);
    // MOV で表示へ 10 以上を送ると、BCD でないので正しく出ない
    if(o && o.t === 'MOV' && p){
      const [src, dst] = o.a.split(',');
      if(dst === 'DPL' && this.val(src) > 9){
        this.num.DPL = -1;
      }
    }
  };

  function runOp(plc, w){
    const op = w[0];
    if(op === 'BCD'){
      plc.num[w[2]] = Math.max(0, Math.min(99, plc.val(w[1])));
      return;
    }
    const a = plc.val(w[1]);
    const b = plc.val(w[2]);
    let v = 0;
    if(op === 'ADD'){
      v = a + b;
    } else if(op === 'SUB'){
      v = a - b;
    } else if(op === 'MUL'){
      v = a * b;
    } else if(op === 'DIV'){
      if(b === 0){
        return;
      }
      v = Math.floor(a / b);
    }
    plc.num[w[3]] = Math.max(0, Math.min(9999, v));
  }

  /* ---------- DSL:'BCD C0 DPL' / 'ADD D0 DSW D0' ---------- */

  const baseParseOut = parseOut;
  parseOut = function(s){
    const p = String(s == null ? '' : s).trim().split(/\s+/);
    if(OPS.includes(p[0])){
      return {t:'OP', a:p.join(',')};
    }
    return baseParseOut(s);
  };

  /* ---------- 見た目 ---------- */

  function opText(a){
    const w = a.split(',');
    const W = NUM_WORD;
    if(w[0] === 'BCD'){
      return W(w[1]) + '→' + W(w[2]);
    }
    const sign = OP_SIGN[w[0]];
    return W(w[1]) + sign + W(w[2]) + '→' + W(w[3]);
  }

  const baseOutSVG = outSVG;
  outSVG = function(o, x0, xR, y, st, ri){
    if(!o || o.t !== 'OP'){
      return baseOutSVG(o, x0, xR, y, st, ri);
    }
    const cx = (x0 + xR) / 2;
    const bw = 124;
    const bx = cx - bw / 2;
    let s = `<line x1="${x0}" y1="${y}" x2="${bx}" y2="${y}"/>`;
    s += `<rect class="ofill" x="${bx}" y="${y - 16}" width="${bw}" height="32" rx="4"/>`;
    s += `<rect class="box" x="${bx}" y="${y - 16}" width="${bw}" height="32" rx="4"/>`;
    s += `<line x1="${bx + bw}" y1="${y}" x2="${xR}" y2="${y}"/>`;
    s += `<text class="big" x="${cx}" y="${y - 21}" text-anchor="middle">${OP_NAME[o.a.split(',')[0]]}</text>`;
    s += `<text class="movt" x="${cx}" y="${y + 5}" text-anchor="middle">${esc(opText(o.a))}</text>`;
    return s;
  };

  // 7セグ:E は「正しく表示できない数」
  const baseUpdateMachineVis = updateMachineVis;
  updateMachineVis = function(){
    baseUpdateMachineVis();
    if(!G.plc || !G.plc.num || G.plc.num.DPL !== -1){
      return;
    }
    const d1 = document.getElementById('tr-dpl1');
    const d2 = document.getElementById('tr-dpl2');
    if(d1 && d2){
      d2.textContent = 'E';
      d1.textContent = '-';
      d2.classList.add('on');
      d1.classList.add('on');
    }
  };

  /* ---------- 手札 ---------- */

  const baseHandTools = handTools;
  handTools = function(st){
    const secs = baseHandTools(st);
    const list = st.xcards && st.xcards.ops;
    if(!list){
      return secs;
    }
    let coil = secs.find(s=>s.cls === 's-coil');
    if(!coil){
      coil = {title:'コイル', hint:'右端の「出力」に置く', cls:'s-coil', groups:[{label:'', items:[]}]};
      secs.splice(1, 0, coil);
    }
    for(const e of list){
      const a = e.split(' ').join(',');
      coil.groups[0].items.push({k:'OP|' + a, t:'MOV', a, name:e.split(' ')[0] + ' ' + opText(a)});
    }
    return secs;
  };

  const baseToolFor = toolFor;
  toolFor = function(where){
    const o = toolObj();
    if(o && o.t === 'OP'){
      return where === 'out';
    }
    return baseToolFor(where);
  };

  const basePlaceTool = placeTool;
  placeTool = function(ri, r, c, where){
    const o = toolObj();
    const rg = G.prog[ri];
    if(!o || o.t !== 'OP' || where !== 'out' || !rg){
      return basePlaceTool(ri, r, c, where);
    }
    if(outLocked(rg)){
      toast('この出力は固定されています');
      return true;
    }
    rg.out = {t:'OP', a:o.a};
    G.pop = `o-${ri}`;
    edited();
    return true;
  };

  /* ---------- ことば ---------- */

  Object.assign(TERMS, {
    'BCD':{yomi:'びーしーでぃー', plain:'数を「10の位」「1の位」の4本ずつの信号に分けて表す形。7セグ表示や数字スイッチはこの形でやりとりする。', ex:'10 以上を表示するときは、BCD 命令で変えてから送る(三菱:BCD D0 K2Y20)。'},
    'ADD・SUB':{yomi:'あど・さぶ', plain:'足し算と引き算の命令。電気が届いている間、スキャンのたびに計算する。', ex:'1回だけ足すには、↑接点(押した瞬間だけ)で動かす。'},
    'MUL・DIV':{yomi:'むる・でぃぶ', plain:'掛け算と割り算の命令。割り算は、割り切れない分(あまり)を捨てる。', ex:'三菱では MUL D0 K4 D2、DIV D0 K4 D2 のように書く。'},
    '工程番号':{yomi:'こうていばんごう', plain:'今どの手順を動かしているかを、1つの数(D10 など)で覚えるやり方。内部リレーをたくさん使うより、順番の多い機械をすっきり書ける。', ex:'D10=1 なら左へ、D10=2 なら待つ、D10=3 なら右へ。終わったら次の番号を MOV で入れる。'},
  });
  TERM_RE = buildTermRe();
})();
