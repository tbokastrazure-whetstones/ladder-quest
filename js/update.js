/* =========================================================================
   アップデートのお知らせ
     新しい版を初めて開いたとき、「アップデート中」の帯を数秒出して、
     何が変わったかを1行で知らせる。
   ※ 公開するたびに APP_VER と NOTES を書きかえる(sw.js の CACHE の番号と合わせる)
   ========================================================================= */
(function(){
  'use strict';

  const APP_VER = 'v43';
  const NOTES = 'ラングと内部リレーを、どのステージでも256まで足せるように。指での拡大・縮小を止め、BGM ははじめ OFF にしました';
  const KEY = 'ladderQuest_ver';

  function lastVer(){
    try{
      return localStorage.getItem(KEY);
    }catch(e){
      return APP_VER;
    }
  }

  function saveVer(){
    try{
      localStorage.setItem(KEY, APP_VER);
    }catch(e){}
  }

  function show(){
    const d = document.createElement('div');
    d.className = 'upd';
    d.innerHTML = `<div class="upd-in"><b>アップデート中…</b><span class="upd-bar"><i></i></span>`
      + `<small class="upd-v">${APP_VER}</small></div>`;
    document.body.appendChild(d);
    // 進むバーが満ちたら「完了」と変わった点を出す
    setTimeout(()=>{
      d.querySelector('b').textContent = 'アップデート完了';
      d.classList.add('done');
      const n = document.createElement('div');
      n.className = 'upd-note';
      n.textContent = NOTES;
      d.querySelector('.upd-in').appendChild(n);
      if(window.SFX){
        SFX.play('chime');
      }
    }, 1400);
    setTimeout(()=>{
      d.classList.add('out');
      setTimeout(()=>d.remove(), 400);
    }, 5200);
    d.addEventListener('click', ()=>d.remove());
  }

  const prev = lastVer();
  // はじめて遊ぶ人には出さない(前の版を知っている人だけ)
  if(prev && prev !== APP_VER){
    setTimeout(show, 600);
  }
  saveVer();

  const css = document.createElement('style');
  css.textContent = [
    '.upd{position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:9999;width:min(92vw,420px);background:#1d2a52;color:#fff;border-radius:12px;box-shadow:0 6px 20px rgba(0,0,0,.35);padding:10px 14px;transition:opacity .35s}',
    '.upd.out{opacity:0}',
    '.upd-in{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;font-size:13px}',
    '.upd-bar{flex:1;min-width:120px;height:6px;background:rgba(255,255,255,.2);border-radius:3px;overflow:hidden}',
    '.upd-bar i{display:block;height:100%;width:0;background:#d4ff00;animation:updFill 1.3s ease-out forwards}',
    '.upd.done .upd-bar i{background:#4ade80}',
    '.upd-v{opacity:.7;font-family:Consolas,monospace}',
    '.upd-note{flex-basis:100%;font-size:12px;opacity:.9}',
    '@keyframes updFill{to{width:100%}}',
  ].join('\n');
  document.head.appendChild(css);
})();
