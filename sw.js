// CIRCUIT ISLES — オフライン用サービスワーカー
// 方針: ネット優先(更新をすぐ反映)。つながらないときは前回保存した版を使う。
const CACHE = 'ladder-quest-v70';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png', './js/ext-instr.js', './js/area6.js', './js/demo.js', './js/mem.js', './js/mobile.js', './js/lesson.js', './js/pin.js', './js/mission.js', './js/practice.js', './js/usability.js', './js/bridge.js', './js/story.js', './js/wrap.js', './js/num-instr.js', './js/num-panel.js', './js/area7.js', './js/chara.js', './js/mitsu.js', './js/mode.js', './js/ux.js', './js/stages2.js', './js/stages3.js', './js/num-ops.js', './js/area8.js', './js/area8-boss.js', './js/area9.js', './js/area9-boss.js', './js/area9-exam.js', './js/area10.js', './js/area10-boss.js', './js/jam.js', './js/area11.js', './js/area11-boss.js', './js/area12.js', './js/area12-boss.js', './js/area13.js', './js/area13-boss.js', './js/stages-1kyu.js', './js/islanders.js', './js/chapter.js', './js/chapter-map.js', './js/part2.js', './img/b1_sorting.webp', './js/wiring-puzzles.js', './js/wiring-sim.js', './js/wiring.js', './js/power.js', './js/panel-skin.js', './js/sorter.js', './js/plants14.js', './js/live-rules.js', './js/live-rules2.js', './js/live-rules3.js', './js/live-rules4.js', './js/live-check.js', './js/area14.js', './js/area14-boss.js', './js/timelimit.js', './js/input-fix.js', './js/story-end.js', './js/ending.js', './js/ending-land.js', './js/fail-why.js', './img/land_tall.webp', './js/circuit-intro.js', './js/beginner.js', './js/terms-like.js', './js/update.js', './js/bgm-tracks.js', './js/bgm.js', './js/title-sky.js', './js/area-art.js', './img/sky_wide.webp', './img/sky_tall.webp',
  './img/island1.webp', './img/island2.webp', './img/island3.webp', './img/island4.webp', './img/island5.webp', './img/island6.webp', './img/island7.webp', './img/island7_port.webp', './img/island8.webp', './img/island9.webp', './img/island10.webp', './img/island11.webp', './img/island12.webp', './img/island13.webp',
  './img/island1_hd.webp', './img/cloud_bank.webp', './img/cloud_tower.webp', './img/cloud_s1.webp', './img/cloud_s2.webp', './img/cloud_s3.webp', './img/cloud_s4.webp'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
