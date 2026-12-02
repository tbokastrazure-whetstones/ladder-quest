/* =========================================================================
   タイトル画面の背景
     ・雲海の空の絵を敷く(横長の画面と縦長の画面で絵を変える)
     ・遠くに、ほかのエリアの島を小さく、かすませて浮かべる
   ========================================================================= */
(function(){
  'use strict';

  // 遠くの島: [島の番号, 左からの位置(%), 上からの位置(%), 幅(%), ゆれの遅れ(秒)]
  const FAR = [
    [2, 6, 40, 11, 0],
    [4, 19, 47, 8, 1.4],
    [5, 74, 36, 9, 0.7],
    [7, 86, 46, 10, 2.1],
    [8, 60, 50, 6, 3.0],
  ];

  function farHTML(){
    let h = '';
    for(const [no, x, y, w, d] of FAR){
      const I = ISLES[no];
      if(!I){
        continue;
      }
      const style = `left:${x}%;top:${y}%;--w:${w}%;animation-delay:-${d}s`;
      h += `<img class="tsky-isle" src="${IMG_BASE}${I.img}" alt="" draggable="false" style="${style}">`;
    }
    return `<div class="tsky-far">${h}</div>`;
  }

  function addSky(){
    const t = document.querySelector('.title-screen.tt2');
    if(!t || t.querySelector('.tsky-far')){
      return;
    }
    t.classList.add('tsky');
    t.insertAdjacentHTML('afterbegin', farHTML());
  }

  const baseShowTitle = showTitle;
  showTitle = function(){
    baseShowTitle();
    addSky();
  };
  // この部品が読み込まれる前にタイトルが出ていた場合
  addSky();

  /* ---------- 見た目 ---------- */

  const css = document.createElement('style');
  css.textContent = [
    // 横長の画面:横長の空の絵(地平線は上から48%くらい)
    `.title-screen.tt2.tsky{background:#2a5a9a url(${IMG_BASE}sky_wide.webp) center 40%/cover no-repeat}`,
    // 縦長の画面:縦長の空の絵
    `@media (max-aspect-ratio:1/1){.title-screen.tt2.tsky{background-image:url(${IMG_BASE}sky_tall.webp);background-position:center 45%}}`,
    '.tsky-far{position:absolute;inset:0;z-index:0;pointer-events:none;transition:opacity .45s ease}',
    '.tt2.parting .tsky-far{opacity:0}',
    // 遠くの島は、かすませて小さく、ゆっくり上下にゆれる
    '.tsky-isle{position:absolute;width:var(--w,10%);height:auto;transform:translate(-50%,-50%);opacity:.6;filter:blur(.8px) saturate(.7) brightness(1.08);animation:tskyBob 7s ease-in-out infinite}',
    '@keyframes tskyBob{0%,100%{margin-top:0}50%{margin-top:-6px}}',
    // 縦長の画面では、島を少し大きめにする(画面の幅がせまいため)
    '@media (max-aspect-ratio:1/1){.tsky-isle{width:calc(var(--w,10%) * 1.7)}}',
    // 明るい空でも文字が読めるよう、影を少し強める
    '.tt2.tsky .tt-head h1,.tt2.tsky .tt-sub{text-shadow:0 2px 0 rgba(15,20,45,.6),0 0 22px rgba(15,25,60,.75)}',
    '.tt2.tsky .tt-foot .cont{text-shadow:0 1px 3px rgba(15,25,60,.8)}',
  ].join('\n');
  document.head.appendChild(css);
})();
