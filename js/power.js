/* =========================================================================
   停電と復電(1級・Extra の停電保持)
     ・テストでは 'PWR=0' で停電、'PWR=1' で復電
     ・停電すると PLC は止まり、出力・内部リレー・タイマ・カウンタは消える
     ・数の置き場は D200 以上だけ「停電保持」で残る(D0〜D199 は 0 に戻る)
     ・st.power:true のステージでは、機械の横に「停電/復電」ボタンを出す
   ========================================================================= */
(function(){
  'use strict';

  const KEEP_FROM = 200;

  // 停電したときに消すもの
  function blackout(plc){
    plc.mem = {};
    plc.tm = {};
    plc.ct = {};
    plc.before = {};
    const keep = {};
    const num = plc.num || {};
    for(const k in num){
      const m = /^D(\d+)$/.exec(k);
      if(m && Number(m[1]) >= KEEP_FROM){
        keep[k] = num[k];
      }
    }
    if(typeof num.DSW === 'number'){
      keep.DSW = num.DSW;
    }
    // 表示も消える(復電後の最初のスキャンでラダーが出し直す)
    keep.DPL = 0;
    plc.num = keep;
  }

  const baseScan = PLC.prototype.scan;
  PLC.prototype.scan = function(prog, dt){
    const off = this.inputs && this.inputs.PWR === false;
    if(off){
      if(!this.pwrOff){
        this.pwrOff = true;
        blackout(this);
      }
      this.time += dt;
      return;
    }
    this.pwrOff = false;
    return baseScan.call(this, prog, dt);
  };

  /* ---------- 手で試す「停電/復電」ボタン ---------- */

  function powerButton(){
    document.querySelectorAll('.pwr-btn').forEach(e=>e.remove());
    if(!G.stage || !G.stage.power){
      return;
    }
    const b = document.createElement('button');
    b.className = 'pwr-btn';
    const paint = ()=>{
      const off = G.plc && G.plc.inputs && G.plc.inputs.PWR === false;
      b.classList.toggle('off', !!off);
      b.textContent = off ? '復電する' : '停電させる';
    };
    b.addEventListener('click', ()=>{
      if(!G.plc){
        return;
      }
      const off = G.plc.inputs.PWR === false;
      G.plc.inputs.PWR = off;
      paint();
    });
    paint();
    document.body.appendChild(b);
  }

  const baseOpen = openStage;
  openStage = function(st){
    const r = baseOpen.apply(this, arguments);
    powerButton();
    return r;
  };

  const baseMap = showMap;
  showMap = function(pro){
    baseMap(pro);
    document.querySelectorAll('.pwr-btn').forEach(e=>e.remove());
  };

  // ことば帳
  TERMS['停電保持'] = {
    yomi:'ていでんほじ',
    plain:'電源が切れても、覚えていた数や状態を消さずに残しておくこと。',
    ex:'このゲームでは D200 から上の置き場が停電保持。登録した数や異常の番号は、ここに入れておく。',
  };

  const css = document.createElement('style');
  css.textContent = [
    '.pwr-btn{position:fixed;right:10px;bottom:calc(76px + env(safe-area-inset-bottom));z-index:40;background:#3a2a10;color:#ffd34d;border:2px solid #ffd34d;border-radius:10px;padding:7px 12px;font-weight:900;font-size:13px;box-shadow:0 3px 10px rgba(0,0,0,.35)}',
    '.pwr-btn.off{background:#111;color:#888;border-color:#666}',
  ].join('\n');
  document.head.appendChild(css);
})();
