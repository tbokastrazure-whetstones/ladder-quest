/* =========================================================================
   エリアの一覧(マップで島を押すと出る画面)の上に、その島の絵を大きく出す
     ・背景はタイトルと同じ雲海の空
     ・まだ行けないエリアは、色を抜いて暗くする
   ========================================================================= */
(function(){
  'use strict';

  function bannerHTML(ar){
    const I = ISLES[ar.no];
    if(!I){
      return '';
    }
    const img = `<img class="aa-isle" src="${IMG_BASE}${I.img}" alt="" draggable="false">`;
    return `<div class="aa-banner">${img}</div>`;
  }

  const baseAreaHTML = areaHTML;
  areaHTML = function(ar){
    const h = baseAreaHTML(ar);
    // 最初の <section ...> の直後に絵を入れる
    const at = h.indexOf('>') + 1;
    return h.slice(0, at) + bannerHTML(ar) + h.slice(at);
  };

  /* ---------- 見た目 ---------- */

  const css = document.createElement('style');
  css.textContent = [
    `.aa-banner{position:relative;height:150px;margin:-4px -4px 8px;border-radius:14px;overflow:hidden;background:#2a5a9a url(${IMG_BASE}sky_wide.webp) center 45%/cover no-repeat;display:flex;align-items:center;justify-content:center}`,
    // 下の方をエリアの色で少しだけ染める
    '.aa-banner::after{content:"";position:absolute;inset:0;background:linear-gradient(to top,color-mix(in srgb,var(--area) 35%,transparent),transparent 60%);pointer-events:none}',
    '.aa-isle{position:relative;z-index:1;max-height:138px;max-width:70%;height:auto;filter:drop-shadow(0 10px 10px rgba(10,15,40,.4));animation:aaBob 6s ease-in-out infinite}',
    '@keyframes aaBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}',
    '.area.locked .aa-banner{filter:grayscale(.85) brightness(.75)}',
    '@media (min-width:700px){.aa-banner{height:190px}.aa-isle{max-height:176px}}',
  ].join('\n');
  document.head.appendChild(css);
})();
