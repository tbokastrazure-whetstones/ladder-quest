/* =========================================================================
   制限時間つきのステージ(検定の模擬)
     ・ステージに limitMin:20 のように書くと、そのステージは制限時間つきになる
     ・開くと説明が出て、「始める」で時計が動き出す(画面の右上に残り時間)
     ・時間内に判定で合格すれば、ふつうのクリア。かかった時間を覚える
     ・時間を過ぎても練習は続けられるが、クリアにはならない(検定なら不合格)
   ========================================================================= */
(function(){
  'use strict';

  // 残りがこの秒数を切ったら、時計を赤くする
  const WARN_SEC = 180;

  const T = {st:null, start:0, limit:0, timer:null, overShown:false};

  function fmt(sec){
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return m + ':' + String(r).padStart(2, '0');
  }

  function elapsed(){
    return (Date.now() - T.start) / 1000;
  }

  function running(){
    return !!T.timer;
  }

  function stopClock(){
    if(T.timer){
      clearInterval(T.timer);
    }
    T.timer = null;
    T.st = null;
    const c = document.getElementById('exam-clock');
    if(c){
      c.remove();
    }
  }

  function startClock(st){
    stopClock();
    T.st = st;
    T.start = Date.now();
    T.limit = st.limitMin * 60;
    T.overShown = false;
    const c = document.createElement('div');
    c.id = 'exam-clock';
    document.body.appendChild(c);
    tick();
    T.timer = setInterval(tick, 500);
  }

  function tick(){
    const c = document.getElementById('exam-clock');
    if(!c){
      return;
    }
    const left = T.limit - elapsed();
    if(left <= 0){
      c.className = 'over';
      c.textContent = '時間切れ(+' + fmt(-left) + ')';
      if(!T.overShown){
        T.overShown = true;
        SFX.play('fail');
        toast('制限時間になりました。練習は続けられますが、クリアにはなりません');
      }
      return;
    }
    c.className = left < WARN_SEC ? 'warn' : '';
    c.textContent = '残り ' + fmt(left);
  }

  // 組んだものを消して、時計を最初から
  function restart(st){
    G.prog = initialProg(st);
    renderEditor();
    startClock(st);
  }

  function introHTML(st){
    const rec = stRec(st.id);
    let best = '';
    if(rec.bestTime != null){
      best = `<p class="note">これまでの最短:${fmt(rec.bestTime)}</p>`;
    }
    return `<h2>${ic('hourglass')} 制限時間 ${st.limitMin} 分</h2>`
      + `<p>このステージは検定の模擬です。「始める」を押すと時計が動き出します。</p>`
      + '<p>時間内に「判定」で合格すればクリア。時間を過ぎても練習は続けられますが、クリアにはなりません。</p>'
      + best
      + '<div class="acts"><button class="btn" data-m="map">マップへ</button><button class="btn primary" data-m="go">始める</button></div>';
  }

  /* ---------- ステージを開く・離れる ---------- */

  const baseOpenStage = openStage;
  openStage = function(st){
    stopClock();
    baseOpenStage(st);
    if(!st || !st.limitMin){
      return;
    }
    openModal(introHTML(st), t=>{
      if(t.dataset.m === 'go'){
        closeModal();
        startClock(st);
      }
      if(t.dataset.m === 'map'){
        closeModal();
        showMap();
      }
    });
  };

  const baseShowMap = showMap;
  showMap = function(pro){
    stopClock();
    baseShowMap(pro);
  };

  /* ---------- 判定で合格したとき ---------- */

  const baseOnClear = onClear;
  onClear = function(){
    const st = G.stage;
    if(!st || !st.limitMin){
      baseOnClear();
      return;
    }
    // 時計を始めていない(説明を閉じた)ときは、ここから測り直す
    if(!running()){
      toast('時計が動いていませんでした。「始める」から挑戦しよう');
      restart(st);
      return;
    }
    const used = elapsed();
    if(used > T.limit){
      SFX.play('fail');
      const html = `<h2>${ic('hourglass')} 動きは合格。でも時間切れ</h2>`
        + `<p>かかった時間 ${fmt(used)}(制限 ${st.limitMin} 分)。検定なら、時間内に仕上げないと不合格です。</p>`
        + '<p class="note">組み方は合っています。もう一度、時間内に組んでみよう。</p>'
        + '<div class="acts"><button class="btn" data-m="close">このまま見る</button><button class="btn primary" data-m="again">最初からやり直す</button></div>';
      openModal(html, t=>{
        if(t.dataset.m === 'again'){
          closeModal();
          restart(st);
        }
      });
      return;
    }
    clearInterval(T.timer);
    T.timer = null;
    const rec = stRec(st.id);
    if(rec.bestTime == null || used < rec.bestTime){
      rec.bestTime = Math.round(used);
      persist();
    }
    baseOnClear();
    toast('時間内に合格! かかった時間 ' + fmt(used));
  };

  /* ---------- 見た目 ---------- */

  const css = document.createElement('style');
  css.textContent = [
    '#exam-clock{position:fixed;right:12px;top:calc(56px + env(safe-area-inset-top));z-index:60;background:#1d2a52;color:#fff;border-radius:999px;padding:5px 12px;font-weight:900;font-size:14px;font-family:Consolas,monospace;box-shadow:0 3px 10px rgba(0,0,0,.3);pointer-events:none}',
    '#exam-clock.warn{background:#d9822b}',
    '#exam-clock.over{background:#c0392b}',
  ].join('\n');
  document.head.appendChild(css);
})();
