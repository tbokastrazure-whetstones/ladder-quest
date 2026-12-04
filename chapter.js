/* =========================================================================
   章の区切り(3級・2級・1級の区切りで、章の終わりと次の章の始まり)
     第1章 エリア1〜5(3級相当)  終わり:下の島々を渡りきり、遠くに塔が見える
     第2章 エリア6〜9(2級相当)  終わり:造船所の船が完成
     第3章 エリア10〜13(1級相当) 終わり:エンディング(ending.js)
   章の最後のボスを倒すと、合格画面に「第N章のおわりへ」が出る。
   見た章は G.save.chapters に残し、マップの設定から見直せるようにはしない(小さく作る)。
   ========================================================================= */
(function(){
  'use strict';

  const PAGE_MS = 6500;

  const CHAPTERS = [
    {
      no:1, last:5, areas:[1, 2, 3, 4, 5], grade:'3級相当',
      title:'下の島々',
      end:[
        '砦の機械が動いた。村から森、信号の塔、谷、砦へ。下の 5 つの島を、ぜんぶ渡りきった。',
        '見上げると、雲の切れ間に天空の大制御塔。でも、そこへ続く道はまだない。',
        'ボタン、自己保持、タイマ、往復、非常停止。機械を動かす基本は、もうきみの手の中にある。',
      ],
      cert:'自己保持・タイマ・サイクル動作・非常停止',
      next:{
        no:2, title:'数字の海',
        pages:[
          '砦の物見台から見えたのは、もっと高いところにうかぶ島々。洞窟、港、検査場、造船所。',
          'あの島々の機械は、回数を数え、数字で動く。押しボタンとランプだけでは、もう直せない。',
          'カウンタと数字の命令を覚えて、上の島々へ行こう。第2章のはじまりだ。',
        ],
      },
    },
    {
      no:2, last:9, areas:[6, 7, 8, 9], grade:'2級相当',
      title:'数字の海',
      end:[
        '造船所の機械が動いた。洞窟から港、検査場、造船所まで、数字の島々も渡りきった。',
        '造船所には、一隻の船ができあがっていた。「海に浮かべる日まで、空を行く船にしよう」と船大工が笑う。',
        '数える、くらべる、表示する、工程の番号で動かす。2 級の道具がそろった。',
      ],
      cert:'カウンタ・数値の転送と比較・表示・工程番号',
      next:{
        no:3, title:'嵐の上の制御塔',
        pages:[
          'できあがった船で、いちばん高い空へ。そこは、雷の夜から嵐がやまない場所だった。',
          '製鉄所、嵐の工場、時計塔、そして天空の大制御塔。機械は品種を見分け、異常を知らせ、モードを切りかえる。',
          '1 級の制御で、塔をもう一度動かそう。第3章、最後の章のはじまりだ。',
        ],
      },
    },
  ];
  window.CHAPTERS = CHAPTERS;

  function seen(no){
    G.save.chapters = G.save.chapters || {};
    return !!G.save.chapters[no];
  }

  function markSeen(no){
    G.save.chapters = G.save.chapters || {};
    G.save.chapters[no] = true;
    persist();
  }

  // 章の島を弧に並べ、渡ってきた道を島から島へ点線でたどる
  function islesHTML(ch){
    const n = ch.areas.length;
    let lines = '';
    let imgs = '';
    let prev = null;
    ch.areas.forEach((no, i)=>{
      const isle = ISLES[no];
      if(!isle){
        return;
      }
      const t = n === 1 ? 0.5 : i / (n - 1);
      const x = 12 + t * 76;
      const y = 62 - Math.sin(t * Math.PI) * 10;
      const d = (0.6 + i * 0.5).toFixed(1);
      if(prev){
        lines += `<line x1="${prev[0]}" y1="${prev[1]}" x2="${x}" y2="${y}" style="--d:${d}s"/>`;
      }
      prev = [x, y];
      imgs += `<img class="ch-isle" src="${IMG_BASE}${isle.img}" alt="" draggable="false" style="left:${x}%;top:${y}%;--d:${d}s">`;
    });
    const tower = `<img class="ch-tower" src="${IMG_BASE}island13.webp" alt="" draggable="false">`;
    return `<svg class="ch-lines" viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>${imgs}${tower}`;
  }

  function certHTML(ch){
    return `<div class="ch-cert"><div class="ch-cert-h">第${ch.no}章 クリア</div>`
      + `<div class="ch-cert-g">${esc(ch.grade)}</div>`
      + `<div class="ch-cert-s">身につけたこと:${esc(ch.cert)}</div></div>`;
  }

  // ページを順に見せる。done はすべて見終わったとき
  function play(wrap, pages, done){
    const talk = wrap.querySelector('.ch-talk');
    let i = 0;
    let timer = 0;
    const draw = ()=>{
      const last = i >= pages.length - 1;
      talk.innerHTML = talkHTML(pages[i], last ? 'happy' : 'normal')
        + `<div class="coach-acts"><span class="coach-n">${i + 1} / ${pages.length}</span>`
        + `<button class="btn small primary" data-c="next">次へ</button></div>`;
      clearTimeout(timer);
      if(!last){
        timer = setTimeout(next, PAGE_MS);
      }
    };
    const next = ()=>{
      if(!wrap.isConnected){
        return;
      }
      clearTimeout(timer);
      if(i >= pages.length - 1){
        done();
        return;
      }
      i++;
      draw();
    };
    talk.onclick = e=>{
      if(e.target.closest('[data-c]')){
        next();
      }
    };
    draw();
  }

  function showChapterEnd(ch){
    document.querySelectorAll('.ch-wrap').forEach(e=>e.remove());
    const d = document.createElement('div');
    d.className = 'ch-wrap';
    d.innerHTML = `<div class="ch-title">第${ch.no}章 ${esc(ch.title)} ― おわり</div>`
      + `<div class="ch-stage">${islesHTML(ch)}</div><div class="ch-talk"></div>`;
    document.body.appendChild(d);
    if(window.SFX){
      SFX.play('power');
    }
    markSeen(ch.no);
    const pages = ch.end.concat([certHTML(ch)]);
    play(d, pages, ()=>showChapterStart(d, ch.next));
  }
  window.showChapterEnd = showChapterEnd;
  // 第二部のプロローグ(part2.js)でも同じページ送りを使う
  window.CHAPTER_PLAY = play;

  // 次の章のはじまり:暗い幕に章の名前、そのあと物語
  function showChapterStart(d, nx){
    d.classList.add('ch-next');
    d.querySelector('.ch-title').textContent = `第${nx.no}章 ${nx.title}`;
    d.querySelector('.ch-stage').innerHTML = `<div class="ch-big">第${nx.no}章<b>${esc(nx.title)}</b></div>`;
    if(window.SFX){
      SFX.play('chime');
    }
    play(d, nx.pages, ()=>{
      d.remove();
      showMap();
    });
  }

  // 章の最後のボスを倒したら、合格画面に「第N章のおわりへ」
  const baseClear = onClear;
  onClear = function(){
    const st = G.stage;
    baseClear.apply(this, arguments);
    if(!st || !st.boss){
      return;
    }
    const ch = CHAPTERS.find(c=>c.last === st.area);
    const acts = document.querySelector('.modal .acts');
    if(!ch || !acts){
      return;
    }
    const b = document.createElement('button');
    b.className = 'btn primary';
    b.textContent = seen(ch.no) ? `第${ch.no}章のおわりを見る` : `第${ch.no}章のおわりへ`;
    b.addEventListener('click', ev=>{
      ev.stopPropagation();
      closeModal();
      showChapterEnd(ch);
    });
    acts.appendChild(b);
  };

  const css = document.createElement('style');
  css.textContent = [
    `.ch-wrap{position:fixed;inset:0;z-index:9000;background:#2a5a9a url(${IMG_BASE}sky_wide.webp) center/cover;overflow:hidden;transition:background-color 1.2s}`,
    `@media (max-aspect-ratio:1/1){.ch-wrap{background-image:url(${IMG_BASE}sky_tall.webp)}}`,
    '.ch-title{position:absolute;left:0;right:0;top:calc(14px + env(safe-area-inset-top));text-align:center;color:#fff;font-weight:900;font-size:15px;letter-spacing:.1em;text-shadow:0 1px 4px rgba(0,0,0,.6)}',
    '.ch-stage{position:absolute;inset:0}',
    '.ch-lines{position:absolute;inset:0;width:100%;height:100%}',
    // 渡ってきた道:点線が島から島へ順に現れる
    '.ch-lines line{stroke:#fff;stroke-width:.6;stroke-dasharray:1.2 1.4;stroke-linecap:round;opacity:0;animation:chRoute .8s ease forwards var(--d)}',
    '@keyframes chRoute{to{opacity:.9}}',
    '.ch-isle{position:absolute;width:min(17vw,130px);transform:translate(-50%,-50%);opacity:0;animation:chIn .9s ease forwards calc(var(--d) - .5s)}',
    '@keyframes chIn{from{opacity:0;margin-top:20px}to{opacity:1;margin-top:0}}',
    // 遠くに見える大制御塔(まだたどり着けない)
    '.ch-tower{position:absolute;left:50%;top:22%;width:min(14vw,110px);transform:translate(-50%,-55%);opacity:.55;filter:blur(.6px) brightness(.85)}',
    '.ch-talk{position:absolute;z-index:5;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(94vw,560px);background:rgba(255,255,255,.95);border-radius:14px;padding:12px;box-shadow:0 6px 20px rgba(0,0,0,.3)}',
    '.ch-cert{border:3px double #b8902e;border-radius:10px;padding:10px 12px;text-align:center;background:#fffaf0}',
    '.ch-cert-h{font-weight:900;font-size:16px;color:#24305e}',
    '.ch-cert-g{font-size:22px;font-weight:900;color:#b8902e;margin:4px 0}',
    '.ch-cert-s{font-size:12px;color:#555}',
    // 次の章:暗い幕
    '.ch-wrap.ch-next{background-image:none;background-color:#0f1630}',
    '.ch-big{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);color:#fff;text-align:center;font-size:18px;letter-spacing:.2em;animation:chIn 1.4s ease both}',
    '.ch-big b{display:block;font-size:30px;margin-top:8px;letter-spacing:.1em}',
  ].join('\n');
  document.head.appendChild(css);
})();
