/* =========================================================================
   島の人たち(依頼人)
     ・エリアに初めて入ったとき:依頼人が困りごとと「地上に帰りたいわけ」を話す
     ・ボスを倒したとき:島の機械が動き、次の島へ渡れるようになったことを話す
     ・エンディング:島の人たちの「つながったからできること」(ending.js が使う)
   物語の筋は Claude作業\島の人と物語_一覧.md
   ========================================================================= */
(function(){
  'use strict';

  const PEOPLE = {
    1:{name:'村長', hello:'灯りも井戸ポンプも水車も止まってしまってな。井戸の水は地上の川から来ておったが、島が浮いてから細るばかりじゃ。どうか機械を直しておくれ。', boss:'水車が回った!森へ渡る吊り橋も、また動き出したぞ。', end:'川の水が戻ってきた!'},
    2:{name:'製材所の親方', hello:'粉ひき機もコンベアも言うことをきかねえ。それに、切った木を下の町へ運べなくて、山みてえに積もってる。', boss:'製材所が動いた。信号の塔へのゴンドラも動かせるぜ。', end:'これで木を町へ運べる!'},
    3:{name:'信号番', hello:'この塔は、島どうしに合図を送るためのもの。でも門も信号も時間がくるっているし、島が離れて合図が届かないんです。', boss:'信号が戻りました。合図で、谷への渡し場もひらきます。', end:'合図が全部の島に届きます!'},
    4:{name:'運び屋のかしら', hello:'谷は荷物の通り道だ。ところがベルトは端で止まらねえし、島が離れちまって運ぶ先もねえ。', boss:'荷物は運べるようになった。あとは行き先だな。砦へ行く荷車道も通れるぜ。', end:'谷の道がまたつながった!'},
    5:{name:'砦の守備長', hello:'島がいつ落ちるかもしれん。みな不安がっている。いざというとき、安全に止める仕組みがほしいのだ。', boss:'止める仕組みがあれば、安心して下りられる。上の島々へ向かう道も、これで守れる。', end:'無事に下りられたな。'},
    6:{name:'鉱夫頭', hello:'鉱石は掘れるんだが、扉も運搬車も回数を数えられなくてね。それに地上の製鉄所へ届けようにも、道が空の上だ。', boss:'鉱石を数えて送る準備ができた。坑道の先から、港へ出られるようになったよ。', end:'製鉄所へ鉱石を届けられる!'},
    7:{name:'船頭', hello:'港なのに、海ははるか下さ。せめて表示板くらいは直して、出航の準備をしておきたいんだ。', boss:'表示板が戻った。海さえあれば、いつでも出航できる。検査場への桟橋も渡れるよ。', end:'船が出せる!'},
    8:{name:'検査係', hello:'残りの数も合計も数えられなくて、検査が進みません。検査した品を送り出す先もないのですが…。', boss:'数はそろいました。造船所への連絡船も出せます。', end:'品物がやっと届きます。'},
    9:{name:'船大工', hello:'工程の順番どおりに機械が動かねえ。それに、船を造っても浮かべる海がねえんだ。', boss:'この船、いつか海に浮かべてやりたいな。とりあえず空を行く船にして、上の島々へ連れてってやる。', end:'進水だ!'},
    10:{name:'職長', hello:'品種の振り分けも検査もできない。洞窟から鉱石も届かず、炉は冷えたままだ。', boss:'炉に火を入れる準備はできた。嵐の工場への貨物路も通れる。', end:'洞窟の鉱石が届いた。炉に火が入るぞ!'},
    11:{name:'工場長', hello:'この島は嵐の通り道に浮いてしまった。毎日のように詰まって止まり、何が起きたかも分からない。', boss:'止まっても安全になった。これで塔も守れる。時計塔への階段も、もう崩れない。', end:'嵐の上から、やっと下りられた。'},
    12:{name:'時計守', hello:'時計も鐘も止まったままです。島ごとに時刻がばらばらで、みんながいっせいに動くための合図がありません。', boss:'時計が合いました。島々がそろって下りる合図は、この鐘にまかせてください。', end:'鐘の合図で、島々がそろって下りました。'},
  };
  window.ISLANDERS = PEOPLE;

  function avatar(no){
    const p = PEOPLE[no];
    const ar = AREAS[no - 1];
    const color = ar ? ar.color : '#555';
    return `<span class="isl-av" style="background:${color}">${esc(p.name.slice(0, 1))}</span>`;
  }

  // 依頼人のひとこと(吹き出し)
  function voiceHTML(no, text){
    const p = PEOPLE[no];
    if(!p){
      return '';
    }
    return `<div class="isl-voice">${avatar(no)}<div class="isl-say"><b>${esc(p.name)}</b><span>${text}</span></div></div>`;
  }
  window.islVoiceHTML = voiceHTML;

  function met(no){
    G.save.isleMet = G.save.isleMet || {};
    return !!G.save.isleMet[no];
  }

  function markMet(no){
    G.save.isleMet = G.save.isleMet || {};
    G.save.isleMet[no] = true;
    persist();
  }

  /* ---------- エリアに初めて入ったとき ---------- */

  const baseOpen = openStage;
  openStage = function(st){
    const r = baseOpen.apply(this, arguments);
    if(!st || st.tutorial || !PEOPLE[st.area] || met(st.area)){
      return r;
    }
    markMet(st.area);
    const ar = AREAS[st.area - 1];
    setTimeout(()=>{
      openModal(`<h3>${esc(ar.name)}</h3>${voiceHTML(st.area, esc(PEOPLE[st.area].hello))}`
        + `<div class="acts"><button class="btn primary" data-m="close">まかせて!</button></div>`);
    }, 300);
    return r;
  };

  /* ---------- ボスを倒したとき ---------- */

  const baseClear = onClear;
  onClear = function(){
    const st = G.stage;
    baseClear.apply(this, arguments);
    if(!st || !st.boss || !PEOPLE[st.area]){
      return;
    }
    const acts = document.querySelector('.modal .acts');
    if(!acts){
      return;
    }
    const box = document.createElement('div');
    box.innerHTML = voiceHTML(st.area, esc(PEOPLE[st.area].boss));
    acts.parentNode.insertBefore(box.firstChild, acts);
  };

  /* ---------- エンディング:4 人ずつ 3 ページ ---------- */

  const pages = [];
  for(let i = 1; i <= 12; i += 4){
    let h = '<div class="isl-end">';
    for(let k = i; k < i + 4; k++){
      h += voiceHTML(k, esc(PEOPLE[k].end));
    }
    pages.push(h + '</div>');
  }
  window.END_VOICES = pages;

  const css = document.createElement('style');
  css.textContent = [
    '.isl-voice{display:flex;gap:8px;align-items:flex-start;margin:8px 0;text-align:left}',
    '.isl-av{flex:0 0 34px;height:34px;border-radius:50%;color:#fff;font-weight:900;display:flex;align-items:center;justify-content:center;font-size:15px;box-shadow:0 1px 3px rgba(0,0,0,.3)}',
    '.isl-say{background:#f4f1e8;border-radius:10px;padding:6px 10px;font-size:13px;line-height:1.55;color:#2b2b2b}',
    '.isl-say b{display:block;font-size:11px;color:#7a6a4a}',
    // エンディングの声は 2 列にして、低い画面でもはみ出さないようにする
    '.isl-end{display:grid;grid-template-columns:1fr 1fr;gap:2px 8px}',
    '.isl-end .isl-voice{margin:2px 0}',
    '.isl-end .isl-av{flex-basis:28px;height:28px;font-size:13px}',
    '.isl-end .isl-say{padding:4px 8px}',
  ].join('\n');
  document.head.appendChild(css);
})();
