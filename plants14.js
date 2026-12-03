/* =========================================================================
   Extra エリア14 の装置の絵(14-1〜14-3)
     machine に plant:'history' / 'keep' / 'retry' と書くと、装置の欄をこの絵にする。
     判定の動きは変えない(絵だけ)。数は G.plc.val('D30') などで読む。
     ・history:検査台と記録の棚(最新〜3回前)。DSW で選んだ棚が光る
     ・keep   :混ぜるタンクと「停電保持」の記録箱。運転中は羽根が回る
     ・retry  :ふつうのコンベア+やり直し回数と工程の表示
   ========================================================================= */
(function(){
  'use strict';

  function plcVal(k){
    if(!G.plc || !G.plc.val){
      return 0;
    }
    return G.plc.val(k);
  }

  /* ---------- 14-1 検査台と記録の棚 ---------- */

  function historyHTML(st, d){
    const sens = (a, text)=>`<div class="gp-sens"><button class="tr-sens sm" data-in="${a}" data-kind="sw" aria-label="${text}"><i></i></button><b>${text}</b></div>`;
    const names = ['最新', '1回前', '2回前', '3回前'];
    let shelf = '';
    names.forEach((n, i)=>{
      shelf += `<div class="h14-slot" data-h14="${i}"><b data-dv="D3${i}">0</b><span>${n}</span></div>`;
    });
    return `<div class="gp-plant"><div class="gp-cap">装置:検査台と記録の棚</div>`
      + `<div class="h14-top">`
      + `<div class="h14-table"><b class="h14-item" data-h14item></b><i></i></div>`
      + `<div class="h14-sens">${sens('I0.2', '品種A')}${sens('I0.3', '品種B')}</div>`
      + `</div>`
      + `<div class="h14-shelf">${shelf}</div>`
      + `<div class="gp-dir">完了ボタンで記録。古い記録は右へずれて、いちばん右から押し出される</div>`
      + '</div>';
  }

  function updateHistory(el){
    const a = G.plc && G.plc.inputs['I0.2'];
    const b = G.plc && G.plc.inputs['I0.3'];
    const k = (a ? 1 : 0) + (b ? 2 : 0);
    el.querySelectorAll('[data-h14item]').forEach(it=>{
      it.className = 'h14-item so-item k' + k;
      it.textContent = k ? String(k) : '';
      it.style.visibility = k ? 'visible' : 'hidden';
    });
    const pick = plcVal('DSW');
    el.querySelectorAll('[data-h14]').forEach(s=>{
      s.classList.toggle('pick', Number(s.dataset.h14) === pick);
    });
  }

  /* ---------- 14-2 混ぜるタンクと停電保持の箱 ---------- */

  function keepHTML(st, d){
    return `<div class="gp-plant"><div class="gp-cap">装置:混ぜるタンク</div>`
      + `<div class="k14-row">`
      + `<div class="k14-tank" data-out="Q0.2"><div class="k14-liq"></div><div class="k14-blade"><i></i><i></i></div></div>`
      + `<div class="k14-mem"><div class="k14-cap">停電保持 D200</div><b data-dv="D200">0</b><span>登録した数</span></div>`
      + `<div class="k14-pwr" data-k14pwr><i></i><span>電源</span></div>`
      + `</div>`
      + `<div class="gp-dir">運転中は羽根が回る。停電すると止まり、復電しても勝手には回らない</div>`
      + '</div>';
  }

  function updateKeep(el){
    const off = !!(G.plc && G.plc.inputs && G.plc.inputs.PWR === false);
    el.querySelectorAll('[data-k14pwr]').forEach(p=>{
      p.classList.toggle('off', off);
    });
  }

  /* ---------- 14-3 コンベア+やり直しの表示 ---------- */

  const STEP_NAME = {0:'停止', 1:'左へ運ぶ', 2:'右へ戻す', 9:'異常'};

  function retryHTML(st, d, U){
    const conv = window.GP_CONVEYOR ? GP_CONVEYOR(st, d, U) : '';
    return conv
      + `<div class="gp-plant r14"><div class="gp-cap">運転の記録</div>`
      + `<div class="r14-row">`
      + `<div>工程 <b data-r14step>停止</b></div>`
      + `<div>やり直し <span class="r14-dots" data-r14dots><i></i><i></i></span></div>`
      + `</div></div>`;
  }

  function updateRetry(el){
    const step = plcVal('D10');
    el.querySelectorAll('[data-r14step]').forEach(s=>{
      s.textContent = STEP_NAME[step] || String(step);
      s.classList.toggle('bad', step === 9);
    });
    const n = plcVal('C1');
    el.querySelectorAll('[data-r14dots] i').forEach((dot, i)=>{
      dot.classList.toggle('on', i < n);
    });
  }

  window.PLANTS = {history:historyHTML, keep:keepHTML, retry:retryHTML};

  const baseVis = updateMachineVis;
  updateMachineVis = function(){
    baseVis();
    const el = document.getElementById('machine');
    if(!el || !G.plc){
      return;
    }
    el.querySelectorAll('[data-dv]').forEach(n=>{
      n.textContent = plcVal(n.dataset.dv);
    });
    updateHistory(el);
    updateKeep(el);
    updateRetry(el);
  };

  const css = document.createElement('style');
  css.textContent = [
    '.h14-top{display:flex;align-items:flex-end;gap:12px;justify-content:center}',
    '.h14-table{position:relative;width:90px;height:52px}',
    '.h14-table>i{position:absolute;left:0;right:0;bottom:0;height:10px;background:#56637a;border-radius:3px}',
    '.h14-item.so-item{left:50%;bottom:10px}',
    '.h14-sens{display:flex;gap:8px}',
    '.h14-shelf{display:flex;gap:6px;justify-content:center;margin-top:8px}',
    '.h14-slot{display:flex;flex-direction:column;align-items:center;width:54px;padding:4px 0;border-radius:6px;background:#fff;border:2px solid #c3ccd8;font-size:10px;color:#3b4660}',
    '.h14-slot b{font-size:18px;color:#24305e}',
    '.h14-slot.pick{border-color:#e0a800;background:#fff6d6}',
    '.k14-row{display:flex;align-items:center;justify-content:center;gap:14px}',
    '.k14-tank{position:relative;width:70px;height:76px;border:3px solid #56637a;border-top:none;border-radius:0 0 14px 14px;overflow:hidden;background:#f4f7fb}',
    '.k14-liq{position:absolute;left:0;right:0;bottom:0;height:60%;background:#8fb3d9}',
    '.k14-blade{position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px 0 0 -23px}',
    '.k14-blade i{position:absolute;left:0;right:0;top:20px;height:6px;background:#3d475a;border-radius:3px}',
    '.k14-blade i+i{transform:rotate(90deg)}',
    '.k14-tank.on .k14-blade{animation:k14spin .8s linear infinite}',
    '@keyframes k14spin{to{transform:rotate(360deg)}}',
    '.k14-mem{display:flex;flex-direction:column;align-items:center;padding:6px 10px;border-radius:8px;background:#fff;border:2px dashed #7a3b2e;font-size:10px;color:#3b4660}',
    '.k14-cap{font-weight:900;color:#7a3b2e}',
    '.k14-mem b{font-size:22px;color:#24305e}',
    '.k14-pwr{display:flex;flex-direction:column;align-items:center;font-size:10px;color:#3b4660}',
    '.k14-pwr i{width:14px;height:14px;border-radius:50%;background:#3fcf6a;box-shadow:0 0 6px #3fcf6a;margin-bottom:2px}',
    '.k14-pwr.off i{background:#7a8597;box-shadow:none}',
    '.r14-row{display:flex;justify-content:space-around;font-size:12px;color:#24305e}',
    '.r14-row b{font-size:14px}',
    '.r14-row b.bad{color:#d03030}',
    '.r14-dots i{display:inline-block;width:12px;height:12px;margin-left:4px;border-radius:50%;background:#c3ccd8;vertical-align:-1px}',
    '.r14-dots i.on{background:#e0a800}',
  ].join('\n');
  document.head.appendChild(css);
})();
