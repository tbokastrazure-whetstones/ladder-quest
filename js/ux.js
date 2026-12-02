/* =========================================================================
   画面をすっきりさせる(減らす方向の直し)
     ・依頼は「目的+条件の頭2行」だけ見せ、残りとコツは「条件をすべて見る」で開く
     ・ヒントは下のバーの「ヒント」ボタン1つに(下の欄のヒントのタブはなくす)
     ・手札のコイルの段は、横スクロールにせず折り返す
   ========================================================================= */
(function(){
  'use strict';

  // 条件がこの数以上あれば、頭の2行だけ見せる
  const FOLD_AT = 3;
  const SHOW = 2;

  /* ---------- 依頼:要点だけ ---------- */

  const baseMissionRaw = missionRaw;
  missionRaw = function(st){
    if(!st.steps){
      return baseMissionRaw(st);
    }
    const n = st.steps.length;
    const fold = n >= FOLD_AT;
    const more = i=>fold && i >= SHOW ? ' class="mmore-i"' : '';
    const items = st.steps.map(([d, r], i)=>
      `<li${more(i)}><span class="mdo">${fillNames(st, d)}</span><span class="marr">→</span><span class="mres">${fillNames(st, r)}</span></li>`
    ).join('');
    let tip = '';
    if(st.tip){
      tip = `<div class="mtip${fold ? ' mmore-i' : ''}">${fillNames(st, st.tip)}</div>`;
    }
    let btn = '';
    if(fold){
      btn = `<button type="button" class="mtoggle" data-mtoggle="${n}">条件をすべて見る(${n})</button>`;
    }
    return `<div class="mgoal"><span class="chip">依頼</span>${esc(st.goal)}</div><ol class="msteps">${items}</ol>${tip}${btn}`;
  };

  document.addEventListener('click', e=>{
    const b = e.target.closest && e.target.closest('[data-mtoggle]');
    if(!b){
      return;
    }
    e.stopPropagation();
    const m = b.closest('.mission');
    if(!m){
      return;
    }
    const open = m.classList.toggle('mopen');
    b.textContent = open ? '閉じる' : `条件をすべて見る(${b.dataset.mtoggle})`;
  }, true);

  /* ---------- ヒント:下のバーのボタン1つに ---------- */

  function hintsHTML(){
    const st = G.stage;
    const rec = stRec(st.id);
    let h = `<h2>${ic('hint')} ヒント(${rec.hints}/${st.hints.length})</h2>`;
    for(let i = 0; i < rec.hints; i++){
      h += `<div class="hint"><b>ヒント${i + 1}</b> ${termify(esc(nameText(st, st.hints[i])))}</div>`;
    }
    if(rec.hints < st.hints.length){
      h += `<button class="btn" data-m="next">ヒント${rec.hints + 1}を見る(★3が消えます)</button>`;
    } else {
      h += '<div class="note">ヒントはここまで。「模範解答」ボタンで答えも見られます。</div>';
    }
    h += '<div class="acts"><button class="btn primary" data-m="close">閉じる</button></div>';
    return h;
  }

  function showHints(){
    if(!G.stage){
      return;
    }
    const bg = openModal(hintsHTML(), t=>{
      if(t.dataset.m !== 'next'){
        return;
      }
      openHint();
      bg.querySelector('.modal').innerHTML = hintsHTML();
    });
  }
  window.showHints = showHints;

  document.addEventListener('click', e=>{
    const b = e.target.closest && e.target.closest('.ctrlbar [data-tab="hint"]');
    if(!b){
      return;
    }
    e.stopPropagation();
    e.preventDefault();
    showHints();
  }, true);

  const baseRenderBottom = renderBottom;
  renderBottom = function(){
    if(G.tab === 'hint'){
      G.tab = 'task';
    }
    baseRenderBottom();
    const tab = document.querySelector('#bottom .tabs [data-tab="hint"]');
    if(tab){
      tab.remove();
    }
  };

  /* ---------- ラングはどのステージでも 256 本まで足せる(内部リレーの上限とそろえる) ----------
     ステージごとの上限(2〜3本など)だと、自分なりの組み方ができないため */
  const MAX_RUNGS = 256;
  const basePrep = prep;
  prep = function(st){
    const P = basePrep(st);
    if(P && P.maxRungs < MAX_RUNGS){
      P.maxRungs = MAX_RUNGS;
    }
    return P;
  };

  /* ---------- 箱の形の出力(タイマ・カウンタ・MOV など)の名前が上で切れないようにする ----------
     箱の名前(OUT T0 K30 など)は箱の上に書くので、1行目だと絵の上の端からはみ出す。
     そのラングだけ、絵の上に 10 の余白を足す。 */
  const TOP_PAD = 10;
  const baseRungSVG = rungSVG;
  rungSVG = function(rg, ri, st, opt){
    const s = baseRungSVG(rg, ri, st, opt);
    if(!rg.out || rg.out.t === 'COIL'){
      return s;
    }
    return s.replace(/viewBox="0 0 (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)"/, (m, w, h)=>{
      const nh = Number(h) + TOP_PAD;
      return `viewBox="0 -${TOP_PAD} ${w} ${nh}"`;
    });
  };

  /* ---------- ラングの上の「通電中 → …」:MOV・計算・RST でも正しい文にする ----------
     もとはコイル・タイマ以外をすべて「カウンタに1回数える信号」と書いていた */
  const KEEP_STATUS = ['COIL', 'TON', 'TOF', 'CTU', 'CTD'];
  const OP_WORD = {BCD:'表示用に変換', ADD:'足し算', SUB:'引き算', MUL:'掛け算', DIV:'割り算'};

  const baseRungStatusHTML = rungStatusHTML;
  rungStatusHTML = function(rg, res, blk){
    const o = rg.out;
    // カウンタの RST コイル(C0 RST)は「C0 ON」ではなく「C0 を 0 に戻す」
    if(res.power && o && o.t === 'COIL' && o.m === 'R' && /^C\d+$/.test(o.a || '')){
      return `${ic('check')} 通電中 → ${esc(o.a)} を 0 に戻す(RST)`;
    }
    if(!res.power || !o || KEEP_STATUS.includes(o.t)){
      return baseRungStatusHTML(rg, res, blk);
    }
    let what = '命令を実行';
    if(o.t === 'MOV'){
      what = '数を転送(MOV)';
    } else if(o.t === 'OP'){
      const op = String(o.a).split(',')[0];
      what = (OP_WORD[op] || '計算') + '(' + op + ')';
    }
    return `${ic('check')} 通電中 → ${what}`;
  };

  /* ---------- 比較・MOV・計算の箱の中の文字が、箱からはみ出さないようにする ----------
     長い式(数字SW−C0の数→D1 など)は、箱の幅に合わせて文字の間を詰める */
  const FIT_CLS = ['cmpt', 'movt'];

  function fitBoxTexts(svg){
    for(const cls of FIT_CLS){
      for(const t of svg.querySelectorAll('text.' + cls)){
        // 同じ高さにある、いちばん近い箱の幅を上限にする
        const box = boxUnder(svg, t);
        if(!box){
          continue;
        }
        const room = Number(box.getAttribute('width')) - 8;
        t.removeAttribute('textLength');
        if(t.getComputedTextLength() > room){
          t.setAttribute('textLength', room);
          t.setAttribute('lengthAdjust', 'spacingAndGlyphs');
        }
      }
    }
  }

  function boxUnder(svg, t){
    const tx = Number(t.getAttribute('x'));
    const ty = Number(t.getAttribute('y'));
    for(const r of svg.querySelectorAll('rect.cmpbox, rect.box')){
      const x = Number(r.getAttribute('x'));
      const y = Number(r.getAttribute('y'));
      const w = Number(r.getAttribute('width'));
      const h = Number(r.getAttribute('height'));
      if(tx > x && tx < x + w && ty > y && ty < y + h + 4){
        return r;
      }
    }
    return null;
  }

  // ラダー図が描かれるたびに(編集画面・模範解答など)合わせる
  const fitObs = new MutationObserver(()=>{
    requestAnimationFrame(()=>{
      for(const svg of document.querySelectorAll('svg.rung-svg:not([data-fit])')){
        svg.setAttribute('data-fit', '1');
        fitBoxTexts(svg);
      }
    });
  });
  fitObs.observe(document.body, {childList:true, subtree:true});

  /* ---------- ピンチで拡大・縮小しない ----------
     iPhone の Safari は viewport の指定を無視するので、2本指の操作も止める */
  document.addEventListener('gesturestart', e=>e.preventDefault());
  document.addEventListener('touchmove', e=>{
    if(e.touches && e.touches.length > 1){
      e.preventDefault();
    }
  }, {passive:false});

  /* ---------- 見た目 ---------- */

  const css = document.createElement('style');
  css.textContent = [
    // 指での拡大・縮小をしない(manipulation だとピンチの拡大が許されてしまうので、上下左右のスクロールだけ許す)
    'html,body{touch-action:pan-x pan-y}',
    // 依頼:たたんでいる間は、頭の2行とボタンだけ
    '.mission:not(.mopen) .mmore-i{display:none}',
    '.mission .mtoggle{display:inline-block;margin-top:3px;border:0;background:none;color:#2c63c2;font-size:12px;font-weight:800;padding:2px 0;cursor:pointer;text-decoration:underline}',
    // 手札:コイルの段は折り返す(横スクロールしない)
    '.hsec-row{flex-wrap:wrap}',
    '.hsec-row .s-coil .hand-row{overflow:visible;flex-wrap:wrap}',
    '.s-coil .hgrp{flex:1 1 auto}',
    '.s-coil .hgrp .gc{flex-wrap:wrap}',
  ].join('\n');
  document.head.appendChild(css);
})();
