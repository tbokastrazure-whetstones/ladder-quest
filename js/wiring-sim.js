/* =========================================================================
   疑似物理配線:部品の端子の位置と、電気が流れるかの計算
     端子は「部品ID.端子名」(例 PSU.+24、IN.X0、PB1.1)
     計算:線と、閉じているスイッチ(押したボタン・ON の出力リレー・検出中のセンサ)で
           つながった端子をまとめ(ネット)、+24V と 0V のどちらにつながるかを見る
   ========================================================================= */
(function(){
  'use strict';

  /* ---------- 部品の形と端子の位置 ---------- */

  function partBox(p){
    if(p.kind === 'psu'){
      return {w:130, h:52};
    }
    if(p.kind === 'in' || p.kind === 'out'){
      return {w:20 + p.pins.length * 40, h:56};
    }
    if(p.kind === 'sensor'){
      return {w:110, h:62};
    }
    return {w:100, h:62};
  }

  // 部品の端子:[{key, name, x, y}]
  function pinsOf(p){
    const list = [];
    const add = (name, dx, dy)=>{
      list.push({key:p.id + '.' + name, name, x:p.x + dx, y:p.y + dy});
    };
    if(p.kind === 'psu'){
      add('+24', 35, 40);
      add('0V', 95, 40);
    }else if(p.kind === 'in' || p.kind === 'out'){
      p.pins.forEach((n, i)=>add(n, 30 + i * 40, 44));
    }else if(p.kind === 'sensor'){
      add('茶', 22, 50);
      add('黒', 55, 50);
      add('青', 88, 50);
    }else{
      add('1', 25, 50);
      add('2', 75, 50);
    }
    return list;
  }

  /* ---------- つながりの計算(Union-Find) ---------- */

  function makeSet(){
    const parent = {};
    const find = a=>{
      if(parent[a] === undefined){
        parent[a] = a;
      }
      while(parent[a] !== a){
        parent[a] = parent[parent[a]];
        a = parent[a];
      }
      return a;
    };
    const join = (a, b)=>{
      parent[find(a)] = find(b);
    };
    return {find, join};
  }

  // 今の配線と操作で、入力・出力・ランプ・短絡を求める
  //   wires: [[a,b],…]、press: {PB1:true, S1:true…}
  function evaluate(pz, wires, press){
    let outs = {};
    let res = null;
    // 出力が入力で変わるので、3 回まわして落ち着かせる
    for(let k = 0; k < 3; k++){
      res = once(pz, wires, press, outs);
      outs = pz.plc(res.x) || {};
    }
    res.y = outs;
    return res;
  }

  function once(pz, wires, press, outs){
    const s = makeSet();
    wires.forEach(w=>s.join(w[0], w[1]));
    const P = 'PSU.+24';
    const N = 'PSU.0V';
    pz.parts.forEach(p=>{
      if(p.kind === 'pb' && press[p.id]){
        s.join(p.id + '.1', p.id + '.2');
      }
      if(p.kind === 'nc' && !press[p.id]){
        s.join(p.id + '.1', p.id + '.2');
      }
      if(p.kind === 'out'){
        p.pins.forEach(n=>{
          if(n !== 'COM' && outs[n]){
            s.join(p.id + '.' + n, p.id + '.COM');
          }
        });
      }
    });
    // センサは電源が入っていて、検出中のときだけ黒と青がつながる
    pz.parts.forEach(p=>{
      if(p.kind !== 'sensor'){
        return;
      }
      const powered = s.find(p.id + '.茶') === s.find(P) && s.find(p.id + '.青') === s.find(N);
      if(powered && press[p.id]){
        s.join(p.id + '.黒', p.id + '.青');
      }
    });
    const short = s.find(P) === s.find(N);
    const toP = a=>s.find(a) === s.find(P);
    const toN = a=>s.find(a) === s.find(N);
    const x = {};
    const lamp = {};
    pz.parts.forEach(p=>{
      if(p.kind === 'in'){
        const ss = p.id + '.S/S';
        p.pins.forEach(n=>{
          if(n === 'S/S'){
            return;
          }
          const xi = p.id + '.' + n;
          const sink = toP(ss) && toN(xi);
          const source = toN(ss) && toP(xi);
          x[n] = !short && (sink || source);
        });
      }
      if(p.kind === 'lamp'){
        const a = p.id + '.1';
        const b = p.id + '.2';
        lamp[p.id] = !short && ((toP(a) && toN(b)) || (toN(a) && toP(b)));
      }
    });
    return {x, lamp, short};
  }

  // テストを順に試し、最初に合わなかったものを返す(合格なら null)
  function check(pz, wires){
    for(const t of pz.tests){
      const r = evaluate(pz, wires, t.press);
      if(r.short){
        return {test:t, msg:'+24V と 0V が直接つながっています(短絡)。ヒューズが切れたり、電源がこわれたりする配線です。'};
      }
      for(const k in t.expect){
        const want = t.expect[k];
        const got = k in r.lamp ? r.lamp[k] : !!r.x[k];
        if(got !== want){
          return {test:t, msg:explain(pz, k, want)};
        }
      }
    }
    return null;
  }

  function explain(pz, k, want){
    if(/^X/.test(k)){
      if(want && pz.parts.some(p=>p.kind === 'sensor')){
        return `${k} が ON になりません。センサに電源(茶=+24V、青=0V)は入っていますか?黒(出力)は ${k} へ、S/S は +24V へ。`;
      }
      if(want){
        return `${k} が ON になりません。S/S は電源のどちらかにつながっていますか?ボタンやセンサは、${k} と「S/S の反対側の電源」の間に入っていますか?`;
      }
      return `${k} が ON のままです。ボタンを通らずに、${k} が電源へ直接つながっていませんか?`;
    }
    if(want){
      return `${k} がつきません。ランプの片方は +24V、もう片方は Y0 へ。COM は 0V につながっていますか?`;
    }
    return `${k} がつきっぱなしです。ランプが Y を通らずに、+24V と 0V へ直接つながっていませんか?`;
  }

  window.WIRE_SIM = {partBox, pinsOf, evaluate, check};
})();
