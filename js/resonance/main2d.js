// ============================================================
//  main2d.js — bring the painted Reach up, then keep the page turning.
// ============================================================
'use strict';

(function () {
  const E = RES.ENGINE, G = RES.GAME, UI = RES.UI, G_ = G.G;
  let last = 0, started = false, fails = 0;

  function boot() {
    if (started) return; started = true;
    try {
      UI.progress(12, 'Stretching the canvas…');
      E.init(document.getElementById('gl'));
      UI.progress(30, 'Mixing the Reach…');
      UI.init();
      G_.mode = 'title';
      UI.progress(54, 'Painting Oakhaven…');
      G.loadZone('oakhaven', 1500, 1240, { snap: true });
      E.setCinematic({ x: 1500, y: 1010, zoom: 1.10 });
      UI.progress(82, 'Lighting the lamps…');
      UI.bootTitle();
      UI.progress(100, 'Tuning the Reach…');
      setTimeout(() => UI.ready(), 520);
      requestAnimationFrame(loop);
    } catch (err) {
      showFatal(err);
    }
  }

  function loop(now) {
    requestAnimationFrame(loop);
    if (document.hidden) { last = now; return; }
    const dt = Math.min(.05, Math.max(0, (now - (last || now)) / 1000));
    last = now;
    try {
      G.update(dt);
      E.render(G_);
      UI.tick(dt);
      fails = 0;
    } catch (err) {
      fails++;
      if (fails > 3) { showFatal(err); return; }
      try { console.error('Resonance frame:', err); } catch (e) { /* no console */ }
    }
  }

  function showFatal(err) {
    try { console.error(err); } catch (e) { /* no console */ }
    const f = document.getElementById('fatal');
    const t = document.getElementById('fatal-text');
    if (t) t.textContent = 'The page could not start: ' + (err && err.message ? err.message : String(err));
    if (f) f.hidden = false;
    const l = document.getElementById('loading');
    if (l) l.classList.add('hidden');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
