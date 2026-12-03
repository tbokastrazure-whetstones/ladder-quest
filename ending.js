/* =========================================================================
   エンディング(全クリの演出)
     ① 大制御塔に電気が戻る
     ② 原点復帰:島々が塔のまわりへ集まり、よりそう
     ③ 集まった島々がそろって下りる(大地がせり上がって島を受けとめる)
     ④ すき間がうまり、ひとつの大地「回路の大地」に
     ⑤ お礼と称号
   ページは自動で進む(「次へ」で早送りもできる)
   ========================================================================= */
(function(){
  'use strict';

  const ISLES_BEFORE = 12;
  const TOWER_IMG = 'island13.webp';
  const END_TITLE = '回路の大地の技能士';
  // 1 ページを見せる時間(ミリ秒)
  const PAGE_MS = 6000;

  const BASE_PAGES = [
    '天空の大制御塔に、電気が戻った。止まっていた塔が、もう一度動き出す。',
    '塔の画面に「原点復帰」の文字。塔が島々の電気を少しずつ地面へ流しはじめると、島々は塔のまわりへ集まってくる。',
    '反発する電気がぬけて、島々はそろってゆっくり下りていく。雷の夜に割れた大地が、もとの場所へ帰っていくんだ。',
    'すき間がうまって、島々はひとつの大地になった。<b>回路の島々</b>は、<b>回路の大地</b>にもどったんだ。',
    `ありがとう。きみの書いたラダー図が、ぜんぶの機械と、この大地を動かしたよ。<br>称号「<b>${END_TITLE}</b>」(1級相当)`,
  ];

  // 島の位置:ばらばら(x,y)と、塔のまわりに集まった形(cx,cy)
  function islePos(i, n){
    const ang = (i / n) * Math.PI * 2;
    // ばらばら:画面いっぱいの輪(少しずらす)
    const wob = (i % 3) * 3;
    const x = 50 + Math.cos(ang) * (38 + wob);
    const y = 36 + Math.sin(ang) * (24 + wob);
    // 集まった形:内側 6 島・外側 6 島の 2 重の輪
    const inner = i % 2 === 0;
    const ring = inner ? {rx:15, ry:8} : {rx:28, ry:14};
    const a2 = ang + (inner ? 0 : Math.PI / 6);
    const cx = 50 + Math.cos(a2) * ring.rx;
    const cy = 40 + Math.sin(a2) * ring.ry;
    return {x, y, cx, cy};
  }

  function islesHTML(){
    const nos = Object.keys(ISLES).map(Number).filter(n=>n >= 1 && n <= ISLES_BEFORE);
    let h = '';
    nos.forEach((no, i)=>{
      const p = islePos(i, nos.length);
      // 下にある島ほど手前に描く
      const z = Math.round(p.cy);
      const d = (i * 0.15).toFixed(2);
      const vars = `--x:${p.x}%;--y:${p.y}%;--cx:${p.cx}%;--cy:${p.cy}%;--d:${d}s;z-index:${z}`;
      h += `<img class="end-isle" src="${IMG_BASE}${ISLES[no].img}" alt="" draggable="false" style="${vars}">`;
    });
    h += `<img class="end-tower" src="${IMG_BASE}${TOWER_IMG}" alt="" draggable="false">`;
    return h;
  }

  function showEnding(){
    document.querySelectorAll('.end-wrap').forEach(e=>e.remove());
    const d = document.createElement('div');
    d.className = 'end-wrap';
    d.innerHTML = '<div class="end-glow"></div>'
      + `<div class="end-group">${islesHTML()}</div>`
      + '<div class="end-landimg"></div>'
      + '<div class="end-talk"></div>';
    document.body.appendChild(d);
    if(window.SFX){
      SFX.play('power');
    }
    // 島の人たちの声(islanders.js)を、お礼のページの前に入れる
    const PAGES = BASE_PAGES.slice(0, -1).concat(window.END_VOICES || [], BASE_PAGES.slice(-1));
    let i = 0;
    let timer = 0;
    const talk = d.querySelector('.end-talk');

    const draw = ()=>{
      const last = i >= PAGES.length - 1;
      talk.innerHTML = talkHTML(PAGES[i], last ? 'happy' : 'normal')
        + `<div class="coach-acts"><span class="coach-n">${i + 1} / ${PAGES.length}</span>`
        + `<button class="btn small primary" data-e="next">${last ? 'マップへ' : '次へ'}</button></div>`;
      // ページごとに演出の段階を進める
      for(let k = 1; k <= 4; k++){
        d.classList.toggle('st' + k, i >= k);
      }
      // 3 枚目から、島々がそれぞれの場所へ下りる
      if(i >= 2 && window.END_LAND){
        END_LAND.place(d);
      }
      if(i === 1 && window.SFX){
        SFX.play('relay');
      }
      if(i === 3 && window.SFX){
        SFX.play('chime');
      }
      clearTimeout(timer);
      if(!last){
        timer = setTimeout(next, PAGE_MS);
      }
    };

    const next = ()=>{
      if(!d.isConnected){
        return;
      }
      if(i >= PAGES.length - 1){
        clearTimeout(timer);
        d.remove();
        showMap();
        return;
      }
      i++;
      draw();
    };

    talk.addEventListener('click', e=>{
      if(e.target.closest('[data-e]')){
        next();
      }
    });
    draw();
    G.save.ending = true;
    persist();
  }
  window.showEnding = showEnding;

  // 最後のエリア(final:true)のボスを倒したら、合格画面に「エンディングへ」
  const baseOnClear = onClear;
  onClear = function(){
    const st = G.stage;
    baseOnClear();
    const ar = st && AREAS[st.area - 1];
    if(!st || !st.boss || !ar || !ar.final){
      return;
    }
    const acts = document.querySelector('.modal .acts');
    if(!acts){
      return;
    }
    const b = document.createElement('button');
    b.className = 'btn primary';
    b.textContent = 'エンディングへ';
    b.addEventListener('click', ev=>{
      ev.stopPropagation();
      closeModal();
      showEnding();
    });
    acts.appendChild(b);
  };

  const css = document.createElement('style');
  css.textContent = [
    `.end-wrap{position:fixed;inset:0;z-index:9000;background:#2a5a9a url(${IMG_BASE}sky_wide.webp) center/cover;overflow:hidden}`,
    `@media (max-aspect-ratio:1/1){.end-wrap{background-image:url(${IMG_BASE}sky_tall.webp)}}`,
    // 塔に電気が戻る光
    '.end-glow{position:absolute;left:50%;top:40%;width:10px;height:10px;border-radius:50%;transform:translate(-50%,-50%);box-shadow:0 0 0 0 rgba(255,224,120,0);animation:endPulse 2.4s ease-out .3s both}',
    '@keyframes endPulse{0%{box-shadow:0 0 0 0 rgba(255,224,120,.9)}100%{box-shadow:0 0 0 70vmax rgba(255,224,120,0)}}',
    // 島のまとまり(下りるときは全体で動く)
    '.end-group{position:absolute;inset:0;transition:transform 4.5s cubic-bezier(.45,0,.3,1)}',
    '.end-isle{position:absolute;left:var(--x);top:var(--y);width:min(17vw,140px);height:auto;transform:translate(-50%,-50%);transition:left 3.6s cubic-bezier(.5,0,.25,1) var(--d),top 3.6s cubic-bezier(.5,0,.25,1) var(--d),width 3.6s ease var(--d),filter 2s ease;animation:endBob 5s ease-in-out infinite;filter:brightness(.8) saturate(.7)}',
    '@keyframes endBob{0%,100%{margin-top:0}50%{margin-top:-8px}}',
    '.end-tower{position:absolute;left:50%;top:40%;z-index:41;width:min(26vw,210px);height:auto;transform:translate(-50%,-55%);filter:drop-shadow(0 0 28px rgba(255,216,77,.85))}',
    // ② 原点復帰:塔のまわりに集まり、ゆれが止まる
    '.end-wrap.st1 .end-isle{left:var(--cx);top:var(--cy);width:min(15vw,124px);animation:none;filter:none}',
    // ③ そろって下りる
    '.end-group{z-index:1}',
    // ③ 大地の絵は ending-land.js。④ 島の岩の下側がくぼみにとけこむ
    '.end-wrap.st3 .end-isle,.end-wrap.st3 .end-tower{-webkit-mask:linear-gradient(#000 55%,transparent 85%);mask:linear-gradient(#000 55%,transparent 85%)}',
    '.end-wrap.st3 .end-glow{animation:endPulse 2.4s ease-out both}',
    '.end-talk{position:absolute;z-index:60;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(94vw,560px);background:rgba(255,255,255,.95);border-radius:14px;padding:12px;box-shadow:0 6px 20px rgba(0,0,0,.3)}',
  ].join('\n');
  document.head.appendChild(css);
})();
