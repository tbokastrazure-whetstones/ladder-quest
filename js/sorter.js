/* =========================================================================
   仕分けライン(装置)
     コンベアが品物を左から右へ運ぶ。品物は 3 種類(高さがちがう)。
     ・読み取り位置(40%):品種センサA・B が品物の種類を 2進で出す(1=Aだけ、2=Bだけ、3=両方)
     ・押し出し位置(60%):位置センサ。止めてシリンダで押すと、品物は横のシュートへ落ちる
     ・シュートに落ちると排出確認センサが一瞬 ON。押さなかった品物は右端から流れていく
   machine:{type:'trainer', map, sorter:{items:[1,3,2…], belt, push, sA, sB, atPush, chute, ext, ret}}
   判定(テスト)と画面の両方で同じ動き(physInit / physStep / physSensors を包む)
   ========================================================================= */
(function(){
  'use strict';

  const READ_X = 0.4;
  const PUSH_X = 0.6;
  const GAP = 0.3;

  function cfg(d){
    const s = d.sorter;
    return {
      items:s.items || [1, 3, 2],
      travel:s.travel || 4000,
      pushTime:s.pushTime || 600,
      belt:s.belt, push:s.push, sA:s.sA, sB:s.sB,
      atPush:s.atPush, chute:s.chute, ext:s.ext, ret:s.ret,
    };
  }

  /* ---------- 動き ---------- */

  const baseInit = physInit;
  physInit = function(st){
    const ph = baseInit(st);
    (st && st.machine || []).forEach((d, i)=>{
      if(d.sorter){
        ph[i] = {so:true, items:[], q:0, push:0, chute:0, removed:0, passed:0};
      }
    });
    return ph;
  };

  function stepSorter(d, p, plc, dt){
    const c = cfg(d);
    const belt = plc.get(A(c.belt));
    if(belt){
      p.items.forEach(it=>{
        it.x += dt / c.travel;
      });
      // 前の品物が少し進んだら、次の品物を流す
      const room = !p.items.some(it=>it.x < GAP);
      if(room && p.q < c.items.length){
        p.items.push({k:c.items[p.q], x:0});
        p.q++;
      }
    }
    const before = p.items.length;
    p.items = p.items.filter(it=>it.x < 1);
    p.passed += before - p.items.length;
    // 押し出しシリンダ
    const on = plc.get(A(c.push));
    p.push = Math.max(0, Math.min(1, p.push + (on ? 1 : -1) * dt / c.pushTime));
    if(p.push >= 0.95){
      const hit = p.items.find(it=>Math.abs(it.x - PUSH_X) < 0.04);
      if(hit){
        p.items = p.items.filter(it=>it !== hit);
        p.removed++;
        p.chute = 200;
      }
    }
    p.chute = Math.max(0, p.chute - dt);
  }

  function sensorsSorter(d, p, plc){
    const c = cfg(d);
    const under = p.items.find(it=>Math.abs(it.x - READ_X) < 0.04);
    plc.inputs[A(c.sA)] = !!(under && (under.k & 1));
    plc.inputs[A(c.sB)] = !!(under && (under.k & 2));
    plc.inputs[A(c.atPush)] = p.items.some(it=>Math.abs(it.x - PUSH_X) < 0.02);
    plc.inputs[A(c.chute)] = p.chute > 0;
    plc.inputs[A(c.ext)] = p.push >= 1;
    plc.inputs[A(c.ret)] = p.push <= 0;
  }

  const baseSensors = physSensors;
  physSensors = function(st, ph, plc){
    baseSensors(st, ph, plc);
    (st && st.machine || []).forEach((d, i)=>{
      if(d.sorter && ph[i]){
        sensorsSorter(d, ph[i], plc);
      }
    });
  };

  const baseStep = physStep;
  physStep = function(st, ph, plc, dt){
    (st.machine || []).forEach((d, i)=>{
      if(d.sorter && ph[i]){
        stepSorter(d, ph[i], plc, dt);
      }
    });
    baseStep(st, ph, plc, dt);
  };

  const baseUses = usesPhys;
  usesPhys = function(st){
    return baseUses(st) || (st.machine || []).some(d=>!!d.sorter);
  };

  /* ---------- 絵 ---------- */

  function plantHTML(st, d){
    const c = cfg(d);
    const i = (st.machine || []).indexOf(d);
    // センサの印(狭い画面でも重ならないよう短い名前)
    const mark = (x, a, text)=>`<div class="so-mark" style="left:${x * 100}%"><i data-out-in="${A(a)}"></i><span>${text}</span></div>`;
    return `<div class="gp-plant so-plant"><div class="gp-cap">装置:仕分けライン</div>`
      + `<div class="so-area">`
      + `<div class="so-pusher" data-so-push="${i}"><b></b><i></i></div>`
      + `<div class="so-items" data-sorter="${i}"></div>`
      + `<div class="tbelt so-belt" data-out="${A(c.belt)}"><i></i></div>`
      + mark(READ_X, c.sA, '品種')
      + mark(PUSH_X, c.atPush, '位置')
      + `<div class="so-chute" style="left:${PUSH_X * 100}%">シュート<i data-out-in="${A(c.chute)}"></i></div>`
      + `<div class="so-end">→ 次の工程へ</div>`
      + `</div><div class="so-count" data-so-count="${i}"></div></div>`;
  }

  const baseVis = updateMachineVis;
  updateMachineVis = function(){
    baseVis();
    const el = document.getElementById('machine');
    if(!el || !G.phys){
      return;
    }
    el.querySelectorAll('[data-sorter]').forEach(box=>{
      const p = G.phys[box.dataset.sorter];
      if(!p){
        return;
      }
      box.innerHTML = p.items.map(it=>`<b class="so-item k${it.k}" style="left:${(it.x * 100).toFixed(2)}%">${it.k}</b>`).join('');
    });
    el.querySelectorAll('[data-so-push]').forEach(pu=>{
      const p = G.phys[pu.dataset.soPush] || {push:0};
      pu.style.setProperty('--ext', p.push);
    });
    el.querySelectorAll('[data-so-count]').forEach(n=>{
      const p = G.phys[n.dataset.soCount] || {};
      n.textContent = `押し出した品物 ${p.removed || 0} 個 / 流れていった品物 ${p.passed || 0} 個`;
    });
    // センサの小さな表示灯(入力の ON/OFF)
    el.querySelectorAll('[data-out-in]').forEach(m=>{
      m.classList.toggle('on', !!(G.plc && G.plc.inputs[m.dataset.outIn]));
    });
  };

  window.SORTER = {plantHTML};

  const css = document.createElement('style');
  css.textContent = [
    '.so-area{position:relative;height:132px;margin:0 6px}',
    '.so-belt{position:absolute;left:0;right:0;top:62px}',
    '.so-items{position:absolute;left:0;right:0;top:0;height:62px;pointer-events:none}',
    '.so-item{position:absolute;bottom:0;width:26px;margin-left:-13px;border-radius:3px 3px 0 0;background:#c99359;color:#5b3b1c;font-size:10px;text-align:center;box-shadow:inset 0 -3px 0 #a8743f}',
    '.so-item.k1{height:16px}',
    '.so-item.k2{height:26px;background:#8fb3d9;box-shadow:inset 0 -3px 0 #5d86b3;color:#1d3a5e}',
    '.so-item.k3{height:38px;background:#d98f8f;box-shadow:inset 0 -3px 0 #b35d5d;color:#5e1d1d}',
    '.so-mark{position:absolute;top:84px;transform:translateX(-50%);font-size:9px;text-align:center;color:#24305e;white-space:nowrap}',
    '.so-mark i,.so-chute i{display:block;margin:0 auto 2px;width:8px;height:8px;border-radius:50%;background:#7a8597}',
    '.so-mark i.on,.so-chute i.on{background:#ff4040;box-shadow:0 0 5px #ff4040}',
    '.so-pusher{--ext:0;position:absolute;left:calc(60% - 16px);top:0;width:32px;height:60px;pointer-events:none}',
    '.so-pusher b{position:absolute;left:0;right:0;top:0;height:12px;background:#56637a;border-radius:3px}',
    '.so-pusher i{position:absolute;left:4px;right:4px;top:12px;height:calc(6px + var(--ext) * 40px);background:linear-gradient(#9aa6b8,#c8d0dc);border-bottom:5px solid #3d475a}',
    '.so-chute{position:absolute;top:114px;transform:translateX(-50%);font-size:9px;color:#7a3b2e;font-weight:700;display:flex;gap:3px;align-items:center}',
    '.so-chute i{margin:0}',
    '.so-end{position:absolute;right:0;top:114px;font-size:9px;color:#3b4660}',
    '.so-count{font-size:11px;color:#3b4660;text-align:center;margin-top:2px}',
  ].join('\n');
  document.head.appendChild(css);
})();
