/* =========================================================================
   エリア13 天空の大制御塔(最後のエリア、1級の総仕上げ)
     13-1 モードを選ぶ(DSW の番号を D21 に登録:1 手動、2 単サイクル、3 連続)
     13-2 手動モード(押している間だけ動く寸動)
     13-3 3つのモード
     13-4 ボス:area13-boss.js(1級の模擬、制限時間つき)
   PB4 = モード登録ボタン(止まっているときだけ)
   ========================================================================= */
(function(){
  'use strict';

  AREAS.push({
    no:13,
    name:'天空の大制御塔',
    icon:'bolt',
    color:'#3a4f8f',
    final:true,
    learn:'モードの登録、手動(寸動)、単サイクルと連続の切りかえ、1級の総仕上げ',
  });
  ISLES[13] = {img:'island13.webp', ar:640 / 558, lamp:[.5, .3]};

  const TR = ()=>({type:'trainer', map:DEV_TRAINER_MAP, pallet:{start:'right', travel:3000}});
  const ALWAYS = {a:'M8000', name:'M8000', desc:'常時ON'};
  const PB1 = {a:'I0.5', name:'PB1', desc:'左寸動ボタン'};
  const PB2 = {a:'I0.6', name:'PB2', desc:'右寸動ボタン'};
  const PB3 = {a:'I0.7', name:'PB3', desc:'起動ボタン'};
  const PB4 = {a:'I1.0', name:'PB4', desc:'モード登録ボタン'};
  const LS2 = {a:'I0.1', name:'LS2', desc:'左端センサ'};
  const LS1 = {a:'I0.0', name:'LS1', desc:'右端センサ'};
  const BL = {a:'Q0.0', name:'BL', desc:'コンベア左行'};
  const BR = {a:'Q0.1', name:'BR', desc:'コンベア右行'};
  const NO_BOTH = {all:['Q0.0', 'Q0.1'], msg:'左行きと右行きが同時に入っています'};

  // 13-1
  const MODE_REG = [ {r:['p:I1.0 c:D10=0 - -'], o:'MOV DSW D21'} ];
  const MODE_LAMP = [
    {r:['c:D21=1 - - -'], o:'Q0.2'},
    {r:['c:D21=2 - - -'], o:'Q0.3'},
    {r:['c:D21=3 - - -'], o:'Q0.4'},
  ];
  const SHOW_MODE = [ {r:['a:M8000 - - -'], o:'BCD D21 DPL'} ];

  // 13-2 手動:押している間だけ(端とインターロックつき)
  const JOG = [
    {r:['a:I0.5 b:I0.1 c:D21=1 b:Q0.1'], o:'Q0.0'},
    {r:['a:I0.6 b:I0.0 c:D21=1 b:Q0.0'], o:'Q0.1'},
  ];

  const AREA13_STAGES = [
    {
      id:'13-1', area:13, title:'モードを選ぶ', type:'build',
      story:'天空の大制御塔の制御室。塔を動かす前に、運転のしかた(モード)を決めて PLC に覚えさせる。',
      task:'止まっているとき(D10=0)PB4 を押すと、DSW の番号を D21 に登録する。D21=1 なら PL1(手動)、2 なら PL2(単サイクル)、3 なら PL3(連続)をつける。表示は D21。',
      goal:'数字スイッチでモードを選び、ボタンで登録しよう',
      steps:[
        ['数字スイッチ 2 で{PB4|モード登録ボタン}', '{PL2|単サイクルランプ}、表示 2'],
        ['数字スイッチを 3 に回す', 'まだ 2 のまま'],
        ['もう一度{PB4|モード登録ボタン}', '{PL3|連続ランプ}、表示 3'],
      ],
      tip:'1級ではモードを3つ使い分ける。登録(12-2)と同じ形で、今のモードを D21 に覚えておく。',
      io:[PB4, ALWAYS, {a:'Q0.2', name:'PL1', desc:'手動ランプ'}, {a:'Q0.3', name:'PL2', desc:'単サイクルランプ'}, {a:'Q0.4', name:'PL3', desc:'連続ランプ'}],
      palette:['NO', 'NC', 'P', 'COIL'], cols:4, maxRows:2, maxRungs:8,
      xcards:{cmp:['D10=0', 'D21=1', 'D21=2', 'D21=3'], mov:['DSW D21'], ops:['BCD D21 DPL']},
      machine:[TR()],
      answer:MODE_REG.concat(MODE_LAMP, SHOW_MODE),
      wrong:[
        // 連続のランプがない
        MODE_REG.concat(MODE_LAMP.slice(0, 2), SHOW_MODE),
      ],
      tests:[
        {name:'登録してランプ', s:[
          [0, 'DSW=2 I1.0=tap', ''],
          [300, 'DSW=3', 'Q0.3=1 Q0.4=0 DPL=2'],
          [500, 'I1.0=tap', ''],
          [800, '', 'Q0.3=0 Q0.4=1 DPL=3'],
        ]},
      ],
      hints:[
        '↑モード登録ボタン・「D10=0」→ MOV「DSW→D21」。',
        '「D21=1」→ PL1、「D21=2」→ PL2、「D21=3」→ PL3。',
      ],
      unlock:[],
    },
    {
      id:'13-2', area:13, title:'手動モード', type:'build',
      story:'塔の点検では、少しずつ動かして位置を合わせたい。手動モードのときだけ、ボタンを押している間だけ動かす。',
      task:'PB4 で DSW の番号を D21 に登録する。D21=1(手動)のとき、PB1 を押している間は左へ(左端では止まる)、PB2 を押している間は右へ(右端では止まる)。左行きと右行きは同時に入らないようにする。手動以外のモードでは動かない。表示は D21。',
      goal:'手動モードのときだけ、押している間だけ動かそう',
      steps:[
        ['数字スイッチ 1 で登録、{PB1|左寸動ボタン}を押す', '押している間だけ左へ'],
        ['左端まで押し続ける', '左端で止まる'],
        ['数字スイッチ 2 で登録して{PB1|左寸動ボタン}', '動かない'],
      ],
      tip:'押している間だけ動くことを「寸動(インチング)」という。自己保持はしない。',
      io:[PB1, PB2, PB4, LS2, LS1, ALWAYS, BL, BR],
      palette:['NO', 'NC', 'P', 'COIL'], cols:4, maxRows:2, maxRungs:8,
      xcards:{cmp:['D10=0', 'D21=1'], mov:['DSW D21'], ops:['BCD D21 DPL']},
      machine:[TR()],
      answer:MODE_REG.concat(JOG, SHOW_MODE),
      wrong:[
        // モードを見ていない
        MODE_REG.concat([
          {r:['a:I0.5 b:I0.1 b:Q0.1 -'], o:'Q0.0'},
          {r:['a:I0.6 b:I0.0 b:Q0.0 -'], o:'Q0.1'},
        ], SHOW_MODE),
      ],
      forbid:[NO_BOTH],
      tests:[
        {name:'手動は押している間だけ', s:[
          [0, 'DSW=1 I1.0=tap', ''],
          [300, 'I0.5=1', ''],
          [600, '', 'Q0.0=1'],
          [1000, 'I0.5=0', ''],
          [1300, '', 'Q0.0=0'],
        ]},
        {name:'手動以外では動かない', s:[
          [0, 'DSW=2 I1.0=tap', ''],
          [300, 'I0.5=1', ''],
          [600, '', 'Q0.0=0'],
        ]},
      ],
      hints:[
        '左寸動ボタン・左端センサの b接点・「D21=1」・右行の b接点 → 左行。',
        '右も同じ形(右寸動ボタン・右端センサの b接点・「D21=1」・左行の b接点 → 右行)。',
      ],
      unlock:[],
    },
  ];

  STAGES.push(...AREA13_STAGES);
})();
