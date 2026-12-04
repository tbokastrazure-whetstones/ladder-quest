/* =========================================================================
   第二部「地下工区」のはじまり
     全クリのあと、地下工区 B1(エリア14)の島をはじめてタップしたときに、
     プロローグ 5 枚を見せてから階の一覧を開く。見たかどうかは G.save.part2。
     物語の全体は 第二部_地下の物語.md。見た目は chapter.js の章の幕(.ch-wrap)を使う。
   ========================================================================= */
(function(){
  'use strict';

  const FIRST_AREA = 14;

  const PAGES = [
    '島々が大地に戻って、しばらくたった。村には明かりがともり、畑には水が引かれた……はずだった。',
    'ところが、蛇口の水は細く、荷物は届かず、工場の機械は止まったまま。地上の暮らしを支えていたのは、大地の「下」だった。',
    '古い点検口の奥に、長い階段とエレベーター。「地下工区 立入には保全担当の許可が必要」と書かれた札。',
    '扉の向こうでは、あの雷の夜から非常停止のランプが点きっぱなし。塔が止まったとき、地下も止まって、そのまま眠っていた。',
    '上の島で覚えたことは、ここでも全部使える。ただ、ここの機械は本物の工場と同じくらい手ごわいよ。第二部、地下工区へ。',
  ];

  function showPart2(done){
    document.querySelectorAll('.ch-wrap').forEach(e=>e.remove());
    const d = document.createElement('div');
    d.className = 'ch-wrap ch-next';
    d.innerHTML = '<div class="ch-title">第二部 地下工区</div>'
      + '<div class="ch-stage"><div class="ch-big">第二部<b>地下工区</b></div></div>'
      + '<div class="ch-talk"></div>';
    document.body.appendChild(d);
    if(window.SFX){
      SFX.play('chime');
    }
    G.save.part2 = true;
    persist();
    const end = ()=>{
      d.remove();
      done();
    };
    if(window.CHAPTER_PLAY){
      CHAPTER_PLAY(d, PAGES, end);
    }else{
      end();
    }
  }
  window.showPart2 = showPart2;

  // はじめて B1 をタップしたら、プロローグのあとで一覧を開く
  const baseOpen = openAreaSheet;
  openAreaSheet = function(no){
    const args = arguments;
    if(no === FIRST_AREA && !G.save.part2 && areaUnlocked(no)){
      showPart2(()=>baseOpen.apply(this, args));
      return;
    }
    const r = baseOpen.apply(this, args);
    renameSheet(no);
    return r;
  };

  // 階の一覧の見出しも「エリア14」ではなく「地下工区」に
  function renameSheet(no){
    const ar = AREAS.find(a=>a.no === no);
    if(!ar || !ar.floor){
      return;
    }
    const sheet = document.querySelector('.area-sheet');
    if(!sheet){
      return;
    }
    const walker = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode();
    while(node){
      if(node.nodeValue.trim() === 'エリア' + no){
        node.nodeValue = node.nodeValue.replace('エリア' + no, '地下工区');
      }
      node = walker.nextNode();
    }
  }
})();
