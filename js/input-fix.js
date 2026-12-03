/* =========================================================================
   ボタン・スイッチが反応しないことがある問題の直し
     スマホでは「押した」と「離した」がほぼ同時に届くことがあり、
     PLC が入力を読む前(1スキャン=10ms)に離れてしまい、回路が光らなかった。
     ・押したら、少なくとも MIN_MS の間は ON のままにする(離すのを少し待つ)
     ・ボタンの上では画面のスクロール判定をしない(押している途中で切れないように)
   ========================================================================= */
(function(){
  'use strict';

  // 入力が変わってから、次に変えられるまでの最短の時間
  const MIN_MS = 150;

  const changedAt = {};
  const pending = {};

  const baseSetIn = setIn;
  setIn = function(a, v){
    clearTimeout(pending[a]);
    const now = Date.now();
    const cur = !!(G.plc && G.plc.inputs[a]);
    if(cur === !!v){
      return baseSetIn(a, v);
    }
    const since = now - (changedAt[a] || 0);
    // 変わったばかりなら、少し待ってから変える(短すぎるタップも PLC に届くように)
    if(since < MIN_MS){
      pending[a] = setTimeout(()=>{
        changedAt[a] = Date.now();
        baseSetIn(a, v);
      }, MIN_MS - since);
      return;
    }
    changedAt[a] = now;
    return baseSetIn(a, v);
  };

  // ステージを開き直したら、待っている変更は捨てる
  const baseOpenStage = openStage;
  openStage = function(st){
    for(const k of Object.keys(pending)){
      clearTimeout(pending[k]);
      delete pending[k];
    }
    baseOpenStage(st);
  };

  const css = document.createElement('style');
  css.textContent = [
    // ボタン・スイッチの上では、指の動きをスクロールに使わない
    '[data-in]{touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}',
  ].join('\n');
  document.head.appendChild(css);
})();
