/* =========================================================================
   章ごとにマップの島を見せる
     ・今の章(行ける島がある、いちばん先の章)までの島だけをはっきり見せる
     ・次の章の島は雲の向こうの影(タップすると「第N章で行ける」とだけ出る)
     ・その先の章は見せない。Extra(エリア14)は行けるようになるまで秘密
     ・「天空の大制御塔まで あと N 島」は第3章に入るまで出さない
   島の並べ方は本体の layoutWorld のまま。その間だけ AREAS を見せる島に絞る。
   ========================================================================= */
(function(){
  'use strict';

  const TITLES = {1:'下の島々', 2:'数字の海', 3:'嵐の上の制御塔', 4:'地下工区'};

  function chapterOf(ar){
    if(ar.extra){
      return 4;
    }
    if(ar.no <= 5){
      return 1;
    }
    if(ar.no <= 9){
      return 2;
    }
    return 3;
  }

  // 行ける島がある、いちばん先の章
  function currentChapter(list){
    let cur = 1;
    list.forEach(ar=>{
      if(areaUnlocked(ar.no)){
        cur = Math.max(cur, chapterOf(ar));
      }
    });
    return cur;
  }

  function plan(list){
    const cur = currentChapter(list);
    const show = [];
    const fog = new Set();
    list.forEach(ar=>{
      const ch = chapterOf(ar);
      if(ch <= cur){
        show.push(ar);
        return;
      }
      // 次の章だけ影で見せる(Extra は見せない)
      if(ch === cur + 1 && ch !== 4){
        show.push(ar);
        fog.add(ar.no);
      }
    });
    return {cur, show, fog};
  }

  let FOG = new Set();

  const baseLayout = layoutWorld;
  layoutWorld = function(scroll){
    const all = AREAS.slice();
    const p = plan(all);
    FOG = p.fog;
    document.body.classList.toggle('ch-before3', p.cur < 3);
    AREAS.splice(0, AREAS.length, ...p.show);
    try{
      baseLayout(scroll);
    }finally{
      AREAS.splice(0, AREAS.length, ...all);
    }
    markFog();
  };

  function markFog(){
    document.querySelectorAll('#world .isl').forEach(b=>{
      const no = Number(b.dataset.no);
      // 第二部の階は「エリア14」ではなく「B1」と出す
      const area = AREAS.find(a=>a.no === no);
      const n = b.querySelector('.plate .n');
      if(area && area.floor && n){
        n.textContent = '地下工区 ' + area.floor;
        const t = b.querySelector('.plate .t');
        if(t){
          t.textContent = area.name.replace(area.floor + ' ', '');
        }
      }
      if(!FOG.has(no)){
        return;
      }
      const ar = AREAS.find(a=>a.no === no);
      const ch = ar ? chapterOf(ar) : 0;
      b.classList.add('fog');
      b.dataset.ch = ch;
      const plate = b.querySelector('.plate');
      if(plate){
        plate.innerHTML = `<span class="n">第${ch}章</span><span class="t">雲の向こう</span>`;
      }
      b.setAttribute('aria-label', `第${ch}章で行ける島`);
    });
  }

  // 影の島をタップしたら、一覧は開かずにひとことだけ
  document.addEventListener('click', e=>{
    const b = e.target.closest && e.target.closest('#world .isl.fog');
    if(!b){
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    const ch = Number(b.dataset.ch);
    toast(`第${ch}章「${TITLES[ch] || ''}」で行けるようになる`);
  }, true);

  window.CHAPTER_MAP = {chapterOf, currentChapter:()=>currentChapter(AREAS)};

  const css = document.createElement('style');
  css.textContent = [
    '.isl.fog{cursor:default}',
    '.isl.fog img{filter:grayscale(1) brightness(1.15) blur(1.5px);opacity:.6}',
    '.isl.fog .glow,.isl.fog .isl-next{display:none}',
    '.isl.fog::after{content:"";position:absolute;inset:-6% -10%;background:radial-gradient(ellipse at 50% 55%,rgba(255,255,255,.45),rgba(255,255,255,0) 70%);pointer-events:none}',
    '.isl.fog .plate{opacity:.75}',
    'body.ch-before3 .goal-tower{display:none}',
  ].join('\n');
  document.head.appendChild(css);
})();
