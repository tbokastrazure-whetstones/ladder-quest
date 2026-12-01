/* =========================================================================
   0章「スイッチと電球」:ラダー図の前に、身近な電気の回路から入る
     1 電池・スイッチ・電球の回路   2 リレー盤でやると   3 ラダー図で書くと
   基礎講座(lesson.js)の先頭に3枚として入る。ボタンで押す・離すを切り替えて試せる。
   ========================================================================= */
(function(){
  'use strict';

  const ON = '#22b573';
  const OFF = '#9aa3b5';

  function wire(d, on){
    return `<path d="${d}" style="stroke:${on ? ON : OFF}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  }

  function bulb(x, y, on){
    let s = `<circle cx="${x}" cy="${y}" r="16" fill="${on ? '#ffd84d' : '#e3e7ef'}" style="stroke:#6b7385" stroke-width="2"/>`;
    if(on){
      s += `<circle cx="${x}" cy="${y}" r="24" fill="rgba(255,210,60,.35)"/>`;
    }
    s += `<path d="M${x - 6} ${y + 4} q3 -10 6 0 q3 -10 6 0" style="stroke:#6b7385" stroke-width="1.5" fill="none"/>`;
    return s;
  }

  // 押しボタンのスイッチ:押すと上の板が下がって線がつながる
  function pushSwitch(x, y, on){
    const dy = on ? 0 : -10;
    let s = `<circle cx="${x - 18}" cy="${y}" r="3" fill="#24305e"/><circle cx="${x + 18}" cy="${y}" r="3" fill="#24305e"/>`;
    s += `<line x1="${x - 20}" y1="${y - 4 + dy}" x2="${x + 20}" y2="${y - 4 + dy}" style="stroke:${on ? ON : '#24305e'}" stroke-width="4" stroke-linecap="round"/>`;
    s += `<line x1="${x}" y1="${y - 4 + dy}" x2="${x}" y2="${y - 16 + dy}" style="stroke:#24305e" stroke-width="3"/>`;
    s += `<rect x="${x - 9}" y="${y - 24 + dy}" width="18" height="8" rx="3" fill="#22b573"/>`;
    return s;
  }

  function battery(x, y){
    return `<line x1="${x}" y1="${y - 14}" x2="${x}" y2="${y + 14}" style="stroke:#24305e" stroke-width="4"/>`
      + `<line x1="${x + 10}" y1="${y - 7}" x2="${x + 10}" y2="${y + 7}" style="stroke:#24305e" stroke-width="4"/>`
      + `<text x="${x - 6}" y="${y - 18}" font-size="11" font-weight="800" fill="#24305e">＋</text>`
      + `<text x="${x + 6}" y="${y + 30}" font-size="10" font-weight="800" fill="#24305e">電池</text>`;
  }

  // 1 電池 → スイッチ → 電球 → 電池 の輪
  function simpleCircuit(on){
    let s = '<svg class="lsvg" viewBox="0 0 300 130">';
    s += wire('M40 50 V20 H130', on);
    s += wire('M170 20 H250 V50', on);
    s += wire('M250 82 V110 H50 V80', on);
    s += battery(40, 65);
    s += pushSwitch(150, 24, on);
    s += `<text x="150" y="52" text-anchor="middle" font-size="11" font-weight="800" fill="#24305e">スイッチ</text>`;
    s += bulb(250, 66, on);
    s += `<text x="250" y="100" text-anchor="middle" font-size="11" font-weight="800" fill="#24305e" dx="-30">電球</text>`;
    s += '</svg>';
    return s;
  }

  // 2 リレー盤:ボタン側の回路でリレーのコイルを動かし、リレーの接点が電球の回路をつなぐ
  function relayCircuit(on){
    let s = '<svg class="lsvg" viewBox="0 0 300 150">';
    // ボタン → コイル
    s += wire('M20 30 H60', on);
    s += pushSwitch(80, 34, on);
    s += wire('M100 30 H130', on);
    s += `<rect x="130" y="16" width="44" height="28" rx="5" fill="${on ? '#dcfaec' : '#f1f3f8'}" style="stroke:#24305e" stroke-width="2"/>`;
    s += `<text x="152" y="35" text-anchor="middle" font-size="11" font-weight="900" fill="#24305e">コイル</text>`;
    s += wire('M174 30 H200', on);
    // リレーの箱
    s += '<rect x="118" y="6" width="68" height="128" rx="8" fill="none" style="stroke:#b88a14" stroke-width="2" stroke-dasharray="5 4"/>';
    s += '<text x="152" y="146" text-anchor="middle" font-size="10.5" font-weight="900" fill="#8a6212">リレー</text>';
    // 磁石の力でつながる接点 → 電球
    s += wire('M20 100 H134', on);
    const dy = on ? 0 : -9;
    s += `<line x1="134" y1="${100 + dy}" x2="170" y2="100" style="stroke:${on ? ON : '#24305e'}" stroke-width="4" stroke-linecap="round"/>`;
    s += `<text x="152" y="122" text-anchor="middle" font-size="10" font-weight="800" fill="#24305e">接点</text>`;
    s += wire('M170 100 H240', on);
    s += bulb(258, 100, on);
    s += `<line x1="152" y1="46" x2="152" y2="${88 + dy}" style="stroke:#b88a14" stroke-width="2" stroke-dasharray="3 3"/>`;
    s += '</svg>';
    return s;
  }

  // 3 同じ決まりを、ラダー図で(左右の縦線の間を、電気が左から右へ流れる)
  function ladderView(on){
    let s = '<svg class="lsvg" viewBox="0 0 300 70">';
    s += `<line x1="10" y1="6" x2="10" y2="64" style="stroke:${ON}" stroke-width="4"/><line x1="290" y1="6" x2="290" y2="64" style="stroke:${ON}" stroke-width="4"/>`;
    s += wire('M10 36 H100', true);
    s += `<line x1="100" y1="22" x2="100" y2="50" style="stroke:${on ? ON : '#24305e'}" stroke-width="3"/><line x1="118" y1="22" x2="118" y2="50" style="stroke:${on ? ON : '#24305e'}" stroke-width="3"/>`;
    s += '<text x="109" y="15" text-anchor="middle" font-size="11" font-weight="800" fill="#24305e">ボタン(a接点)</text>';
    s += wire('M118 36 H205', on);
    s += `<path d="M211 22 Q203 36 211 50" style="stroke:${on ? ON : '#24305e'}" stroke-width="3" fill="none"/><path d="M227 22 Q235 36 227 50" style="stroke:${on ? ON : '#24305e'}" stroke-width="3" fill="none"/>`;
    s += '<text x="219" y="15" text-anchor="middle" font-size="11" font-weight="800" fill="#24305e">電球(コイル)</text>';
    s += wire('M233 36 H290', on);
    s += '</svg>';
    return s;
  }

  function play(s){
    return `<div class="lplay"><button type="button" class="lbtn ${s.b1 ? 'on' : ''}" data-lkey="b1"><i></i><span>ボタン<small>${s.b1 ? '押している' : '離している'}</small></span></button>`
      + `<div class="llamp ${s.b1 ? 'on' : ''}"><i></i><span>電球</span></div></div>`;
  }

  window.INTRO_CARDS = [
    {
      title:'0章 スイッチと電球',
      no:'はじめに 1/3',
      body:(s)=>'<p>電気は、電池の＋から出て、ぐるっと<b>輪(回路)</b>を回って−に戻ると、途中の電球を光らせます。<b>スイッチ</b>は、その輪をつないだり切ったりする部品です。</p>'
        + simpleCircuit(s.b1) + play(s)
        + '<p class="lnote">ボタンをタップして押してみよう。輪がつながると、線が<b class="lg">緑</b>になって電球が光ります。</p>',
    },
    {
      title:'リレー盤でやると',
      no:'はじめに 2/3',
      body:(s)=>'<p>工場の機械は大きな電気で動くので、ボタンの回路と機械の回路を分けます。間をつなぐのが<b>リレー</b>。ボタンでリレーの<b>コイル</b>に電気が流れると、磁石の力でリレーの<b>接点</b>がつながり、機械(電球)が動きます。</p>'
        + relayCircuit(s.b1) + play(s)
        + '<p class="lnote">むかしは、このリレーをたくさん並べて配線し、「押したら回す」などの決まりを作っていました(リレー盤)。</p>',
    },
    {
      title:'ラダー図で書くと',
      no:'はじめに 3/3',
      body:(s)=>'<p>今は、その配線のかわりに <b>PLC</b> の中に決まりを書きます。書き方が<b>ラダー図</b>。左右の縦線が電池の＋と−、間の横の線が「電気の通り道」です。</p>'
        + ladderView(s.b1) + play(s)
        + '<p class="lnote">ボタンは「接点」、電球は「コイル」として書きます。このゲームでは、この通り道の絵を組んで機械を動かします。</p>',
    },
  ];
})();
