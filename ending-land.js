/* =========================================================================
   エンディングの大地:島々がそれぞれのくぼみ(や元の場所)へ下りる
     画像は land_wide(横長の画面)/ land_tall(縦長の画面)
     spots は画像のピクセル位置で、島 1〜12 の下りる場所
   ========================================================================= */
(function(){
  'use strict';

  const LANDS = {
    wide:{
      img:'land_wide.webp', w:1376, h:768,
      tower:[688, 340, 230],
      size:118,
      spots:[
        [690, 130], [510, 255], [410, 350], [965, 365],
        [1215, 410], [1040, 575], [688, 600], [868, 458],
        [350, 575], [1120, 250], [520, 455], [165, 440],
      ],
    },
    tall:{
      img:'land_tall.webp', w:768, h:1376,
      // 島がはまった後の絵(Gemini)。島 1〜12 はその絵の中の同じ建物の位置
      tower:[383, 640, 230],
      size:110,
      spots:[
        [170, 1170], [100, 700], [155, 630], [220, 800],
        [370, 870], [190, 960], [635, 660], [490, 520],
        [630, 1020], [590, 575], [540, 810], [400, 1090],
      ],
    },
  };

  // 大地の絵は縦長の 1 枚だけ使う(横長の画面では全体が入る大きさにする)
  function pick(){
    return LANDS.tall;
  }

  function wideScreen(){
    return innerWidth / innerHeight > 1;
  }

  // 背景と同じ大きさ・中央合わせで、画像の位置を画面の位置にする
  //   縦長の画面:画面いっぱい(cover)、横長の画面:全体が入る(contain)
  function toScreen(L, x, y){
    const sx = innerWidth / L.w;
    const sy = innerHeight / L.h;
    let s = Math.max(sx, sy);
    if(wideScreen()){
      s = Math.min(sx, sy);
    }
    const ox = (innerWidth - L.w * s) / 2;
    const oy = (innerHeight - L.h * s) / 2;
    return {x:ox + x * s, y:oy + y * s, s};
  }

  function setAt(el, L, x, y, size){
    const p = toScreen(L, x, y);
    el.style.left = p.x + 'px';
    el.style.top = p.y + 'px';
    el.style.width = (size * p.s) + 'px';
  }

  function place(wrap){
    const L = pick();
    const land = wrap.querySelector('.end-landimg');
    if(land){
      land.style.backgroundImage = `url(${IMG_BASE}${L.img})`;
      land.style.backgroundSize = wideScreen() ? 'contain' : 'cover';
    }
    wrap.querySelectorAll('.end-isle').forEach((el, i)=>{
      const sp = L.spots[i % L.spots.length];
      setAt(el, L, sp[0], sp[1], L.size);
    });
    const tw = wrap.querySelector('.end-tower');
    if(tw){
      setAt(tw, L, L.tower[0], L.tower[1], L.tower[2]);
    }
  }

  window.END_LAND = {place};

  const css = document.createElement('style');
  css.textContent = [
    // 大地の絵:下からせり上がりながら見えてくる
    '.end-landimg{position:absolute;inset:0;z-index:0;background:center/cover no-repeat;opacity:0;transform:translateY(25%);transition:opacity 3s ease .4s,transform 4.5s cubic-bezier(.45,0,.3,1) .4s}',
    '.end-wrap.st2 .end-landimg{opacity:1;transform:none}',
    // 下りた島は、岩の先がくぼみにはまるよう少し上にずらす
    '.end-wrap.st2 .end-isle,.end-wrap.st2 .end-tower{transform:translate(-50%,-68%)}',
    '.end-wrap.st2 .end-tower{transition:left 4s ease,top 4s ease,width 4s ease}',
    // はまったら島は消え、大地の絵の中の島(同じ場所に描かれている)に入れかわる
    '.end-wrap.st3 .end-isle,.end-wrap.st3 .end-tower{opacity:0;transition:opacity 2.5s ease}',
  ].join('\n');
  document.head.appendChild(css);
})();
