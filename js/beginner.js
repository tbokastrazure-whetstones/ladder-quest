/* =========================================================================
   はじめての人の取っかかり
     ・なぞって置く:練習の最初の3問(0-2〜0-4)は、置く場所にうすい見本を出す。
       見本のマスをタップするだけで、その部品が置ける
     ・依頼の絵カード:はじまりの村と練習では、依頼の上に「何を → どうする」の絵を出す
   ========================================================================= */
(function(){
  'use strict';

  const GHOST_IDS = ['0-2', '0-3', '0-4'];
  const PIC_AREAS = [1];

  function ghostOn(st){
    return !!(st && GHOST_IDS.includes(st.id));
  }

  // 見本:模範解答の部品(そのマスがまだ空いているときだけ)
  function ghostCell(ri, r, c){
    const P = prep(G.stage);
    const rg = P.answer[ri];
    if(!rg || !rg.cells[r]){
      return null;
    }
    const cell = rg.cells[r][c];
    if(!cell || (cell.t !== 'NO' && cell.t !== 'NC')){
      return null;
    }
    const now = G.prog[ri] && G.prog[ri].cells[r] ? G.prog[ri].cells[r][c] : null;
    if(now && now.t !== 'W'){
      return null;
    }
    return cell;
  }

  function ghostOut(ri){
    const rg = prep(G.stage).answer[ri];
    if(!rg || !rg.out || (G.prog[ri] && G.prog[ri].out)){
      return null;
    }
    return rg.out;
  }

  /* ---------- 見本を描く ---------- */

  const baseRungSVG = rungSVG;
  rungSVG = function(rg, ri, st, opt){
    const s = baseRungSVG(rg, ri, st, opt);
    if((opt && opt.readonly) || !ghostOn(G.stage) || typeof ri !== 'number'){
      return s;
    }
    const {X0, CW, OW, TOP, RH} = GEO;
    const C = rg.cells[0].length;
    let g = '<g class="ghost" pointer-events="none">';
    for(let r = 0; r < rg.cells.length; r++){
      for(let c = 0; c < C; c++){
        const cell = ghostCell(ri, r, c);
        if(cell){
          g += contactSVG(cell, X0 + c * CW, TOP + r * RH, st);
        }
      }
    }
    const o = ghostOut(ri);
    if(o){
      const xO = X0 + C * CW;
      g += outSVG(o, xO, xO + OW, TOP, st, ri);
    }
    g += '</g>';
    return s.replace(/<\/svg>$/, g + '</svg>');
  };

  /* ---------- 見本のマスをタップしたら置く ---------- */

  function place(key, ri, r, c, where){
    G.tool = key;
    placeTool(ri, r, c, where);
    G.tool = null;
    renderEditor();
  }

  const baseClick = onStageClick;
  onStageClick = function(e){
    const t = e.target.closest && e.target.closest('[data-act]');
    if(t && !G.tool && ghostOn(G.stage)){
      const ri = +t.dataset.ri;
      const r = +t.dataset.r;
      const c = +t.dataset.c;
      if(t.dataset.act === 'cell'){
        const cell = ghostCell(ri, r, c);
        if(cell){
          place(cell.t + '|' + cell.a, ri, r, c, 'cell');
          return;
        }
      }
      if(t.dataset.act === 'out'){
        const o = ghostOut(ri);
        if(o && o.t === 'COIL'){
          place('COIL|' + o.a, ri, 0, 0, 'out');
          return;
        }
      }
    }
    return baseClick(e);
  };

  // 見本があることを、依頼のコツに書いておく
  for(const st of (window.PRACTICE || [])){
    if(GHOST_IDS.includes(st.id)){
      st.tip = 'うすく見えている部品のマスをタップすると、そのまま置けます。' + (st.tip || '');
    }
  }

  /* ---------- 依頼の絵カード ---------- */

  const ICON = {
    pb:'<circle cx="16" cy="18" r="10" fill="#22b573" stroke="#157a4b" stroke-width="2"/><rect x="5" y="25" width="22" height="5" rx="2" fill="#6b7385"/>',
    sw:'<rect x="4" y="10" width="24" height="14" rx="7" fill="#d9dee8"/><circle cx="21" cy="17" r="6" fill="#24305e"/>',
    sensor:'<rect x="6" y="8" width="20" height="18" rx="3" fill="#6b7385"/><circle cx="16" cy="17" r="4" fill="#ff5d5d"/>',
    lamp:'<circle cx="16" cy="15" r="10" fill="#ffd84d" stroke="#b88a14" stroke-width="2"/><rect x="12" y="25" width="8" height="5" fill="#6b7385"/>',
    motor:'<circle cx="16" cy="17" r="11" fill="#2c63c2"/><text x="16" y="21.5" text-anchor="middle" font-size="12" font-weight="900" fill="#fff">M</text>',
    cylinder:'<rect x="3" y="11" width="18" height="12" rx="2" fill="#6b7385"/><rect x="21" y="15" width="9" height="4" fill="#24305e"/>',
  };

  function devIcon(type){
    const body = ICON[type] || ICON.lamp;
    return `<svg viewBox="0 0 32 32" class="mpic-i">${body}</svg>`;
  }

  function picsHTML(st){
    const ins = [];
    const outs = [];
    for(const d of (st.machine || [])){
      if(!d.a || d.type === 'trainer'){
        continue;
      }
      const name = showName(st, A(d.a)) || '';
      const item = `<span class="mpic">${devIcon(d.type)}<small>${esc(name)}</small></span>`;
      if(['pb', 'sw', 'sensor'].includes(d.type)){
        ins.push(item);
      } else {
        outs.push(item);
      }
    }
    if(!ins.length || !outs.length){
      return '';
    }
    return `<div class="mpics"><span class="mpg">${ins.join('')}</span><b class="mpa">で</b><span class="mpg">${outs.join('')}</span><b class="mpa">を動かす</b></div>`;
  }

  const baseMissionRaw = missionRaw;
  missionRaw = function(st){
    const h = baseMissionRaw(st);
    if(!st || st.tutorial || !(PIC_AREAS.includes(st.area))){
      return h;
    }
    return picsHTML(st) + h;
  };

  /* ---------- 見た目 ---------- */

  const css = document.createElement('style');
  css.textContent = [
    '.rung-svg .ghost{opacity:.28}',
    '@media (prefers-reduced-motion:no-preference){ .rung-svg .ghost{animation:ghostPulse 1.6s ease-in-out infinite} }',
    '@keyframes ghostPulse{0%,100%{opacity:.18}50%{opacity:.42}}',
    '.mpics{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:0 0 4px;padding:4px 6px;background:#f6f7fb;border-radius:8px}',
    '.mpg{display:flex;gap:6px}',
    '.mpic{display:flex;flex-direction:column;align-items:center;font-size:10px;font-weight:800;color:#24305e;line-height:1.2}',
    '.mpic-i{width:28px;height:28px}',
    '.mpa{font-size:12px;color:#8a6212}',
  ].join('\n');
  document.head.appendChild(css);
})();
