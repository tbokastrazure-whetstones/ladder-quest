/* =========================================================================
   機械の絵を「実習機そっくり」から「ふつうの装置+操作盤」に変える
     ・上:装置(コンベアと荷台、センサは役割の名前で、使うものだけ)
     ・下:操作盤(そのステージで使うボタン・切替スイッチ・ランプ・数字スイッチ・表示だけ)
   ステージのデータ(machine:{type:'trainer', map, pallet})はそのまま。
   動きの仕組み(data-in / data-out / data-pallet / #tr-dpl1・2 / .tr-dsw .tr-knob)も今までどおり。
   machine に sorter があれば、装置の欄は仕分けライン(sorter.js)を描く。
   ========================================================================= */
(function(){
  'use strict';

  const LAMP_COLOR = {PL1:'green', PL2:'yellow', PL3:'red', PL4:'white'};

  // このステージで使う番地だけ返す(使わないものは null)
  function usedAddr(st, d){
    const used = new Set((st.io || []).map(x=>A(x.a)));
    const m = d.map || {};
    return k=>(m[k] && used.has(A(m[k])) ? A(m[k]) : null);
  }

  function nameOf(st, a, fallback){
    const n = showName(st, a);
    return esc(n || fallback);
  }

  function tag(a){
    return `<span class="ad">${dispAddr(a)}</span>`;
  }

  /* ---------- 装置:コンベアと荷台 ---------- */

  function conveyorHTML(st, d, U){
    const pal = d.pallet ? palletCfg(d) : null;
    const pi = (st.machine || []).indexOf(d);
    const right = U('BELT');
    const left = U('BELTL');
    let attr = '';
    if(right){
      attr = `data-out="${right}"${left ? ` data-rev="${left}"` : ''}`;
    }else if(left){
      attr = `data-out="${left}" data-revonly="1"`;
    }
    // 端のセンサは荷台の位置で自動。品種センサ(LS3〜5)は手で入れる
    const sens = (k, cls)=>{
      const a = U(k);
      if(!a){
        return '';
      }
      const auto = pal && (k === pal.left || k === pal.right);
      return `<div class="gp-sens ${cls}"><button class="tr-sens sm" data-in="${a}" data-kind="${auto ? 'auto' : 'sw'}" aria-label="${k}"><i></i></button>`
        + `<b>${nameOf(st, a, k)}</b>${tag(a)}</div>`;
    };
    const kinds = ['LS5', 'LS4', 'LS3'].map(k=>sens(k, 'kind')).join('');
    let dir = '';
    if(left){
      dir += `← ${nameOf(st, left, '左行き')} ${tag(left)} `;
    }
    if(right){
      dir += `${nameOf(st, right, '右行き')} → ${tag(right)}`;
    }
    const box = pal ? `<b class="pallet gp-pallet" data-pallet="${pi}" title="荷台"><i></i></b>` : '';
    return `<div class="gp-plant"><div class="gp-cap">装置</div>`
      + (kinds ? `<div class="gp-kinds">${kinds}</div>` : '')
      + `<div class="gp-line">${sens('LS2', 'end')}`
      + `<div class="tbelt gp-belt ${right || left ? '' : 'unused'}" ${attr}><i></i>${box}</div>`
      + `${sens('LS1', 'end')}</div>`
      + (dir ? `<div class="gp-dir">${dir}</div>` : '')
      + (pal ? `<div class="tr-pal-ctl"><button class="btn small" data-pal-move="${pi}" data-to="0">荷台を左端へ</button><button class="btn small" data-pal-move="${pi}" data-to="1">右端へ</button></div>` : '')
      + '</div>';
  }

  /* ---------- 操作盤 ---------- */

  function boardHTML(st, d, U){
    let sw = '';
    ['SS0', 'SS1'].forEach(k=>{
      const a = U(k);
      if(a){
        sw += `<div class="gp-cell"><button class="tr-slide" data-in="${a}" data-kind="sw" aria-label="${k}"><i></i></button><b>${nameOf(st, a, k)}</b>${tag(a)}</div>`;
      }
    });
    let lamps = '';
    ['PL1', 'PL2', 'PL3', 'PL4'].forEach(k=>{
      const a = U(k);
      if(a){
        lamps += `<div class="gp-cell"><i class="tr-led ${LAMP_COLOR[k]}" data-out="${a}"></i><b>${nameOf(st, a, k)}</b>${tag(a)}</div>`;
      }
    });
    let pbs = '';
    ['PB1', 'PB2', 'PB3', 'PB4'].forEach(k=>{
      const a = U(k);
      if(a){
        pbs += `<div class="gp-cell"><button class="tr-pb" data-in="${a}" data-kind="pb" aria-label="${k}"><i></i></button><b>${nameOf(st, a, k)}</b>${tag(a)}</div>`;
      }
    });
    const es = U('PB5');
    if(es){
      pbs += `<div class="gp-cell"><button class="tr-pbr" data-in="${es}" data-kind="pbnc" aria-label="PB5"><i></i></button><b>${nameOf(st, es, '非常停止')}</b>${tag(es)}</div>`;
    }
    let num = '';
    if(st.xcards){
      num = '<div class="tr-dsw gp-num"><div class="gp-cell"><span class="tr-knob"><i></i></span><b>数字スイッチ</b></div>'
        + '<div class="gp-cell"><span class="gp-7seg"><span class="tr-dpl" id="tr-dpl2">8</span><span class="tr-dpl" id="tr-dpl1">8</span></span><b>表示</b></div></div>';
    }
    const rows = [sw, lamps, pbs].filter(Boolean).map(r=>`<div class="gp-row">${r}</div>`).join('');
    return `<div class="gp-board"><div class="gp-cap">操作盤</div>${rows}${num}</div>`;
  }

  trainerHTML = function(st, d){
    const U = usedAddr(st, d);
    let plant = '';
    if(d.sorter && window.SORTER){
      plant = SORTER.plantHTML(st, d);
    }else if(d.plant && window.PLANTS && PLANTS[d.plant]){
      plant = PLANTS[d.plant](st, d, U);
    }else{
      plant = conveyorHTML(st, d, U);
    }
    return `<div class="gpanel">${plant}${boardHTML(st, d, U)}</div>`;
  };
  window.GP_BOARD = boardHTML;
  window.GP_CONVEYOR = conveyorHTML;

  const css = document.createElement('style');
  css.textContent = [
    '.gpanel{display:flex;flex-direction:column;gap:8px;width:100%;flex:1 1 100%}',
    '.gp-plant .btn{color:#1d2a52;opacity:1}',
    '.gp-cap{font-size:11px;font-weight:900;letter-spacing:.15em;color:#6b7690;margin-bottom:4px}',
    '.gp-plant{background:linear-gradient(#e9eef4,#d8e0ea);border-radius:12px;padding:8px 10px;border:1px solid #c3ccd8}',
    '.gp-kinds{display:flex;gap:10px;justify-content:flex-start;margin:0 0 4px 40px}',
    '.gp-line{display:flex;align-items:center;gap:6px}',
    '.gp-sens{display:flex;flex-direction:column;align-items:center;font-size:10px;min-width:44px;text-align:center}',
    '.gp-sens b{font-weight:700;color:#24305e;line-height:1.2}',
    '.gp-belt{flex:1;min-width:0}',
    '.gp-dir{font-size:11px;color:#3b4660;text-align:center;margin-top:4px}',
    '.gp-pallet i{position:absolute;left:6px;right:6px;top:-12px;height:12px;background:#c99359;border-radius:2px;box-shadow:inset 0 -3px 0 #a8743f}',
    '.gp-board{background:#2b3446;border-radius:12px;padding:8px 10px;color:#e8edf5}',
    '.gp-board .gp-cap{color:#9fb0cc}',
    '.gp-row{display:flex;flex-wrap:wrap;gap:6px 12px;margin-bottom:6px}',
    '.gp-cell{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:52px;font-size:10px;text-align:center}',
    '.gp-cell b{font-weight:700;line-height:1.2;max-width:76px}',
    '.gp-board .ad{color:#9fb0cc}',
    '.gp-num{display:flex;gap:16px;align-items:flex-end}',
    '.gp-7seg{display:inline-flex;gap:2px;background:#111;padding:3px 5px;border-radius:4px}',
  ].join('\n');
  document.head.appendChild(css);
})();
