/* =========================================================================
   疑似物理配線パズルの問題
     端子の並びは三菱 FX 系の一般的な形(入力:S/S と X、出力:COM と Y)。
     ※ 実習機の端子台の並び・シンク/ソースが分かったら、ここを合わせる。
   部品(parts)
     psu   … 24V 電源(+24、0V)
     in    … PLC 入力(S/S、X0…)
     out   … PLC 出力(COM、Y0…)。リレー出力:Y が ON で Y と COM がつながる
     pb    … 押しボタン a接点(押すと 2 本の端子がつながる)
     nc    … 押しボタン b接点(押すと切れる)
     lamp  … ランプ(+24 と 0V の間に入れば点く)
     sensor… 3線式センサ NPN(茶=+24、青=0V、黒=出力。検出で黒と青がつながる)
   plc(x) … 中に入っているラダー(入力の ON/OFF から出力を決める)
   tests  … 操作と、そのとき期待する結果(X の表示灯、ランプ)
   ========================================================================= */
(function(){
  'use strict';

  window.WIRE_PUZZLES = [
    {
      id:'W1', title:'押しボタンを入力へ',
      goal:'押しボタン PB1 を押したら、PLC の入力 X0 の表示灯がつくように配線しよう。',
      tip:'入力は「S/S」と「X」の間に電気が流れると ON になる。S/S を +24V につないだら、ボタンは X0 と 0V の間に入れる(シンク入力)。',
      parts:[
        {id:'PSU', kind:'psu', x:20, y:20},
        {id:'IN', kind:'in', x:20, y:120, pins:['S/S', 'X0', 'X1']},
        {id:'PB1', kind:'pb', x:40, y:260, label:'PB1'},
      ],
      plc:()=>({}),
      tests:[
        {name:'押さないときは OFF', press:{}, expect:{X0:false}},
        {name:'押すと X0 が ON', press:{PB1:true}, expect:{X0:true}},
      ],
    },
    {
      id:'W2', title:'ランプを出力へ',
      goal:'PLC の出力 Y0 が ON になったら、ランプ PL1 がつくように配線しよう。(中のラダーは「X0 → Y0」)',
      tip:'リレー出力は、Y が ON になると「Y」と「COM」がつながるスイッチ。COM を 0V に、ランプを Y0 と +24V の間に入れる。',
      parts:[
        {id:'PSU', kind:'psu', x:20, y:20},
        {id:'IN', kind:'in', x:20, y:120, pins:['S/S', 'X0'], prewired:true},
        {id:'OUT', kind:'out', x:190, y:120, pins:['COM', 'Y0', 'Y1']},
        {id:'PB1', kind:'pb', x:40, y:260, label:'PB1'},
        {id:'PL1', kind:'lamp', x:220, y:260, label:'PL1'},
      ],
      wires:[['PSU.+24', 'IN.S/S'], ['IN.X0', 'PB1.1'], ['PB1.2', 'PSU.0V']],
      plc:x=>({Y0:x.X0}),
      tests:[
        {name:'ふだんは消えている', press:{}, expect:{PL1:false}},
        {name:'PB1 で Y0 → ランプがつく', press:{PB1:true}, expect:{X0:true, PL1:true}},
      ],
    },
    {
      id:'W3', title:'ボタンでランプ(ぜんぶ自分で)',
      goal:'PB1 を押すとランプ PL1 がつくように、入力も出力も配線しよう。(中のラダーは「X0 → Y0」)',
      tip:'W1 と W2 を合わせた形。+24V と 0V を直接つなぐと短絡(ショート)になるので注意。',
      parts:[
        {id:'PSU', kind:'psu', x:20, y:20},
        {id:'IN', kind:'in', x:20, y:120, pins:['S/S', 'X0', 'X1']},
        {id:'OUT', kind:'out', x:190, y:120, pins:['COM', 'Y0', 'Y1']},
        {id:'PB1', kind:'pb', x:40, y:260, label:'PB1'},
        {id:'PL1', kind:'lamp', x:220, y:260, label:'PL1'},
      ],
      plc:x=>({Y0:x.X0}),
      tests:[
        {name:'ふだんは消えている', press:{}, expect:{X0:false, PL1:false}},
        {name:'押すとつく', press:{PB1:true}, expect:{X0:true, PL1:true}},
      ],
    },
    {
      id:'W4', title:'3線式センサをつなぐ',
      goal:'センサ S1 が物を見つけたら、X1 が ON になるように配線しよう。',
      tip:'3線式センサは、茶色=+24V、青色=0V で動き、黒色が出力。NPN 形は、見つけると黒が 0V 側につながるので、黒を X1 へ(S/S は +24V)。',
      parts:[
        {id:'PSU', kind:'psu', x:20, y:20},
        {id:'IN', kind:'in', x:20, y:120, pins:['S/S', 'X0', 'X1']},
        {id:'S1', kind:'sensor', x:140, y:260, label:'S1'},
      ],
      plc:()=>({}),
      tests:[
        {name:'見つけていないときは OFF', press:{}, expect:{X1:false}},
        {name:'見つけると X1 が ON', press:{S1:true}, expect:{X1:true}},
      ],
    },
    {
      id:'W5', title:'非常停止は b接点で',
      goal:'非常停止 PB5(b接点)を X2 へ。ふだんは X2 が ON、押すと OFF になるように配線しよう。',
      tip:'非常停止は「押すと切れる」b接点でつなぐ。線が切れたときも OFF になり、止まる側にはたらくので安全。',
      parts:[
        {id:'PSU', kind:'psu', x:20, y:20},
        {id:'IN', kind:'in', x:20, y:120, pins:['S/S', 'X0', 'X1', 'X2']},
        {id:'PB5', kind:'nc', x:40, y:260, label:'PB5 非常停止'},
      ],
      plc:()=>({}),
      tests:[
        {name:'ふだんは ON', press:{}, expect:{X2:true}},
        {name:'押すと OFF', press:{PB5:true}, expect:{X2:false}},
      ],
    },
  ];
})();
