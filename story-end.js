/* =========================================================================
   物語の背骨:マップの右上に「天空の大制御塔まで あと○島」
     島に電気が戻るほど塔が明るくなる。タップで物語の説明。
     エンディングの演出は ending.js
   物語:雷の夜、大制御塔は大地がくずれないよう、割れた大地を島ごとに
         空へ持ち上げて非常停止した。電気が戻ると「原点復帰」で地上へ戻す。
   ========================================================================= */
(function(){
  'use strict';

  // 大制御塔の手前にある島の数(エリア1〜12)
  const ISLES_BEFORE = 12;
  const TOWER_IMG = 'island13.webp';

  function bossCleared(no){
    return STAGES.some(s=>s.area === no && s.boss && isCleared(s.id));
  }

  function litCount(){
    let n = 0;
    for(let no = 1; no <= ISLES_BEFORE; no++){
      if(bossCleared(no)){
        n++;
      }
    }
    return n;
  }

  function goalHTML(){
    const n = litCount();
    const left = ISLES_BEFORE - n;
    const ratio = n / ISLES_BEFORE;
    // 電気が戻るほど、塔の絵が明るく・色づく
    const bright = (0.35 + ratio * 0.65).toFixed(2);
    const sat = (0.2 + ratio * 0.8).toFixed(2);
    const style = `filter:brightness(${bright}) saturate(${sat})`;
    let msg = `あと <b>${left}</b> 島`;
    if(G.save.ending){
      msg = '回路の大地';
    } else if(left <= 0){
      msg = '道が開いた!';
    }
    return `<button class="goal-tower" data-act="goal" type="button">`
      + `<img src="${IMG_BASE}${TOWER_IMG}" alt="" style="${style}" draggable="false">`
      + `<span class="gt-t"><small>天空の大制御塔まで</small>${msg}</span>`
      + `<span class="gt-bar"><i style="width:${Math.round(ratio * 100)}%"></i></span></button>`;
  }

  function goalModal(){
    const n = litCount();
    let h = `<h2>${ic('bolt')} 天空の大制御塔</h2>`;
    h += '<p>雷の夜、大制御塔は大地を守るため、雷の電気を割れた大地へ逃がして非常停止した。'
      + '電気をためた島々は、同じ電気をもつ地面と反発して(下じきでこすった髪の毛がういて逃げるのと同じ)、空にうかんでいる。</p>';
    h += '<p>島のボスの機械が動くと、橋や船も動きだし、次の島へ渡れるようになる。'
      + '島から島へ進んで塔までたどり着き、塔を再起動できれば、塔は<b>原点復帰</b>をして、島々の電気を少しずつ地面へ流し(アース)、もとの場所へ下ろせるという。</p>';
    h += `<p class="note">渡りきった島:${n} / ${ISLES_BEFORE}</p>`;
    let again = '';
    if(G.save.ending){
      again = '<button class="btn" data-m="ending">エンディングをもう一度見る</button>';
    }
    h += `<div class="acts">${again}<button class="btn primary" data-m="close">閉じる</button></div>`;
    openModal(h, t=>{
      if(t.dataset.m === 'ending'){
        closeModal();
        window.showEnding();
      }
    });
  }

  function addGoal(){
    if(!document.body.classList.contains('on-map')){
      return;
    }
    document.querySelectorAll('.goal-tower').forEach(e=>e.remove());
    const app = document.getElementById('app');
    if(!app){
      return;
    }
    app.insertAdjacentHTML('beforeend', goalHTML());
    // 上のバーのすぐ下に置く(スマホではバーの高さが変わるため測る)
    const bar = document.querySelector('.topbar');
    const g = document.querySelector('.goal-tower');
    if(bar && g){
      g.style.top = Math.round(bar.getBoundingClientRect().bottom + 6) + 'px';
    }
  }

  const baseShowMap = showMap;
  showMap = function(pro){
    baseShowMap(pro);
    addGoal();
  };

  document.addEventListener('click', e=>{
    const b = e.target.closest && e.target.closest('.goal-tower');
    if(!b){
      return;
    }
    e.stopPropagation();
    SFX.play('click');
    goalModal();
  }, true);

  const css = document.createElement('style');
  css.textContent = [
    '.goal-tower{position:fixed;right:10px;top:74px;z-index:25;display:flex;align-items:center;gap:6px;flex-wrap:wrap;width:150px;padding:6px 8px;border:0;border-radius:12px;background:rgba(15,25,60,.62);color:#fff;cursor:pointer;box-shadow:0 3px 10px rgba(0,0,0,.25);text-align:left}',
    '.goal-tower img{width:44px;height:auto}',
    '.goal-tower .gt-t{flex:1;font-size:13px;font-weight:900;line-height:1.25}',
    '.goal-tower .gt-t small{display:block;font-size:10px;font-weight:700;opacity:.85}',
    '.goal-tower .gt-bar{flex-basis:100%;height:5px;border-radius:3px;background:rgba(255,255,255,.2);overflow:hidden}',
    '.goal-tower .gt-bar i{display:block;height:100%;background:#ffd84d}',
  ].join('\n');
  document.head.appendChild(css);
})();
