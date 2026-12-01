/* =========================================================================
   難しさを細かく分ける追加ステージ
     ・3-3b 遅れて止まるコンベア(止める合図を内部リレーで覚え、TON で数える)
     ・7-2b 範囲で比べる(3 以上 7 以下:比較を2つ直列)
     ・7-4b 数字スイッチの秒数だけつく(タイマの時間を数で決める。三菱の OUT T0 D0 にあたる)
   タイマの時間を数で決める「TON T0 DSW」もここで足す。
   ========================================================================= */
(function(){
  'use strict';

  /* ---------- タイマの時間を数で決める ---------- */

  // DSL:'TON T0 DSW' → 時間は数字スイッチの数(秒)
  const baseParseOut = parseOut;
  parseOut = function(s){
    const p = String(s == null ? '' : s).trim().split(/\s+/);
    if(p[0] === 'TON' && p[2] && !/^\d+$/.test(p[2])){
      return {t:'TON', n:p[1].toUpperCase(), pt:0, ptv:p[2]};
    }
    return baseParseOut(s);
  };

  const baseDoOut = PLC.prototype.doOut;
  PLC.prototype.doOut = function(o, p, dt){
    if(o && o.t === 'TON' && o.ptv){
      // 毎回、今の数から時間を決める(1 = 1秒)
      const o2 = Object.assign({}, o, {pt:Math.max(1, this.val(o.ptv)) * 1000});
      return baseDoOut.call(this, o2, p, dt);
    }
    return baseDoOut.call(this, o, p, dt);
  };

  const baseOutSVG = outSVG;
  outSVG = function(o, x0, xR, y, st, ri){
    let s = baseOutSVG(o, x0, xR, y, st, ri);
    if(o && o.t === 'TON' && o.ptv){
      s = s.replace(/>PT [\d.]+s</, `>${NUM_WORD(o.ptv)}の秒数<`);
      s = s.replace(/>[\d.]+秒でON</, `>${NUM_WORD(o.ptv)}の秒数<`);
      s = s.replace(/>(OUT \w+) K\d+</, `>$1 ${o.ptv}<`);
    }
    return s;
  };

  // 手札:xcards.ton:['T0 DSW'] のカード
  const baseHandTools = handTools;
  handTools = function(st){
    const secs = baseHandTools(st);
    const list = st.xcards && st.xcards.ton;
    const coil = secs.find(s=>s.cls === 's-coil');
    if(list && coil){
      for(const e of list){
        const [n, v] = e.split(' ');
        coil.groups[0].items.push({k:'TONV|' + n + ',' + v, t:'FB', a:'TONV', name:`TON ${NUM_WORD(v)}秒`});
      }
    }
    return secs;
  };

  const baseToolFor = toolFor;
  toolFor = function(where){
    const o = toolObj();
    if(o && o.t === 'TONV'){
      return where === 'out';
    }
    return baseToolFor(where);
  };

  const basePlaceTool = placeTool;
  placeTool = function(ri, r, c, where){
    const o = toolObj();
    const rg = G.prog[ri];
    if(!o || o.t !== 'TONV' || where !== 'out' || !rg){
      return basePlaceTool(ri, r, c, where);
    }
    const [n, v] = o.a.split(',');
    rg.out = {t:'TON', n, pt:0, ptv:v};
    G.pop = `o-${ri}`;
    edited();
    return true;
  };

  /* ---------- ステージ ---------- */

  const S33B = {
    id:'3-3b', area:3, title:'遅れて止まるコンベア', type:'build',
    story:'塔の荷物用コンベア。止めるボタンを押しても、上に残った荷物を流しきるまで3秒は動かしたい。',
    task:'PB1 を押すとモーター M が回り続ける。PB2 を押すと、その3秒後に止まる。',
    goal:'止めるボタンを押してから、3秒たって止まるようにしよう',
    steps:[
      ['{PB1|運転ボタン}を押してすぐ離す', '{MT|コンベア}が回り続ける'],
      ['{PB2|停止ボタン}を押してすぐ離す', 'まだ回っている'],
      ['3秒たつ', '{MT|コンベア}が止まる'],
    ],
    tip:'停止ボタンは一瞬しか押されない。「止める合図が来た」を内部リレー M1 の自己保持で覚え、M1 で TON を動かす。',
    io:[
      {a:'I0.0', name:'PB1', desc:'運転ボタン'},
      {a:'I0.1', name:'PB2', desc:'停止ボタン'},
      {a:'Q0.0', name:'MT', desc:'コンベア'},
    ],
    mem:[ {a:'M0.0', name:'M1', desc:'止める合図'} ],
    timers:['T0'],
    palette:['NO', 'NC', 'COIL', 'TON'], cols:4, maxRows:2, maxRungs:4,
    machine:[ {type:'pb', a:'I0.0', color:'green'}, {type:'pb', a:'I0.1', color:'red'}, {type:'motor', a:'Q0.0'} ],
    answer:[
      {r:['a:I0.0 + b:T0 - -', 'a:Q0.0'], o:'Q0.0'},
      {r:['a:I0.1 + b:T0 - -', 'a:M0.0'], o:'M0.0'},
      {r:['a:M0.0 - - -'], o:'TON T0 3000'},
    ],
    wrong:[
      [ {r:['a:I0.0 + b:T0 - -', 'a:Q0.0'], o:'Q0.0'}, {r:['a:I0.1 - - -'], o:'TON T0 3000'} ],
      [ {r:['a:I0.0 + b:I0.1 - -', 'a:Q0.0'], o:'Q0.0'} ],
    ],
    tests:[
      {name:'押すと回り続ける', s:[[0, 'I0.0=tap', ''], [300, '', 'Q0.0=1'], [2000, '', 'Q0.0=1']]},
      {name:'停止の3秒後に止まる', s:[[0, 'I0.0=tap', ''], [500, 'I0.1=tap', ''], [3000, '', 'Q0.0=1'], [3800, '', 'Q0.0=0']]},
      {name:'止まったあと、また動かせる', s:[[0, 'I0.0=tap', ''], [500, 'I0.1=tap', ''], [4000, 'I0.0=tap', ''], [4300, '', 'Q0.0=1'], [6000, '', 'Q0.0=1']]},
    ],
    hints:[
      'ラング1:運転ボタン(下の段にコンベアのa接点)→ T0 のb接点 → コンベア。',
      'ラング2:停止ボタン(下の段に M1 のa接点)→ T0 のb接点 → M1。ラング3:M1 → TON T0 3秒。',
    ],
    unlock:[],
  };

  const S72B = {
    id:'7-2b', area:7, title:'範囲で比べる(3 以上 7 以下)', type:'build',
    story:'荷物の温度の目安。ちょうどよい範囲(3〜7)のときだけ、緑のランプで知らせる。',
    task:'数字スイッチ DSW が 3 以上 7 以下なら PL1(緑)をつける。範囲の外なら消す。',
    goal:'数が決めた範囲の中にあるときだけ、ランプをつけよう',
    steps:[
      ['数字スイッチを 3〜7 にする', '{PL1|ちょうどよいランプ}がつく'],
      ['数字スイッチを 2 以下、または 8 以上にする', '消える'],
    ],
    tip:'「3 以上」かつ「7 以下」。2つの比較を横に並べる(直列)。',
    io:[ {a:'Q0.2', name:'PL1', desc:'ちょうどよいランプ'} ],
    palette:['COIL'], cols:4, maxRows:2, maxRungs:2,
    xcards:{cmp:['DSW>=3', 'DSW>3', 'DSW<=7', 'DSW<7']},
    machine:[ {type:'trainer', map:DEV_TRAINER_MAP, pallet:{start:'right', travel:3000}} ],
    answer:[ {r:['c:DSW>=3 c:DSW<=7 - -'], o:'Q0.2'} ],
    wrong:[
      [ {r:['c:DSW>3 c:DSW<7 - -'], o:'Q0.2'} ],
      [ {r:['c:DSW>=3 + - - -', 'c:DSW<=7'], o:'Q0.2'} ],
    ],
    tests:[
      {name:'3 と 7 はつく', s:[[0, 'DSW=3', ''], [300, '', 'Q0.2=1'], [400, 'DSW=7', ''], [700, '', 'Q0.2=1']]},
      {name:'2 と 8 は消える', s:[[0, 'DSW=2', ''], [300, '', 'Q0.2=0'], [400, 'DSW=8', ''], [700, '', 'Q0.2=0']]},
      {name:'5 はつく', s:[[0, 'DSW=5', ''], [300, '', 'Q0.2=1']]},
    ],
    hints:[
      '比較「数字SW≥3」と「数字SW≤7」を、1行目に横に並べる。',
      '縦に並べる(並列)と「どちらか」になって、9 でもついてしまう。',
    ],
    unlock:[],
  };

  const S74B = {
    id:'7-4b', area:7, title:'数字スイッチの秒数だけつく', type:'build',
    story:'港の合図灯。つけておく秒数を、プログラムを変えずに数字スイッチで決めたい。',
    task:'PB1 を押すと PL1 がつき、数字スイッチ DSW の秒数がたつと消える。',
    goal:'数字スイッチで決めた秒数だけ、ランプをつけよう',
    steps:[
      ['数字スイッチを 2 にして{PB1|合図ボタン}を押す', '{PL1|合図灯}がつく'],
      ['2秒たつ', '{PL1|合図灯}が消える'],
    ],
    tip:'タイマの時間は数でも決められる(三菱では OUT T0 D0 のように書く)。手札の「TON 数字SW秒」を使う。',
    io:[
      {a:'I0.5', name:'PB1', desc:'合図ボタン'},
      {a:'Q0.2', name:'PL1', desc:'合図灯'},
    ],
    timers:['T0'],
    palette:['NO', 'NC', 'COIL'], cols:4, maxRows:2, maxRungs:3,
    xcards:{ton:['T0 DSW']},
    machine:[ {type:'trainer', map:DEV_TRAINER_MAP, pallet:{start:'right', travel:3000}} ],
    answer:[
      {r:['a:I0.5 + b:T0 - -', 'a:Q0.2'], o:'Q0.2'},
      {r:['a:Q0.2 - - -'], o:'TON T0 DSW'},
    ],
    wrong:[
      [ {r:['a:I0.5 + b:T0 - -', 'a:Q0.2'], o:'Q0.2'}, {r:['a:Q0.2 - - -'], o:'TON T0 3000'} ],
      [ {r:['a:I0.5 - - -'], o:'Q0.2'} ],
    ],
    tests:[
      {name:'2 なら2秒', s:[[0, 'DSW=2 I0.5=tap', ''], [1500, '', 'Q0.2=1'], [2400, '', 'Q0.2=0']]},
      {name:'5 なら5秒', s:[[0, 'DSW=5 I0.5=tap', ''], [4500, '', 'Q0.2=1'], [5400, '', 'Q0.2=0']]},
    ],
    hints:[
      'ラング1:合図ボタン(下の段に合図灯のa接点)→ T0 のb接点 → 合図灯。',
      'ラング2:合図灯のa接点 → 「TON 数字SW秒」。',
    ],
    unlock:[],
  };

  function insertAfter(id, st){
    if(STAGES.some(s=>s.id === st.id)){
      return;
    }
    const i = STAGES.findIndex(s=>s.id === id);
    if(i >= 0){
      STAGES.splice(i + 1, 0, st);
    }
  }

  insertAfter('3-3', S33B);
  insertAfter('7-2', S72B);
  insertAfter('7-4', S74B);

  Object.assign(STAGE_TERMS, {
    '3-3b':['内部リレー'],
  });
})();
