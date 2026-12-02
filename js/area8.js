/* =========================================================================
   エリア8 港の検査場(2級:2けたの数と計算)
     8-1 2けたを表示する(BCD)/ 8-2 足していく(ADD と ↑接点)/ 8-3 残りを表示する(SUB)
     8-4 上限で止める(比較で足すのをやめる)/ 8-5 ボス:残り回数を表示する運搬船
   ========================================================================= */
(function(){
  'use strict';

  AREAS.push({
    no:8,
    name:'港の検査場',
    icon:'factory',
    color:'#0f7fa8',
    learn:'2けたの表示(BCD)、足し算(ADD)、引き算(SUB)、上限',
  });
  ISLES[8] = {img:'island8.webp', ar:640 / 462, lamp:[.5, .45]};

  const TR = {type:'trainer', map:DEV_TRAINER_MAP, pallet:{start:'right', travel:3000}};
  const ALWAYS = {a:'M8000', name:'M8000', desc:'常時ON'};
  const PB1 = {a:'I0.5', name:'PB1', desc:'数えるボタン'};
  const PB4 = {a:'I1.0', name:'PB4', desc:'リセットボタン'};

  // 押してすぐ離すを n 回(0.3秒ごと)
  function taps(addr, n, from){
    const s = [];
    for(let i = 0; i < n; i++){
      s.push([from + i * 300, addr + '=tap', '']);
    }
    return s;
  }

  const AREA8_STAGES = [
    {
      id:'8-1', area:8, title:'2けたを表示する(BCD)', type:'build',
      story:'検査場の表示板は2けた。10 個をこえても、数をちゃんと出したい。',
      task:'PB1 を押すたびに数え、その数をいつも 7セグ表示に出す(10 以上も正しく)。PB4 で 0 に戻す。',
      goal:'10 以上の数も、表示に正しく出そう',
      steps:[
        ['{PB1|数えるボタン}を12回押す', '表示が 12 になる'],
        ['{PB4|リセットボタン}を押す', '表示が 0 になる'],
      ],
      tip:'7セグ表示は BCD という形で数を受け取る。MOV のままだと 10 以上が「E」になる。BCD 命令で変えて送ろう(三菱:BCD C0 K2Y20)。',
      io:[PB1, PB4, ALWAYS],
      counters:['C0'],
      palette:['NO', 'NC', 'COIL', 'CTU'], cols:4, maxRows:2, maxRungs:4,
      xcards:{mov:['C0 DPL'], ops:['BCD C0 DPL']},
      machine:[TR],
      answer:[
        {r:['a:I0.5 - - -'], o:'CTU C0 99'},
        {r:['a:I1.0 - - -'], o:'RST C0'},
        {r:['a:M8000 - - -'], o:'BCD C0 DPL'},
      ],
      wrong:[
        [ {r:['a:I0.5 - - -'], o:'CTU C0 99'}, {r:['a:I1.0 - - -'], o:'RST C0'}, {r:['a:M8000 - - -'], o:'MOV C0 DPL'} ],
      ],
      tests:[
        {name:'12 回で 12', s:taps('I0.5', 12, 0).concat([[3800, '', 'DPL=12']])},
        {name:'リセットで 0', s:taps('I0.5', 3, 0).concat([[1200, 'I1.0=tap', ''], [1500, '', 'DPL=0']])},
      ],
      hints:[
        'カウンタと RST は 7-3 と同じ。表示の行だけ変える。',
        '常時ON → 「BCD C0の数→表示」。',
      ],
      unlock:[],
    },
    {
      id:'8-2', area:8, title:'足していく(ADD)', type:'build',
      story:'荷物の重さを1つずつ数字スイッチで入れ、合計を表示したい。',
      task:'PB1 を押すたびに、数字スイッチ DSW の数を D0 に足す(1回押して1回だけ)。D0 をいつも表示に出す。PB4 で D0 を 0 にする。',
      goal:'押すたびに数字スイッチの数を足して、合計を表示しよう',
      steps:[
        ['数字スイッチを 3 にして{PB1|足すボタン}を押す', '表示が 3'],
        ['数字スイッチを 5 にして押す', '表示が 8'],
        ['{PB4|リセットボタン}を押す', '表示が 0'],
      ],
      tip:'ADD は電気が届いている間、スキャンのたびに足し続ける。1回だけ足すには ↑a接点(押した瞬間だけ通る)を使う。',
      io:[
        {a:'I0.5', name:'PB1', desc:'足すボタン'},
        PB4, ALWAYS,
      ],
      palette:['NO', 'NC', 'P'], cols:4, maxRows:2, maxRungs:4,
      xcards:{mov:['0 D0'], ops:['ADD D0 DSW D0', 'BCD D0 DPL']},
      machine:[TR],
      answer:[
        {r:['p:I0.5 - - -'], o:'ADD D0 DSW D0'},
        {r:['a:I1.0 - - -'], o:'MOV 0 D0'},
        {r:['a:M8000 - - -'], o:'BCD D0 DPL'},
      ],
      wrong:[
        [ {r:['a:I0.5 - - -'], o:'ADD D0 DSW D0'}, {r:['a:I1.0 - - -'], o:'MOV 0 D0'}, {r:['a:M8000 - - -'], o:'BCD D0 DPL'} ],
      ],
      tests:[
        {name:'3、8、13 と増える', s:[[0, 'DSW=3', ''], [200, 'I0.5=tap', ''], [500, '', 'DPL=3'], [600, 'DSW=5', ''], [800, 'I0.5=tap', ''], [1100, '', 'DPL=8'], [1300, 'I0.5=tap', ''], [1600, '', 'DPL=13']]},
        {name:'リセットで 0', s:[[0, 'DSW=4', ''], [200, 'I0.5=tap', ''], [500, 'I1.0=tap', ''], [800, '', 'DPL=0']]},
      ],
      hints:[
        '1本目:↑足すボタン → ADD「D0+数字SW→D0」。ふつうの a接点だと、押している間に何回も足してしまう。',
        '2本目:リセットボタン → MOV「0→D0」。3本目:常時ON → BCD「D0→表示」。',
      ],
      unlock:[],
    },
    {
      id:'8-3', area:8, title:'残りを表示する(SUB)', type:'build',
      story:'今日の計画は 12 箱。積むたびに「あと何箱か」を表示したい。',
      task:'PB1 を押すたびに C0 で数え、残り(12 − C0)を D1 に入れて表示する。残りが 0 になったら PL1。PB4 で数を 0 に戻す。',
      goal:'計画の数から引き算して、残りを表示しよう',
      steps:[
        ['{PB1|積んだボタン}を3回押す', '表示が 9'],
        ['12回押す', '表示が 0 になり、{PL1|完了ランプ}がつく'],
      ],
      tip:'引き算は「12 − C0の数」。順番を逆にすると、いつも 0 になる。',
      io:[
        {a:'I0.5', name:'PB1', desc:'積んだボタン'},
        PB4, ALWAYS,
        {a:'Q0.2', name:'PL1', desc:'完了ランプ'},
      ],
      counters:['C0'],
      palette:['NO', 'NC', 'COIL', 'CTU'], cols:4, maxRows:2, maxRungs:6,
      xcards:{cmp:['D1=0', 'D1>0'], ops:['SUB 12 C0 D1', 'SUB C0 12 D1', 'BCD D1 DPL']},
      machine:[TR],
      answer:[
        {r:['a:I0.5 - - -'], o:'CTU C0 99'},
        {r:['a:I1.0 - - -'], o:'RST C0'},
        {r:['a:M8000 - - -'], o:'SUB 12 C0 D1'},
        {r:['a:M8000 - - -'], o:'BCD D1 DPL'},
        {r:['c:D1=0 - - -'], o:'Q0.2'},
      ],
      wrong:[
        [
          {r:['a:I0.5 - - -'], o:'CTU C0 99'}, {r:['a:I1.0 - - -'], o:'RST C0'},
          {r:['a:M8000 - - -'], o:'SUB C0 12 D1'}, {r:['a:M8000 - - -'], o:'BCD D1 DPL'}, {r:['c:D1=0 - - -'], o:'Q0.2'},
        ],
      ],
      tests:[
        {name:'3回で残り 9', s:taps('I0.5', 3, 0).concat([[1200, '', 'DPL=9 Q0.2=0']])},
        {name:'12回で 0 と完了', s:taps('I0.5', 12, 0).concat([[3800, '', 'DPL=0 Q0.2=1']])},
        {name:'最初は 12', s:[[0, '', ''], [300, '', 'DPL=12 Q0.2=0']]},
      ],
      hints:[
        '常時ON → SUB「12−C0の数→D1」。もう1本、常時ON → BCD「D1→表示」。',
        '完了ランプは比較「D1=0」。',
      ],
      unlock:[],
    },
    {
      id:'8-4', area:8, title:'上限で止める', type:'build',
      story:'台車にのせられるのは 20 まで。合計が 20 以上になったら、もう足さずに赤ランプで知らせる。',
      task:'8-2 と同じく、PB1 で DSW の数を D0 に足し、D0 を表示する。ただし D0 が 20 以上のときは足さない。D0 が 20 以上なら PL3(赤)をつける。PB4 で 0 に戻す。',
      goal:'合計が上限をこえたら、足すのをやめて知らせよう',
      steps:[
        ['数字スイッチを 9 にして3回押す', '9、18、27(3回目までは足せる)'],
        ['もう1回押す', '27 のまま。{PL3|上限ランプ}がつく'],
      ],
      tip:'足す行に「D0<20」の比較を直列に入れると、20 以上では足さなくなる。',
      io:[
        {a:'I0.5', name:'PB1', desc:'足すボタン'},
        PB4, ALWAYS,
        {a:'Q0.4', name:'PL3', desc:'上限ランプ'},
      ],
      palette:['NO', 'NC', 'P', 'COIL'], cols:4, maxRows:2, maxRungs:5,
      xcards:{cmp:['D0<20', 'D0>=20', 'D0>20'], mov:['0 D0'], ops:['ADD D0 DSW D0', 'BCD D0 DPL']},
      machine:[TR],
      answer:[
        {r:['p:I0.5 c:D0<20 - -'], o:'ADD D0 DSW D0'},
        {r:['a:I1.0 - - -'], o:'MOV 0 D0'},
        {r:['a:M8000 - - -'], o:'BCD D0 DPL'},
        {r:['c:D0>=20 - - -'], o:'Q0.4'},
      ],
      wrong:[
        [ {r:['p:I0.5 - - -'], o:'ADD D0 DSW D0'}, {r:['a:I1.0 - - -'], o:'MOV 0 D0'}, {r:['a:M8000 - - -'], o:'BCD D0 DPL'}, {r:['c:D0>=20 - - -'], o:'Q0.4'} ],
        [ {r:['p:I0.5 c:D0<20 - -'], o:'ADD D0 DSW D0'}, {r:['a:I1.0 - - -'], o:'MOV 0 D0'}, {r:['a:M8000 - - -'], o:'BCD D0 DPL'}, {r:['c:D0>20 - - -'], o:'Q0.4'} ],
      ],
      tests:[
        {name:'上限で止まる', s:[[0, 'DSW=9', '']].concat(taps('I0.5', 4, 200), [[1600, '', 'DPL=27 Q0.4=1']])},
        {name:'ちょうど 20 でランプ', s:[[0, 'DSW=5', '']].concat(taps('I0.5', 5, 200), [[1900, '', 'DPL=20 Q0.4=1']])},
        {name:'19 ではつかない', s:[[0, 'DSW=1', '']].concat(taps('I0.5', 19, 200), [[6200, '', 'DPL=19 Q0.4=0']])},
      ],
      hints:[
        '8-2 の回路が土台。足す行の ↑接点のあとに、比較「D0<20」を直列に入れる。',
        '上限ランプは比較「D0≥20」(20 ちょうどもふくむ)。',
      ],
      unlock:[],
    },
  ];

  STAGES.push(...AREA8_STAGES);
  window.AREA8_ADD = (st)=>STAGES.push(st);

  Object.assign(STAGE_TERMS, {
    '8-1':['BCD'],
    '8-2':['ADD・SUB', '立ち上がり'],
  });
})();
