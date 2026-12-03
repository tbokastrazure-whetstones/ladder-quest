/* =========================================================================
   コンベアの「詰まり」(エリア11から)
     machine の pallet に jam:'I1.2' と書くと、その入力が ON の間はパレットが動かない。
     時間で見張る回路(タイムアウト)を試すためのもの。
   ========================================================================= */
(function(){
  'use strict';

  function jamOn(d, plc){
    const p = d.pallet;
    if(!p || !p.jam){
      return false;
    }
    return !!plc.inputs[A(p.jam)];
  }

  const basePhysStep = physStep;
  physStep = function(st, ph, plc, dt){
    const list = (st && st.machine) || [];
    // 詰まっているパレットの位置を覚えておき、動かしたあとで元に戻す
    const keep = {};
    list.forEach((d, i)=>{
      if(d.type === 'trainer' && ph[i] && jamOn(d, plc)){
        keep[i] = ph[i].pos;
      }
    });
    basePhysStep(st, ph, plc, dt);
    const ids = Object.keys(keep);
    if(!ids.length){
      return;
    }
    for(const i of ids){
      ph[i].pos = keep[i];
    }
    physSensors(st, ph, plc);
  };
})();
