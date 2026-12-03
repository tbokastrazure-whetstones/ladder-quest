/* =========================================================================
   疑似物理配線パズルの画面
     ・端子をタップ → もう1つの端子をタップで線を引く。線をタップで消す
     ・部品のボタン(押す・検出)を押しながら、表示灯とランプの変化をその場で見られる
     ・「確かめる」で問題の条件を試す
   開く場所:3級(エリア5のボス)をクリアすると、マップに「配線の練習」が出る
   ========================================================================= */
(function(){
  'use strict';

  const SIM = window.WIRE_SIM;
  const W = {pz:null, wires:[], fixed:0, sel:null, press:{}};

  function saved(){
    G.save.wire = G.save.wire || {};
    return G.save.wire;
  }

  function unlocked(){
    return isCleared('5-5');
  }

  /* ---------- 絵 ---------- */

  function wireColor(w){
    if(w.includes('PSU.+24')){
      return '#d33';
    }
    if(w.includes('PSU.0V')){
      return '#2a6fd6';
    }
    return '#e0a020';
  }

  function allPins(){
    let list = [];
    W.pz.parts.forEach(p=>{
      list = list.concat(SIM.pinsOf(p));
    });
    return list;
  }

  function pinAt(key){
    return allPins().find(p=>p.key === key);
  }

  function partSVG(p, st){
    const b = SIM.partBox(p);
    let h = `<rect x="${p.x}" y="${p.y}" width="${b.w}" height="${b.h}" rx="6" class="wz-box"/>`;
    const name = {psu:'電源 DC24V', in:'PLC 入力', out:'PLC 出力'}[p.kind] || p.label || p.id;
    h += `<text x="${p.x + 8}" y="${p.y + 15}" class="wz-name">${esc(name)}</text>`;
    if(p.kind === 'in' || p.kind === 'out'){
      p.pins.forEach((n, i)=>{
        if(n === 'S/S' || n === 'COM'){
          return;
        }
        const on = p.kind === 'in' ? st.x[n] : st.y[n];
        const cx = p.x + 30 + i * 40;
        h += `<circle cx="${cx}" cy="${p.y + 24}" r="4" class="wz-led ${on ? 'on' : ''}"/>`;
      });
    }
    if(p.kind === 'lamp'){
      const on = st.lamp[p.id];
      h += `<circle cx="${p.x + 50}" cy="${p.y + 28}" r="11" class="wz-lamp ${on ? 'on' : ''}"/>`;
    }
    if(p.kind === 'pb' || p.kind === 'nc'){
      const down = !!W.press[p.id];
      h += `<text x="${p.x + 50}" y="${p.y + 34}" class="wz-sym">${p.kind === 'pb' ? 'a接点' : 'b接点'}${down ? '(押)' : ''}</text>`;
    }
    if(p.kind === 'sensor'){
      h += `<text x="${p.x + 55}" y="${p.y + 32}" class="wz-sym">NPN${W.press[p.id] ? '(検出)' : ''}</text>`;
    }
    SIM.pinsOf(p).forEach(pin=>{
      const sel = W.sel === pin.key ? 'sel' : '';
      h += `<g class="wz-pin ${sel}" data-pin="${esc(pin.key)}"><circle cx="${pin.x}" cy="${pin.y}" r="9"/>`
        + `<text x="${pin.x}" y="${pin.y + 22}">${esc(pin.name)}</text></g>`;
    });
    return h;
  }

  function wiresSVG(){
    let h = '';
    W.wires.forEach((w, i)=>{
      const a = pinAt(w[0]);
      const b = pinAt(w[1]);
      if(!a || !b){
        return;
      }
      // 少したるませた曲線
      const sag = 30 + Math.abs(a.x - b.x) * 0.15;
      const d = `M${a.x} ${a.y} C${a.x} ${a.y + sag} ${b.x} ${b.y + sag} ${b.x} ${b.y}`;
      const lock = i < W.fixed ? 'lock' : '';
      h += `<path d="${d}" class="wz-wire ${lock}" stroke="${wireColor(w)}" data-w="${i}"/>`;
    });
    return h;
  }

  function draw(){
    const wrap = document.querySelector('.wz-wrap');
    if(!wrap){
      return;
    }
    const st = SIM.evaluate(W.pz, W.wires, W.press);
    let svg = '';
    W.pz.parts.forEach(p=>{
      svg += partSVG(p, st);
    });
    svg += wiresSVG();
    wrap.querySelector('.wz-board').innerHTML = `<svg viewBox="0 0 360 340">${svg}</svg>`;
    wrap.querySelector('.wz-warn').textContent = st.short ? '短絡しています!+24V と 0V が直接つながっています' : '';
    // 押す・検出のボタン
    let ops = '';
    W.pz.parts.forEach(p=>{
      if(p.kind === 'pb' || p.kind === 'nc' || p.kind === 'sensor'){
        const word = p.kind === 'sensor' ? '検出' : '押す';
        const on = W.press[p.id] ? 'on' : '';
        ops += `<button class="btn small wz-op ${on}" data-op="${esc(p.id)}">${esc(p.label || p.id)} を${word}</button>`;
      }
    });
    wrap.querySelector('.wz-ops').innerHTML = ops;
  }

  function tabsHTML(){
    return WIRE_PUZZLES.map(z=>{
      const done = saved()[z.id] ? 'done' : '';
      const cur = W.pz && W.pz.id === z.id ? 'cur' : '';
      return `<button class="wz-tab ${done} ${cur}" data-pz="${z.id}">${z.id}</button>`;
    }).join('');
  }

  function load(id){
    W.pz = WIRE_PUZZLES.find(z=>z.id === id) || WIRE_PUZZLES[0];
    W.wires = (W.pz.wires || []).map(w=>w.slice());
    W.fixed = W.wires.length;
    W.sel = null;
    W.press = {};
    const wrap = document.querySelector('.wz-wrap');
    wrap.querySelector('.wz-tabs').innerHTML = tabsHTML();
    wrap.querySelector('.wz-title').textContent = `${W.pz.id} ${W.pz.title}`;
    wrap.querySelector('.wz-goal').textContent = W.pz.goal;
    wrap.querySelector('.wz-msg').innerHTML = '';
    draw();
  }

  /* ---------- 操作 ---------- */

  function tapPin(key){
    if(!W.sel){
      W.sel = key;
    }else if(W.sel === key){
      W.sel = null;
    }else{
      const dup = W.wires.some(w=>(w[0] === W.sel && w[1] === key) || (w[0] === key && w[1] === W.sel));
      if(!dup){
        W.wires.push([W.sel, key]);
        if(window.SFX){
          SFX.play('place');
        }
      }
      W.sel = null;
    }
    draw();
  }

  function judgeWire(){
    const bad = SIM.check(W.pz, W.wires);
    const msg = document.querySelector('.wz-msg');
    if(bad){
      msg.innerHTML = `<div class="wz-ng">「${esc(bad.test.name)}」で合いません。<br>${esc(bad.msg)}</div>`;
      if(window.SFX){
        SFX.play('fail');
      }
      return;
    }
    saved()[W.pz.id] = true;
    persist();
    const i = WIRE_PUZZLES.indexOf(W.pz);
    const nx = WIRE_PUZZLES[i + 1];
    msg.innerHTML = `<div class="wz-ok">合格!配線は正しくつながっています。`
      + (nx ? ` <button class="btn small primary" data-pz="${nx.id}">次の問題へ</button>` : ' 全問クリア!')
      + '</div>';
    document.querySelector('.wz-tabs').innerHTML = tabsHTML();
    if(window.SFX){
      SFX.play('testOk');
    }
  }

  function openWiring(){
    document.querySelectorAll('.wz-wrap').forEach(e=>e.remove());
    const d = document.createElement('div');
    d.className = 'wz-wrap';
    d.innerHTML = '<div class="wz-in">'
      + '<div class="wz-head"><b class="wz-title"></b><button class="btn small" data-wz="close">閉じる</button></div>'
      + '<div class="wz-tabs"></div>'
      + '<p class="wz-goal"></p>'
      + '<div class="wz-board"></div>'
      + '<div class="wz-warn"></div>'
      + '<div class="wz-ops"></div>'
      + '<div class="wz-acts"><button class="btn small" data-wz="tip">ヒント</button>'
      + '<button class="btn small" data-wz="clear">線を消す</button>'
      + '<button class="btn primary" data-wz="judge">確かめる</button></div>'
      + '<div class="wz-msg"></div>'
      + '<p class="wz-note">端子をタップ → つなぐ先の端子をタップで線を引く。線をタップすると消える。</p>'
      + '</div>';
    document.body.appendChild(d);
    d.addEventListener('click', onClick);
    const first = WIRE_PUZZLES.find(z=>!saved()[z.id]) || WIRE_PUZZLES[0];
    load(first.id);
  }
  window.openWiring = openWiring;

  function onClick(e){
    const t = e.target;
    const pin = t.closest('[data-pin]');
    if(pin){
      tapPin(pin.dataset.pin);
      return;
    }
    const wire = t.closest('[data-w]');
    if(wire){
      const i = +wire.dataset.w;
      if(i >= W.fixed){
        W.wires.splice(i, 1);
        draw();
      }
      return;
    }
    const op = t.closest('[data-op]');
    if(op){
      W.press[op.dataset.op] = !W.press[op.dataset.op];
      draw();
      return;
    }
    const pz = t.closest('[data-pz]');
    if(pz){
      load(pz.dataset.pz);
      return;
    }
    const b = t.closest('[data-wz]');
    if(!b){
      return;
    }
    const k = b.dataset.wz;
    if(k === 'close'){
      document.querySelector('.wz-wrap').remove();
    }else if(k === 'clear'){
      W.wires = W.wires.slice(0, W.fixed);
      W.sel = null;
      draw();
    }else if(k === 'tip'){
      document.querySelector('.wz-msg').innerHTML = `<div class="wz-tip">${esc(W.pz.tip)}</div>`;
    }else if(k === 'judge'){
      judgeWire();
    }
  }

  /* ---------- マップの入口 ---------- */

  const baseShowMap = showMap;
  showMap = function(pro){
    baseShowMap(pro);
    document.querySelectorAll('.wz-entry').forEach(e=>e.remove());
    if(pro || !unlocked()){
      return;
    }
    const app = document.getElementById('app');
    if(!app){
      return;
    }
    const b = document.createElement('button');
    b.className = 'wz-entry';
    const n = WIRE_PUZZLES.filter(z=>saved()[z.id]).length;
    b.innerHTML = `${ic('bolt')} 配線の練習 <small>${n}/${WIRE_PUZZLES.length}</small>`;
    b.addEventListener('click', openWiring);
    app.appendChild(b);
    const g = document.querySelector('.goal-tower');
    if(g){
      b.style.top = Math.round(g.getBoundingClientRect().bottom + 6) + 'px';
    }
  };

  const css = document.createElement('style');
  css.textContent = [
    '.wz-entry{position:fixed;right:10px;top:120px;z-index:30;background:#1d2a52;color:#fff;border:0;border-radius:10px;padding:7px 11px;font-weight:700;font-size:13px;display:flex;align-items:center;gap:5px;box-shadow:0 3px 10px rgba(0,0,0,.3)}',
    '.wz-entry svg{width:15px;height:15px}',
    '.wz-entry small{opacity:.75}',
    '.wz-wrap{position:fixed;inset:0;z-index:8000;background:#0f1630;overflow:auto}',
    // 暗い背景の上でも読めるよう、ふつうのボタンの文字色を決める
    '.wz-in .btn:not(.primary){color:#1d2a52}',
    '.wz-in{max-width:560px;margin:0 auto;padding:12px 12px 24px;color:#fff}',
    '.wz-head{display:flex;justify-content:space-between;align-items:center;gap:8px}',
    '.wz-tabs{display:flex;gap:6px;margin:8px 0;flex-wrap:wrap}',
    '.wz-tab{border:1px solid #6a7bb0;background:transparent;color:#cdd6f4;border-radius:8px;padding:3px 10px;font-weight:700}',
    '.wz-tab.cur{background:#d4ff00;color:#1d2a52;border-color:#d4ff00}',
    '.wz-tab.done::after{content:" ✓";color:#4ade80}',
    '.wz-goal{font-size:13px;line-height:1.6;margin:4px 0 8px}',
    '.wz-board{background:#f2efe6;border-radius:12px}',
    '.wz-board svg{display:block;width:100%;height:auto;touch-action:manipulation}',
    '.wz-box{fill:#fff;stroke:#5b6478;stroke-width:1.5}',
    '.wz-name{font-size:11px;font-weight:700;fill:#24305e}',
    '.wz-sym{font-size:10px;fill:#555;text-anchor:middle}',
    '.wz-pin circle{fill:#d9dde6;stroke:#454c5e;stroke-width:1.5;cursor:pointer}',
    '.wz-pin.sel circle{fill:#d4ff00;stroke:#1d2a52;stroke-width:2.5}',
    '.wz-pin text{font-size:10px;text-anchor:middle;fill:#24305e;font-weight:700;pointer-events:none}',
    '.wz-led{fill:#5a2a2a;stroke:#333}',
    '.wz-led.on{fill:#ff4040;filter:drop-shadow(0 0 3px #ff4040)}',
    '.wz-lamp{fill:#3a4a3a;stroke:#333;stroke-width:1.5}',
    '.wz-lamp.on{fill:#7dff7d;filter:drop-shadow(0 0 6px #7dff7d)}',
    '.wz-wire{fill:none;stroke-width:3.5;stroke-linecap:round;cursor:pointer;opacity:.9}',
    '.wz-wire.lock{stroke-dasharray:6 3;cursor:default}',
    '.wz-warn{color:#ff8080;font-weight:700;font-size:13px;min-height:18px;margin:4px 0}',
    '.wz-ops{display:flex;gap:6px;flex-wrap:wrap}',
    '.wz-op.on{background:#d4ff00;color:#1d2a52}',
    '.wz-acts{display:flex;gap:6px;justify-content:flex-end;margin-top:8px}',
    '.wz-msg{margin-top:8px;font-size:13px;line-height:1.6}',
    '.wz-ng{background:#ffe3e3;color:#7a1a1a;border-radius:8px;padding:8px}',
    '.wz-ok{background:#dcfce7;color:#14532d;border-radius:8px;padding:8px}',
    '.wz-tip{background:#fff7d6;color:#4a3b00;border-radius:8px;padding:8px}',
    '.wz-note{font-size:11px;opacity:.7;margin-top:10px}',
  ].join('\n');
  document.head.appendChild(css);
})();
