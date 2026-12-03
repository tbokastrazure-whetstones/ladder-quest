/* =========================================================================
   エリア12 時計塔の制御室(1級:モードと登録と時刻)
     12-1 1回だけ/くり返し(単サイクルと連続)
     12-2 数を登録する(DSW の数を D20 に覚える)
     12-3 秒を刻む(1 秒ごとに数える時計)
     12-4 時刻で動かす(決めた秒数ごとに 1 往復)
     12-5 ボス:area12-boss.js
   ========================================================================= */
(function(){
  'use strict';

  AREAS.push({
    no:12,
    name:'時計塔の制御室',
    icon:'tower',
    color:'#6b4f7a',
    learn:'単サイクルと連続、数の登録、1 秒ごとに数える時計、時刻で動かす',
  });
  ISLES[12] = {img:'island12.webp', ar:640 / 611, lamp:[.5, .45]};

  // 詰まりスイッチなしの実習機(SS1 はモードや運転に使う)
  const TR = ()=>({type:'trainer', map:DEV_TRAINER_MAP, pallet:{start:'right', travel:3000}});
  const ALWAYS = {a:'M8000', name:'M8000', desc:'常時ON'};
  const PB2 = {a:'I0.6', name:'PB2', desc:'登録ボタン'};
  const PB3 = {a:'I0.7', name:'PB3', desc:'起動ボタン'};
  const PB4 = {a:'I1.0', name:'PB4', desc:'リセットボタン'};
  const LS2 = {a:'I0.1', name:'LS2', desc:'左端センサ'};
  const LS1 = {a:'I0.0', name:'LS1', desc:'右端センサ'};
  const BL = {a:'Q0.0', name:'BL', desc:'コンベア左行'};
  const BR = {a:'Q0.1', name:'BR', desc:'コンベア右行'};
  const NO_BOTH = {all:['Q0.0', 'Q0.1'], msg:'左行きと右行きが同時に入っています'};

  const MOVE_OUT = [
    {r:['c:D10=1 - - -'], o:'Q0.0'},
    {r:['c:D10=2 - - -'], o:'Q0.1'},
  ];

  // 12-1
  const CYCLE = [
    {r:['p:I0.7 c:D10=0 - -'], o:'MOV 1 D10'},
    {r:['a:I0.1 c:D10=1 - -'], o:'MOV 2 D10'},
    {r:['a:I0.0 c:D10=2 a:I1.2 -'], o:'MOV 1 D10'},
    {r:['a:I0.0 c:D10=2 b:I1.2 -'], o:'MOV 0 D10'},
  ];
  const CYCLE_TAIL = MOVE_OUT.concat([ {r:['a:M8000 - - -'], o:'BCD D10 DPL'} ]);

  // 12-2
  const REG = [ {r:['p:I0.6 c:D10=0 - -'], o:'MOV DSW D20'} ];
  const REG_RUN = [
    {r:['p:I0.7 c:D10=0 c:C0<D20 -'], o:'MOV 1 D10'},
    {r:['a:I0.1 c:D10=1 - -'], o:'MOV 2 D10'},
    {r:['a:I0.0 c:D10=2 - -'], o:'CTU C0 99'},
    {r:['a:I0.0 c:D10=2 - c:C0<D20'], o:'MOV 1 D10'},
    {r:['a:I0.0 c:D10=2 - c:C0>=D20'], o:'MOV 0 D10'},
    {r:['a:I1.0 c:D10=0 - -'], o:'RST C0'},
  ];
  const REG_TAIL = MOVE_OUT.concat([ {r:['a:M8000 - - -'], o:'BCD D20 DPL'} ]);

  // 12-3
  const CLOCK = [
    {r:['a:I1.2 b:T0 - -'], o:'TON T0 1000'},
    {r:['a:T0 - - -'], o:'CTU C0 99'},
  ];
  const CLOCK_TAIL = [
    {r:['c:C0>=DSW - - -'], o:'Q0.2'},
    {r:['a:I1.0 - - -'], o:'RST C0'},
    {r:['a:M8000 - - -'], o:'BCD C0 DPL'},
  ];

  // 12-4
  const TIMED = [
    {r:['a:I1.2 b:T0 c:D10=0 -'], o:'TON T0 1000'},
    {r:['a:T0 - - -'], o:'CTU C0 99'},
    {r:['c:C0>=DSW c:D10=0 - -'], o:'MOV 1 D10'},
    {r:['c:D10=1 - - -'], o:'RST C0'},
    {r:['a:I0.1 c:D10=1 - -'], o:'MOV 2 D10'},
    {r:['a:I0.0 c:D10=2 - -'], o:'MOV 0 D10'},
  ];
  const TIMED_TAIL = MOVE_OUT.concat([ {r:['a:M8000 - - -'], o:'BCD C0 DPL'} ]);

  const AREA12_STAGES = [
    {
      id:'12-1', area:12, title:'1回だけ/くり返し', type:'build',
      story:'時計塔の歯車を運ぶライン。ふだんは 1 往復で止めたいが、忙しい日はずっとくり返したい。',
      task:'PB3 で 1 往復する(1 左へ → 2 右へ)。右端に着いたとき、SS1(連続)が ON ならまた 1 へ、OFF なら 0 で止まる。表示は D10。',
      goal:'スイッチひとつで「1回だけ」と「くり返し」を切りかえよう',
      steps:[
        ['{SS1|連続スイッチ}OFF で{PB3|起動ボタン}', '1 往復して止まる'],
        ['{SS1|連続スイッチ}ON で起動', '右端に着くたびにまた左へ'],
        ['途中で{SS1|連続スイッチ}を OFF', 'その往復が終わったら止まる'],
      ],
      tip:'1 往復だけを「単サイクル」、くり返しを「連続」という。右端に着いたときの行を、スイッチの a接点と b接点で 2 本に分ける。',
      io:[PB3, {a:'I1.2', name:'SS1', desc:'連続スイッチ'}, LS2, LS1, ALWAYS, BL, BR],
      palette:['NO', 'NC', 'P', 'COIL'], cols:4, maxRows:2, maxRungs:9,
      xcards:{cmp:['D10=0', 'D10=1', 'D10=2'], mov:['0 D10', '1 D10', '2 D10'], ops:['BCD D10 DPL']},
      machine:[TR()],
      answer:CYCLE.concat(CYCLE_TAIL),
      wrong:[
        // くり返しの行がない
        [CYCLE[0], CYCLE[1], {r:['a:I0.0 c:D10=2 - -'], o:'MOV 0 D10'}].concat(CYCLE_TAIL),
      ],
      forbid:[NO_BOTH],
      tests:[
        {name:'1回だけ', s:[[0, 'I0.7=tap', ''], [3500, '', 'Q0.1=1'], [7000, '', 'Q0.0=0 Q0.1=0 DPL=0']]},
        {name:'くり返し、OFF で止まる', s:[
          [0, 'I1.2=1 I0.7=tap', ''],
          [7000, '', 'Q0.0=1 DPL=1'],
          [7100, 'I1.2=0', ''],
          [13000, '', 'Q0.0=0 Q0.1=0 DPL=0'],
        ]},
      ],
      hints:[
        '起動と左端までは 11-3 と同じ。',
        '右端センサ・「D10=2」・連続スイッチ(a接点)→ MOV 1。同じで b接点 → MOV 0。',
      ],
      unlock:[],
    },
    {
      id:'12-2', area:12, title:'数を登録する', type:'build',
      story:'数字スイッチは、だれかがさわると変わってしまう。決めた回数を、ボタンで PLC の中に覚えさせたい。',
      task:'止まっているとき PB2(登録)を押すと、DSW の数を D20 に写す。表示は D20。PB3 で D20 の回数だけ往復する(C0 で数える)。終わったあと PB4 で C0 を 0 に戻す。登録したあとで DSW を回しても、回数は変わらない。',
      goal:'数字スイッチの数を、ボタンで覚えさせよう',
      steps:[
        ['数字スイッチ 2 で{PB2|登録ボタン}', '表示 2'],
        ['数字スイッチを 5 に回す', '表示は 2 のまま'],
        ['{PB3|起動ボタン}', '2 往復して止まる'],
      ],
      tip:'MOV「DSW→D20」で数を写すことを「登録」という。比べるときは DSW ではなく D20 を使う。',
      io:[PB2, PB3, PB4, LS2, LS1, ALWAYS, BL, BR],
      counters:['C0'],
      palette:['NO', 'NC', 'P', 'COIL', 'CTU'], cols:4, maxRows:2, maxRungs:12,
      xcards:{
        cmp:['D10=0', 'D10=1', 'D10=2', 'C0<D20', 'C0>=D20'],
        mov:['0 D10', '1 D10', '2 D10', 'DSW D20'],
        ops:['BCD D20 DPL'],
      },
      machine:[TR()],
      answer:REG.concat(REG_RUN, REG_TAIL),
      wrong:[
        // 登録せずに DSW と比べている
        REG.concat(REG_RUN.map(x=>({r:x.r.map(s=>s.replace(/D20/g, 'DSW')), o:x.o})), REG_TAIL),
      ],
      forbid:[NO_BOTH],
      tests:[
        {name:'登録した回数だけ往復', s:[
          [0, 'DSW=2 I0.6=tap', ''],
          [300, 'DSW=5', 'DPL=2'],
          [500, 'I0.7=tap', ''],
          [13500, '', 'Q0.0=0 Q0.1=0 DPL=2'],
        ]},
      ],
      hints:[
        '↑登録ボタン・「D10=0」→ MOV「DSW→D20」。表示は BCD「D20→表示」。',
        '回数は 9-5 と同じ形で、DSW のかわりに D20 と比べる。',
      ],
      unlock:[],
    },
    {
      id:'12-3', area:12, title:'秒を刻む', type:'build',
      story:'時計塔の針が止まっている。1 秒ごとに数を増やす「時計」を PLC で作りたい。',
      task:'SS1(運転)が ON の間、T0 で 1 秒をはかり、1 秒たつたびに C0 を 1 増やす(T0 は自分の b接点でやり直す)。C0 が DSW 以上になったら PL1(時報ランプ)。PB4 で C0 を 0 に戻す。表示は C0。',
      goal:'1 秒ごとに数える時計を作ろう',
      steps:[
        ['数字スイッチ 3、{SS1|運転スイッチ}ON', '表示が 1、2、3 と増える'],
        ['表示 3', '{PL1|時報ランプ}がつく'],
        ['{PB4|リセットボタン}', '表示 0 から数え直す'],
      ],
      tip:'タイマの条件に自分の b接点を入れると、時間がたった次の瞬間にやり直す。この「一瞬だけ ON」をカウンタで数えると時計になる。',
      io:[{a:'I1.2', name:'SS1', desc:'運転スイッチ'}, PB4, ALWAYS, {a:'Q0.2', name:'PL1', desc:'時報ランプ'}],
      timers:['T0'],
      counters:['C0'],
      palette:['NO', 'NC', 'P', 'COIL', 'TON', 'CTU'], cols:4, maxRows:2, maxRungs:8,
      xcards:{cmp:['C0>=DSW'], ops:['BCD C0 DPL']},
      machine:[TR()],
      answer:CLOCK.concat(CLOCK_TAIL),
      wrong:[
        // 自分の b接点がなく、1 回しか数えない
        [{r:['a:I1.2 - - -'], o:'TON T0 1000'}, CLOCK[1]].concat(CLOCK_TAIL),
      ],
      tests:[
        {name:'1 秒ごとに増えて時報', s:[
          [0, 'DSW=3 I1.2=1', ''],
          [1300, '', 'DPL=1 Q0.2=0'],
          [3400, '', 'DPL=3 Q0.2=1'],
          [3500, 'I1.0=tap', ''],
          [3800, '', 'DPL=0 Q0.2=0'],
        ]},
      ],
      hints:[
        '運転スイッチ・T0 の b接点 → TON T0 1 秒。T0 の a接点 → CTU C0。',
        '「C0>=DSW」→ 時報ランプ。リセットボタン → RST C0。表示は BCD「C0→表示」。',
      ],
      unlock:[],
    },
    {
      id:'12-4', area:12, title:'時刻で動かす', type:'build',
      story:'時計が動いた。こんどは、決めた秒数ごとに歯車を 1 往復運ばせたい。',
      task:'SS1(運転)ON で、止まっている間(D10=0)だけ 1 秒ごとに C0 を数える。C0 が DSW 以上になったら 1 往復する(1 左へ → 2 右へ → 0)。動き出したら C0 を 0 に戻す。表示は C0。',
      goal:'決めた秒数ごとに、自動で 1 往復させよう',
      steps:[
        ['数字スイッチ 2、{SS1|運転スイッチ}ON', '2 秒で動き出す'],
        ['1 往復して右端に戻る', '止まって、また数え始める'],
        ['2 秒たつ', 'また動き出す'],
      ],
      tip:'待っている間だけ時計を進める。動き出した工程で RST すれば、次の往復は 0 秒から数え直せる。',
      io:[{a:'I1.2', name:'SS1', desc:'運転スイッチ'}, LS2, LS1, ALWAYS, BL, BR],
      timers:['T0'],
      counters:['C0'],
      palette:['NO', 'NC', 'P', 'COIL', 'TON', 'CTU'], cols:4, maxRows:2, maxRungs:12,
      xcards:{cmp:['D10=0', 'D10=1', 'D10=2', 'C0>=DSW'], mov:['0 D10', '1 D10', '2 D10'], ops:['BCD C0 DPL']},
      machine:[TR()],
      answer:TIMED.concat(TIMED_TAIL),
      wrong:[
        // 動いている間も数えてしまい、戻るとすぐ次が始まる
        [{r:['a:I1.2 b:T0 - -'], o:'TON T0 1000'}].concat(TIMED.slice(1), TIMED_TAIL),
      ],
      forbid:[NO_BOTH],
      tests:[
        {name:'2 秒ごとに 1 往復', s:[
          [0, 'DSW=2 I1.2=1', ''],
          [1500, '', 'Q0.0=0'],
          [2500, '', 'Q0.0=1'],
          [9000, '', 'Q0.0=0 Q0.1=0'],
          [10600, '', 'Q0.0=1'],
        ]},
      ],
      hints:[
        '運転スイッチ・T0 の b接点・「D10=0」→ TON 1 秒。T0 → CTU C0。',
        '「C0>=DSW」・「D10=0」→ MOV 1。「D10=1」→ RST C0。往復は 11-3 と同じ。',
      ],
      unlock:[],
    },
  ];

  STAGES.push(...AREA12_STAGES);
})();
