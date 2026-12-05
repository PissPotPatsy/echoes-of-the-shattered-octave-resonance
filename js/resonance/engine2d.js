// ============================================================
//  engine2d.js — the camera, the light and the weather.
//
//  A painterly 2D frame: pre-painted ground, y-sorted objects, actors
//  drawn as paper puppets, then a light map (warm lamps, cold dusk,
//  shafts through the trees), an emissive bloom pass, and a quiet grade.
//  Everything is Canvas2D; nothing is fetched.
// ============================================================
'use strict';

RES.ENGINE = (function () {
  const W = RES.WORLD, P = RES.PAINT, S = RES.SPRITES;
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = t => t * t * (3 - 2 * t);

  let canvas, ctx, dpr = 1, cssW = 1600, cssH = 900, renderScale = 1;
  let vw = 1600, vh = 900, scale = 1;
  const cam = { x: 1500, y: 1200, tx: 1500, ty: 1200, zoom: 1, tz: 1, shake: 0, shakeT: 0, shakeDur: 0, lead: 0 };
  let time = 0;
  const particles = [], floaters = [], slashes = [], rings = [], notesFx = [];
  let glowC, glowG, bloomC, bloomG;
  let vignette = null, grainPat = null;
  let zone = null;
  let flash = { r: 255, g: 200, b: 140, a: 0, t: 0, dur: 0 };
  let hurt = 0;
  let running = true;
  let quality = { bloom: true, shadows: true, weather: true, grain: true };
  const smokePuffs = [];
  let titleCam = null;

  // ---------------------------------------------------------------- setup
  function init(cv) {
    canvas = cv;
    ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });
    glowC = document.createElement('canvas'); glowG = glowC.getContext('2d');
    bloomC = document.createElement('canvas'); bloomG = bloomC.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
    makeVignette();
    return true;
  }
  function resize() {
    if (!canvas) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    cssW = Math.max(320, rect.width || window.innerWidth);
    cssH = Math.max(240, rect.height || window.innerHeight);
    const rq = renderScale;
    canvas.width = Math.round(cssW * dpr * rq);
    canvas.height = Math.round(cssH * dpr * rq);
    vh = 900; vw = vh * (cssW / cssH);
    scale = cssH / vh;
    glowC.width = Math.round(cssW * .5); glowC.height = Math.round(cssH * .5);
    bloomC.width = Math.round(cssW * .28); bloomC.height = Math.round(cssH * .28);
    makeVignette();
  }
  function setQuality(q) { Object.assign(quality, q || {}); }
  function setRenderScale(v) { renderScale = clamp(v || 1, .6, 1.5); resize(); }
  function makeVignette() {
    vignette = P.mk(cssW, cssH);
    const g = vignette.getContext('2d');
    const grd = g.createRadialGradient(cssW / 2, cssH * .48, cssH * .22, cssW / 2, cssH * .5, Math.max(cssW, cssH) * .78);
    grd.addColorStop(0, 'rgba(0,0,0,0)');
    grd.addColorStop(.62, 'rgba(8,6,4,.10)');
    grd.addColorStop(1, 'rgba(5,4,3,.55)');
    g.fillStyle = grd; g.fillRect(0, 0, cssW, cssH);
  }
  function setZone(z) { zone = z; }
  function shake(amount, dur) { cam.shake = Math.max(cam.shake, amount); cam.shakeDur = Math.max(cam.shakeDur, dur || .3); cam.shakeT = cam.shakeDur; }
  function screenFlash(r, g, b, a, dur) { flash = { r, g, b, a, t: dur || .3, dur: dur || .3 }; }
  function hurtFlash(a) { hurt = Math.max(hurt, a || .5); }
  function cameraTo(x, y, zoom, snap) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    cam.tx = x; cam.ty = y; if (Number.isFinite(zoom) && zoom > 0) cam.tz = zoom;
    if (snap) { cam.x = x; cam.y = y; cam.zoom = cam.tz; }
  }
  function setCinematic(c) { titleCam = c; }

  // ---------------------------------------------------------------- particles
  function addParticle(p) {
    if (particles.length > 1200) particles.shift();
    particles.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, life: 1, max: 1, size: 2, col: '#fff', type: 'dot', grav: 0, drag: .02, rot: 0, vr: 0, glow: false }, p));
  }
  function burst(x, y, n, opts) {
    const o = opts || {};
    for (let i = 0; i < n; i++) {
      const a = o.angle == null ? Math.random() * TAU : o.angle + (Math.random() - .5) * (o.spread || 1.2);
      const sp = (o.speed || 80) * (.4 + Math.random() * .9);
      addParticle({
        x: x + (Math.random() - .5) * (o.spreadX || 6), y: y + (Math.random() - .5) * (o.spreadY || 6),
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.up || 0),
        life: (o.life || .6) * (.6 + Math.random() * .8), max: o.life || .6,
        size: (o.size || 3) * (.5 + Math.random()), col: o.col || '#ffd9a0',
        type: o.type || 'dot', grav: o.grav || 0, drag: o.drag == null ? .04 : o.drag,
        rot: Math.random() * TAU, vr: (Math.random() - .5) * 8, glow: !!o.glow,
      });
    }
  }
  function dust(x, y, n, col) {
    for (let i = 0; i < n; i++) addParticle({
      x: x + (Math.random() - .5) * 14, y: y + (Math.random() - .5) * 5,
      vx: (Math.random() - .5) * 30, vy: -8 - Math.random() * 18,
      life: .6 + Math.random() * .5, max: 1, size: 4 + Math.random() * 7, col: col || 'rgba(190,170,130,.5)', type: 'smoke', grav: -4, drag: .06,
    });
  }
  function spark(x, y, col, n, speed) {
    for (let i = 0; i < (n || 8); i++) addParticle({
      x, y, vx: (Math.random() - .5) * (speed || 180), vy: (Math.random() - .5) * (speed || 180) - 20,
      life: .2 + Math.random() * .3, max: .5, size: 1 + Math.random() * 2.2, col: col || '#ffe6b0', type: 'streak', grav: 240, drag: .02, glow: true,
    });
  }
  function floatText(x, y, text, col, kind) {
    floaters.push({ x, y, text: String(text), col: col || '#ffe9c0', t: 0, life: 1.05, kind: kind || '' });
    if (floaters.length > 50) floaters.shift();
  }
  function slash(x, y, angle, radius, arc, col, life, width) {
    slashes.push({ x, y, angle, radius, arc: arc || 1.7, col: col || '#ffe6c0', t: 0, life: life || .24, width: width || 10 });
  }
  function shockwave(x, y, r0, r1, col, life, width) {
    rings.push({ x, y, r0, r1, col: col || '#ffd9a0', t: 0, life: life || .5, width: width || 4 });
  }
  function noteFx(x, y, col) {
    notesFx.push({ x, y, col: col || '#8ee6d2', t: 0, life: 1.6, ph: Math.random() * TAU, drift: (Math.random() - .5) * 40 });
  }

  // ---------------------------------------------------------------- update
  function update(dt, game) {
    time += dt;
    const c = game && game.zone;
    if (c) zone = c;
    // camera
    let targetX = cam.tx, targetY = cam.ty, targetZ = cam.tz;
    if (titleCam) { targetX = titleCam.x; targetY = titleCam.y; targetZ = titleCam.zoom || 1; }
    const sp = titleCam ? .6 : 7.5;
    cam.x = lerp(cam.x, targetX, clamp(dt * sp, 0, 1));
    cam.y = lerp(cam.y, targetY, clamp(dt * sp, 0, 1));
    cam.zoom = lerp(cam.zoom, targetZ, clamp(dt * 3.2, 0, 1));
    if (cam.shakeT > 0) { cam.shakeT -= dt; cam.shake *= Math.pow(.0025, dt); } else cam.shake = 0;
    clampCamera();
    // particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.vy += p.grav * dt; p.vx *= (1 - p.drag); p.vy *= (1 - p.drag);
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    }
    for (let i = floaters.length - 1; i >= 0; i--) { const f = floaters[i]; f.t += dt; if (f.t > f.life) floaters.splice(i, 1); }
    for (let i = slashes.length - 1; i >= 0; i--) { const s = slashes[i]; s.t += dt; if (s.t > s.life) slashes.splice(i, 1); }
    for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.t += dt; if (r.t > r.life) rings.splice(i, 1); }
    for (let i = notesFx.length - 1; i >= 0; i--) { const n = notesFx[i]; n.t += dt; n.y -= 22 * dt; if (n.t > n.life) notesFx.splice(i, 1); }
    for (let i = smokePuffs.length - 1; i >= 0; i--) { const s = smokePuffs[i]; s.t += dt; s.y -= 12 * dt; s.x += Math.sin(s.t + s.seed) * 6 * dt; s.size += 10 * dt; if (s.t > s.life) smokePuffs.splice(i, 1); }
    flash.t = Math.max(0, flash.t - dt);
    hurt = Math.max(0, hurt - dt * 1.4);
    if (quality.weather && c) weather(dt, c, game);
    if (c && c.smoke) for (const s of c.smoke) {
      if (Math.random() < dt * s.rate) smokePuffs.push({ x: s.x + (Math.random() - .5) * 10, y: s.y, seed: Math.random() * 9, t: 0, life: 4 + Math.random() * 2, size: 5 + Math.random() * 6 });
      if (smokePuffs.length > 90) smokePuffs.shift();
    }
  }

  function clampCamera() {
    if (!zone) return;
    const halfW = vw / (2 * cam.zoom), halfH = vh / (2 * cam.zoom);
    if (zone.w <= halfW * 2) cam.tx = zone.w / 2;
    else cam.tx = clamp(cam.tx, halfW, zone.w - halfW);
    if (zone.h <= halfH * 2) cam.ty = zone.h / 2;
    else cam.ty = clamp(cam.ty, halfH, zone.h - halfH);
    cam.x = clamp(cam.x, halfW, Math.max(halfW, zone.w - halfW));
    cam.y = clamp(cam.y, halfH, Math.max(halfH, zone.h - halfH));
  }

  function weather(dt, z, game) {
    const wet = game && game.world && game.world.rain ? game.world.rain : 0;
    if (wet > .05 && (z.def.light == null || z.def.light > .1)) {
      if (Math.random() < dt * 110 * wet) addParticle({ x: cam.x + (Math.random() - .5) * vw * 1.4, y: cam.y - vh * .6, vx: 50, vy: 480 + Math.random() * 120, life: 2, max: 2, size: 1 + Math.random() * 1.4, col: 'rgba(190,210,220,.45)', type: 'rain', drag: 0 });
    }
    const kind = z.def.weather;
    const r = Math.random;
    const night = game && game.world ? game.world.night : .4;
    if (kind === 'leaves') {
      if (r() < dt * 8) addParticle({ x: cam.x + (r() - .5) * vw * 1.2, y: cam.y - vh * .55, vx: 12 + r() * 30, vy: 16 + r() * 22, life: 8, max: 8, size: 4 + r() * 5, col: r() > .5 ? '#a56a32' : '#8a6a3a', type: 'leaf', rot: r() * 6.3, vr: (r() - .5) * 3, drag: .002 });
    } else if (kind === 'petals') {
      if (r() < dt * 7) addParticle({ x: cam.x + (r() - .5) * vw * 1.2, y: cam.y - vh * .55, vx: 8 + r() * 18, vy: 12 + r() * 16, life: 9, max: 9, size: 3 + r() * 3, col: r() > .5 ? '#c8a6cf' : '#e0c4d6', type: 'petal', rot: r() * 6.3, vr: (r() - .5) * 2, drag: .001 });
    } else if (kind === 'fireflies') {
      if (r() < dt * 1.4) addParticle({ x: cam.x + (r() - .5) * vw, y: cam.y + (r() - .5) * vh * .8, vx: (r() - .5) * 12, vy: (r() - .5) * 10, life: 5 + r() * 4, max: 9, size: 1.6 + r() * 1.6, col: '#d8e89a', type: 'firefly', glow: true, drag: .01 });
    } else if (kind === 'rain') {
      if (r() < dt * 90) addParticle({ x: cam.x + (r() - .5) * vw * 1.4, y: cam.y - vh * .6, vx: 40, vy: 460 + r() * 120, life: 2, max: 2, size: 1 + r() * 1.4, col: 'rgba(190,210,220,.45)', type: 'rain', drag: 0 });
    }
  }

  // ---------------------------------------------------------------- draw helpers
  function worldPath() {
    ctx.setTransform(dpr * renderScale, 0, 0, dpr * renderScale, 0, 0);
    const sx = (Math.random() - .5) * cam.shake * 10, sy = (Math.random() - .5) * cam.shake * 10;
    ctx.translate(cssW / 2 + sx, cssH / 2 + sy);
    ctx.scale(scale * cam.zoom, scale * cam.zoom);
    ctx.translate(-cam.x, -cam.y);
  }
  function screenPath() {
    ctx.setTransform(dpr * renderScale, 0, 0, dpr * renderScale, 0, 0);
  }
  function inView(x, y, pad) {
    const halfW = vw / (2 * cam.zoom) + (pad || 160), halfH = vh / (2 * cam.zoom) + (pad || 160);
    return x > cam.x - halfW && x < cam.x + halfW && y > cam.y - halfH && y < cam.y + halfH;
  }
  function glowCircle(x, y, r, col, a) {
    if (!quality.bloom) return;
    const gx = (x - cam.x) * (glowC.width / (vw / cam.zoom)) + glowC.width / 2;
    const gy = (y - cam.y) * (glowC.width / (vw / cam.zoom)) + glowC.height / 2;
    const gr = r * (glowC.width / (vw / cam.zoom));
    const grd = glowG.createRadialGradient(gx, gy, 0, gx, gy, Math.max(1, gr));
    grd.addColorStop(0, P.rgba(col, a == null ? .6 : a)); grd.addColorStop(1, P.rgba(col, 0));
    glowG.fillStyle = grd; glowG.beginPath(); glowG.arc(gx, gy, Math.max(1, gr), 0, TAU); glowG.fill();
  }

  // ---------------------------------------------------------------- render
  function render(game) {
    if (!zone) return;
    const tod = game && game.world ? game.world.tod : .76;
    curTod = tod;
    const night = sunAmount(tod);
    screenPath();
    ctx.fillStyle = '#0a0907'; ctx.fillRect(0, 0, cssW, cssH);
    glowG.setTransform(1, 0, 0, 1, 0, 0); glowG.clearRect(0, 0, glowC.width, glowC.height);

    worldPath();
    // ground
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(zone.ground, 0, 0, zone.ground.width, zone.ground.height, 0, 0, zone.w, zone.h);
    drawWater(tod);
    drawGroundDecals(game);
    drawTelegraphs(game);

    // gather
    const draws = [];
    for (const o of zone.objects) {
      if (!inView(o.x, o.y, 400)) continue;
      draws.push({ y: o.sortY, o });
    }
    const actors = (game && game.drawActors) ? game.drawActors() : [];
    for (const a of actors) draws.push({ y: a.sortY || a.y, a });
    const pickups = (game && game.pickupDraws) ? game.pickupDraws() : [];
    for (const p of pickups) draws.push({ y: p.y, p });
    draws.sort((a, b) => a.y - b.y);

    // shadows first
    for (const d of draws) {
      if (d.o) drawObjectShadow(d.o);
      else if (d.a) { drawFoeGlow(d.a, game); drawActorShadow(d.a); }
      else if (d.p) drawActorShadow({ x: d.p.x, y: d.p.y, radius: 9 });
    }
    // objects + actors
    for (const d of draws) {
      if (d.o) drawObject(d.o, game);
      else if (d.a) drawActor(d.a, game, night);
      else if (d.p) drawPickup(d.p, game);
    }

    drawBattleMarks(game);
    drawEffects(game);
    drawParticles();
    drawSmoke();
    drawBirds(game);
    drawFloaters();
    drawLightMap(tod, game);
    drawWeatherFront(tod);
    drawGlow();
    if (quality.tiltshift !== false && !(game && game.mode === 'title')) tiltShift(game && game.mode === 'battle');

    // final grade
    screenPath();
    if (vignette) ctx.drawImage(vignette, 0, 0, cssW, cssH);
    // the world cracks like glass as a battle opens
    if (game && game.battle && game.battle.phase === 'intro' && game.battle.t < .7) drawShatter(game.battle.t / .7);
    // in battle the world beyond the line falls back into shadow, so the fight reads first
    if (game && game.mode === 'battle') {
      const r = Math.max(cssW, cssH);
      const g = ctx.createRadialGradient(cssW * .46, cssH * .5, r * .18, cssW * .46, cssH * .5, r * .62);
      g.addColorStop(0, 'rgba(8,6,5,0)'); g.addColorStop(1, 'rgba(8,6,5,.62)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, cssW, cssH);
    }
    drawScreenFx(game, night);
  }

  function sunAmount(tod) {
    // 0 = midnight, .5 = noon, .75 = dusk
    const s = Math.sin((tod - .25) * TAU);
    return clamp(s * .5 + .5, 0, 1);
  }

  function drawWater(tod) {
    if (!zone.water || !zone.water.length) return;
    ctx.save();
    for (const w of zone.water) {
      ctx.save();
      ctx.beginPath();
      if (w.rx) ctx.ellipse(w.x, w.y, w.rx, w.ry, 0, 0, TAU);
      else ctx.rect(w.x, w.y, w.w, w.h);
      ctx.clip();
      const t = time;
      ctx.globalAlpha = .22;
      ctx.strokeStyle = 'rgba(160,230,210,.35)'; ctx.lineWidth = 1.4;
      for (let i = 0; i < 18; i++) {
        const yy = w.y - (w.ry || w.h / 2) + ((i * 37 + (t * 8 + i * 3) % 60) % ((w.ry || w.h / 2) * 2));
        ctx.beginPath();
        for (let x = w.x - (w.rx || w.w / 2); x < w.x + (w.rx || w.w / 2); x += 16) {
          ctx.lineTo(x, yy + Math.sin(x * .03 + t * 1.2 + i) * 3);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = .1;
      ctx.fillStyle = '#d9f4e8';
      for (let i = 0; i < 6; i++) {
        const x = w.x + Math.sin(t * .4 + i * 2) * (w.rx || w.w / 2) * .7;
        const y = w.y + Math.cos(t * .3 + i) * (w.ry || w.h / 2) * .6;
        ctx.beginPath(); ctx.ellipse(x, y, 26, 3, 0, 0, TAU); ctx.fill();
      }
      ctx.restore();
      ctx.globalAlpha = .35; ctx.strokeStyle = 'rgba(200,240,230,.2)'; ctx.lineWidth = 2;
      ctx.beginPath(); if (w.rx) ctx.ellipse(w.x, w.y, w.rx, w.ry, 0, 0, TAU); else ctx.rect(w.x, w.y, w.w, w.h); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function drawGroundDecals(game) {
    if (!game || !game.decals) return;
    for (const d of game.decals) {
      if (d.type === 'blood') continue;
      ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.rot || 0);
      ctx.globalAlpha = d.alpha == null ? .5 : d.alpha;
      ctx.fillStyle = d.col || 'rgba(20,18,14,.4)';
      if (d.type === 'crack') { ctx.strokeStyle = d.col || 'rgba(20,18,14,.4)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(-5, 4); ctx.lineTo(8, -3); ctx.lineTo(22, 2); ctx.stroke(); }
      else ctx.beginPath(), ctx.ellipse(0, 0, d.r || 10, (d.r || 10) * .5, 0, 0, TAU), ctx.fill();
      ctx.restore();
    }
  }

  function drawTelegraphs(game) {
    if (!game || !game.telegraphs) return;
    for (const t of game.telegraphs) {
      const p = clamp(t.t / t.life, 0, 1);
      ctx.save(); ctx.translate(t.x, t.y);
      const col = t.col || (p > .8 ? '#e05a3a' : '#e0a84e');
      ctx.globalAlpha = .18 + .25 * p;
      ctx.strokeStyle = col; ctx.lineWidth = 2 + p * 3;
      ctx.beginPath();
      if (t.type === 'cone') {
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, t.r || 90, (t.angle || 0) - (t.arc || .7) / 2, (t.angle || 0) + (t.arc || .7) / 2);
        ctx.closePath(); ctx.fillStyle = P.rgba(col, .09 + .12 * p); ctx.fill(); ctx.stroke();
      } else if (t.type === 'line') {
        ctx.rect(0, -(t.w || 18) / 2, t.len || 160, t.w || 18); ctx.fillStyle = P.rgba(col, .08 + .1 * p); ctx.fill(); ctx.stroke();
      } else {
        ctx.ellipse(0, 0, (t.r || 100) * (0.3 + p * .7), (t.r || 100) * (0.3 + p * .7) * .5, 0, 0, TAU);
        ctx.fillStyle = P.rgba(col, .05 + .08 * p); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawObjectShadow(o) {
    if (!quality.shadows) return;
    const s = o.shadow;
    if (!s) return;
    const sh = shadowStretch();
    ctx.save(); ctx.globalAlpha = .5 * sh.alpha;
    ctx.fillStyle = 'rgba(8,8,6,.35)';
    const rx = s[0] / 2 * (1 + sh.len * .8);
    ctx.beginPath(); ctx.ellipse(o.x + 6 + sh.dir * (rx - s[0] / 2), o.y - 2, rx, s[1] / 2, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  // Break notes over each foe: a diamond per note, filled while it holds; the glyph of a weak note once it is known.
  const NOTE_GLYPH = { blade: '/', heavy: '\u25A0', glass: '\u25C6', song: '\u266A', name: '\u270E', fire: '\u2739' };
  function drawBattleMarks(game) {
    const marks = game && game.battleMarks ? game.battleMarks() : [];
    for (const m of marks) {
      const w = 11, total = m.notes * w;
      ctx.save();
      for (let i = 0; i < m.notes; i++) {
        const x = m.x - total / 2 + i * w + w / 2, y = m.y;
        const intact = i < m.shield && !m.shattered;
        ctx.beginPath(); ctx.moveTo(x, y - 5); ctx.lineTo(x + 4.5, y); ctx.lineTo(x, y + 5); ctx.lineTo(x - 4.5, y); ctx.closePath();
        ctx.fillStyle = intact ? 'rgba(191,243,230,.92)' : 'rgba(40,36,32,.55)'; ctx.fill();
        ctx.strokeStyle = 'rgba(12,10,8,.8)'; ctx.lineWidth = 1; ctx.stroke();
      }
      // the weak notes, as glyphs, under the row: shown once struck (or from the start for the Ledger)
      ctx.font = '600 10px Alegreya, serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,8,6,.85)';
      const glyphs = m.weak.map(t => m.known.includes(t) ? NOTE_GLYPH[t] : '?').join(' ');
      ctx.strokeText(glyphs, m.x, m.y - 10); ctx.fillStyle = '#f3e3bd'; ctx.fillText(glyphs, m.x, m.y - 10);
      if (m.shattered) { ctx.font = '600 10px Alegreya, serif'; ctx.strokeText('SHATTERED', m.x, m.y - 24); ctx.fillStyle = '#bff3e6'; ctx.fillText('SHATTERED', m.x, m.y - 24); }
      if (m.burning) { ctx.fillStyle = '#ffb060'; ctx.fillText('\u2739', m.x + total / 2 + 9, m.y + 4); }
      ctx.restore();
    }
  }

  function drawShatter(k) {
    const a = 1 - k, cx = cssW * .5, cy = cssH * .46;
    ctx.save();
    ctx.globalAlpha = .85 * a; ctx.strokeStyle = 'rgba(235,250,245,1)'; ctx.lineWidth = 1.4;
    for (let i = 0; i < 16; i++) {
      const ang = i / 16 * TAU + Math.sin(i * 12.9) * .2, r1 = 30 + (i % 4) * 22, r2 = Math.max(cssW, cssH) * (.4 + (i % 3) * .2);
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
      const mx = cx + Math.cos(ang + .08) * (r1 + r2) * .5, my = cy + Math.sin(ang + .08) * (r1 + r2) * .5;
      ctx.lineTo(mx, my); ctx.lineTo(cx + Math.cos(ang - .04) * r2, cy + Math.sin(ang - .04) * r2); ctx.stroke();
    }
    ctx.globalAlpha = .35 * a * a; ctx.fillStyle = '#f2fff9'; ctx.fillRect(0, 0, cssW, cssH);
    ctx.restore();
  }

  function drawFoeGlow(a, game, night) {
    if (a.kind !== 'enemy' || a.dead) return;
    const rim = rimAmount(game); if (rim < .3) return;
    const r = (a.radius || 14) * 2.6;
    const g = ctx.createRadialGradient(a.x, a.y, 0, a.x, a.y, r);
    g.addColorStop(0, 'rgba(255,214,150,' + (.16 * rim).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,214,150,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(a.x, a.y, r, r * .42, 0, 0, TAU); ctx.fill();
  }
  function drawActorShadow(a) {
    if (!quality.shadows) return;
    const rad = a.radius || 14;
    ctx.save(); ctx.globalAlpha = .42;
    const grd = ctx.createRadialGradient(a.x, a.y, 0, a.x, a.y, rad * 1.8);
    grd.addColorStop(0, 'rgba(5,5,4,.55)'); grd.addColorStop(.6, 'rgba(5,5,4,.28)'); grd.addColorStop(1, 'rgba(5,5,4,0)');
    const sh = shadowStretch(), rx = rad * 1.7 * (1 + sh.len * .9);
    ctx.globalAlpha = .42 * sh.alpha;
    ctx.fillStyle = grd; ctx.beginPath(); ctx.ellipse(a.x + 4 + sh.dir * (rx - rad * 1.7), a.y - 1, rx, rad * .7, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function drawObject(o, game) {
    let alpha = o.alpha == null ? 1 : o.alpha;
    // fade a canopy that the traveller is walking behind
    if (o.canopy && game && game.player) {
      const p = game.player;
      if (p.y < o.sortY && Math.abs(p.x - o.x) < o.canopy.rx * .7 && p.y > o.sortY + o.canopy.y - o.canopy.ry) alpha *= .55;
    }
    ctx.globalAlpha = alpha;
    ctx.drawImage(o.canvas, o.sx, o.sy);
    ctx.globalAlpha = 1;
    if (o.light) glowCircle(o.x + o.light[0] - o.canvas.width / 2 + (o.canvas.width / 2 - o.sx), o.y + o.light[1], o.light[2] * .7, o.light[3], .25);
  }

  const DARK_ZONES = { depot: .55, deepgrove: .5 };
  function rimAmount(game) {
    const dark = (zone && DARK_ZONES[zone.key]) || 0;
    const battle = game && game.mode === 'battle' ? .35 : 0;
    const night = game && game.world && typeof game.world.night === 'number' ? game.world.night : 0;
    return clamp(night * 1.1 + dark + battle, 0, 1);
  }

  function drawActor(a, game, night) {
    if (!a) return;
    if (a.hidden) return;
    const st = Object.assign({}, a.state || {}, { x: a.x, y: a.y, fx: a.fx, fy: a.fy, speed: a.speed || 0, phase: a.phase || 0, time: time + (a.seed || 0), scale: a.scale || 1, seed: a.seed || 0 });
    ctx.save();
    if (a.alpha != null && a.alpha < 1) ctx.globalAlpha = Math.max(0, a.alpha);
    // a hit flashes the body white; a fallen ally is greyed
    const filters = [];
    if (a.flash) filters.push('brightness(2.6)');
    if (a.grey) filters.push('grayscale(1) brightness(.8)');
    if (filters.length && 'filter' in ctx) ctx.filter = filters.join(' ');
    // rim light: a warm edge that keeps actors readable at night, in dark zones and in battle
    const rim = rimAmount(game);
    if (rim > .05 && quality.rim !== false) { ctx.shadowColor = 'rgba(255,226,170,' + (.55 * rim).toFixed(3) + ')'; ctx.shadowBlur = 2 + 4 * rim; }
    if (a.kind === 'enemy') S.drawEnemy(ctx, a.type, a, st);
    else S.drawCharacter(ctx, a.look || {}, Object.assign(st, { weapon: a.weapon, weaponOff: a.weaponOff, dead: a.dead }));
    ctx.restore();
    // name for people you can speak to
    if (a.showName) {
      ctx.save(); ctx.font = '11px Alegreya, serif'; ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(240,225,195,.82)'; ctx.fillText(a.showName, a.x, a.y - (a.height || 92) - 18);
      ctx.restore();
    }
    if (a.questMark) {
      const bob = Math.sin(time * 3 + (a.seed || 0)) * 3;
      ctx.save(); ctx.translate(a.x, a.y - (a.height || 92) - 36 + bob);
      ctx.fillStyle = a.questMark === 'side' ? '#c0a6ff' : '#e0a84e';
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(6, 0); ctx.lineTo(0, 8); ctx.lineTo(-6, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.restore();
    }
    if (a.locked) {
      const r = 20 + Math.sin(time * 4) * 2;
      ctx.save(); ctx.strokeStyle = 'rgba(255,236,196,.85)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(a.x, a.y - 42, r, 0, TAU); ctx.stroke();
      for (let i = 0; i < 4; i++) { const ang = i / 4 * TAU + time; ctx.beginPath(); ctx.moveTo(a.x + Math.cos(ang) * (r - 4), a.y - 42 + Math.sin(ang) * (r - 4)); ctx.lineTo(a.x + Math.cos(ang) * (r + 4), a.y - 42 + Math.sin(ang) * (r + 4)); ctx.stroke(); }
      ctx.restore();
    }
    if (a.interactGlow) {
      ctx.save(); ctx.strokeStyle = 'rgba(224,168,78,' + (.35 + Math.sin(time * 4) * .15) + ')'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(a.x, a.y, 22, 7, 0, 0, TAU); ctx.stroke(); ctx.restore();
    }
  }

  function drawPickup(p, game) {
    const bob = Math.sin(time * 2.4 + (p.seed || 0)) * 3;
    const icon = p.icon;
    if (!icon) return;
    ctx.save(); ctx.globalAlpha = .9;
    ctx.drawImage(icon, p.x - icon.width / 2, p.y - 32 + bob - icon.height / 2);
    ctx.restore();
    glowCircle(p.x, p.y - 20 + bob, 26, '#ffd98a', .35);
  }

  function drawEffects(game) {
    // slashes
    for (const s of slashes) {
      const p = s.t / s.life;
      const a = s.angle, half = s.arc / 2;
      const r = s.radius * (0.85 + p * .2);
      ctx.save(); ctx.translate(s.x, s.y);
      ctx.globalAlpha = (1 - p) * .9;
      ctx.strokeStyle = s.col; ctx.lineWidth = (s.width || 8) * (1 - p * .7);
      ctx.shadowColor = s.col; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(0, 0, r, a - half, a + half); ctx.stroke();
      ctx.globalAlpha = (1 - p) * .4; ctx.lineWidth = (s.width || 8) * .35;
      ctx.beginPath(); ctx.arc(0, 0, r - 6, a - half * .8, a + half * .8); ctx.stroke();
      ctx.restore();
    }
    for (const r of rings) {
      const p = r.t / r.life, rad = lerp(r.r0, r.r1, P.ease ? P.ease(p) : p);
      ctx.save(); ctx.globalAlpha = (1 - p) * .8;
      ctx.strokeStyle = r.col; ctx.lineWidth = (r.width || 4) * (1 - p * .6);
      ctx.shadowColor = r.col; ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.ellipse(r.x, r.y, rad, rad * .42, 0, 0, TAU); ctx.stroke();
      ctx.restore();
    }
    for (const n of notesFx) {
      const p = n.t / n.life;
      ctx.save(); ctx.globalAlpha = (1 - p) * .8;
      ctx.fillStyle = n.col; ctx.font = (12 + Math.sin(p * 6.3) * 3) + 'px Alegreya, serif'; ctx.textAlign = 'center';
      ctx.fillText('♪', n.x + Math.sin(n.t * 3 + n.ph) * 10 + n.drift * p, n.y - p * 24);
      ctx.restore();
    }
    if (game && game.projectiles) for (const p of game.projectiles) {
      ctx.save(); ctx.translate(p.x, p.y);
      if (p.kind === 'bolt') {
        ctx.rotate(p.angle || 0);
        ctx.fillStyle = p.col || '#8ee6d2'; ctx.shadowColor = p.col || '#8ee6d2'; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.ellipse(0, 0, 10, 3, 0, 0, TAU); ctx.fill();
        ctx.globalAlpha = .3; ctx.beginPath(); ctx.ellipse(-14, 0, 12, 5, 0, 0, TAU); ctx.fill();
      } else {
        ctx.fillStyle = p.col || '#ffd9a0'; ctx.shadowColor = p.col || '#ffd9a0'; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.arc(0, 0, 4, 0, TAU); ctx.fill();
      }
      ctx.restore();
      glowCircle(p.x, p.y, 20, p.col || '#8ee6d2', .3);
    }
  }

  function drawParticles() {
    for (const p of particles) {
      const a = clamp(p.life / p.max, 0, 1);
      ctx.save(); ctx.globalAlpha = a;
      if (p.type === 'streak') {
        ctx.strokeStyle = p.col; ctx.lineWidth = p.size; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * .03, p.y - p.vy * .03); ctx.stroke();
      } else if (p.type === 'leaf' || p.type === 'petal') {
        ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = p.col;
        ctx.beginPath(); ctx.ellipse(0, 0, p.size, p.size * .45, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(40,30,20,.2)'; ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(-p.size, 0); ctx.lineTo(p.size, 0); ctx.stroke();
      } else if (p.type === 'rain') {
        ctx.strokeStyle = p.col; ctx.lineWidth = p.size;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 4, p.y + 18); ctx.stroke();
      } else if (p.type === 'firefly') {
        const pulse = .5 + Math.sin(time * 4 + p.rot) * .5;
        ctx.fillStyle = p.col; ctx.shadowColor = p.col; ctx.shadowBlur = 10 * pulse;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (.6 + pulse * .6), 0, TAU); ctx.fill();
        glowCircle(p.x, p.y, 16, '#d8e89a', .2 * pulse);
      } else if (p.type === 'smoke') {
        ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1.4 - a * .5), 0, TAU); ctx.fill();
      } else {
        ctx.fillStyle = p.col;
        if (p.glow) { ctx.shadowColor = p.col; ctx.shadowBlur = 8; }
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.6 + a * .6), 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawSmoke() {
    for (const s of smokePuffs) {
      const a = (1 - s.t / s.life) * .16;
      ctx.save(); ctx.globalAlpha = a;
      const grd = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.size);
      grd.addColorStop(0, 'rgba(180,175,165,.6)'); grd.addColorStop(1, 'rgba(120,120,115,0)');
      ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(s.x, s.y, s.size, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }

  function drawBirds(game) {
    if (!zone || !zone.birds) return;
    for (const b of zone.birds) {
      const t = time * (b.sp / 40) + b.ph;
      const x = b.x + Math.cos(t) * 90, y = b.y + Math.sin(t * 1.3) * 40;
      if (!inView(x, y, 100)) continue;
      const flap = Math.sin(time * 9 + b.ph) * 4;
      ctx.save(); ctx.translate(x, y); ctx.strokeStyle = 'rgba(24,20,16,.65)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-6, flap); ctx.quadraticCurveTo(-2, -2, 0, 0); ctx.quadraticCurveTo(2, -2, 6, flap); ctx.stroke();
      ctx.restore();
    }
  }

  function drawFloaters() {
    for (const f of floaters) {
      const p = f.t / f.life;
      ctx.save();
      ctx.globalAlpha = 1 - Math.pow(p, 2);
      ctx.font = (f.kind === 'crit' ? 25 : f.kind === 'small' ? 15 : 19) + 'px Cinzel, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = f.col;
      ctx.strokeStyle = 'rgba(0,0,0,.65)'; ctx.lineWidth = 3;
      const y = f.y - 30 - p * 26;
      ctx.strokeText(f.text, f.x, y); ctx.fillText(f.text, f.x, y);
      ctx.restore();
    }
  }

  function drawLightMap(tod, game) {
    const sun = sunAmount(tod);
    const night = 1 - sun;
    const baseDark = zone.def.light == null ? .3 : zone.def.light;
    // ambient colour
    let ar, ag, ab;
    if (baseDark < .1) { ar = 70; ag = 78; ab = 90; }               // underground
    else { const c = dayColour(tod); ar = c[0]; ag = c[1]; ab = c[2]; }
    // rain greys the light down
    const wet = game && game.world && game.world.rain ? game.world.rain : 0;
    if (wet) { const grey = (ar + ag + ab) / 3; ar = lerp(ar, grey, .45 * wet) * (1 - .12 * wet); ag = lerp(ag, grey, .45 * wet) * (1 - .1 * wet); ab = lerp(ab, grey, .35 * wet) * (1 - .06 * wet); }
    const dim = 1 - baseDark * .18;
    const lw = Math.round(cssW * .5), lh = Math.round(cssH * .5);
    let lm = lightMapC;
    if (!lm || lm.width !== lw || lm.height !== lh) { lm = lightMapC = document.createElement('canvas'); lm.width = lw; lm.height = lh; lightMapG = lm.getContext('2d'); }
    const lg = lightMapG;
    lg.setTransform(1, 0, 0, 1, 0, 0);
    lg.fillStyle = 'rgb(' + (ar * dim | 0) + ',' + (ag * dim | 0) + ',' + (ab * dim | 0) + ')';
    lg.fillRect(0, 0, lw, lh);
    // world -> lightmap
    const sx = lw / (vw / cam.zoom), sy = lh / (vh / cam.zoom);
    lg.setTransform(sx, 0, 0, sy, lw / 2 - cam.x * sx, lh / 2 - cam.y * sy);
    lg.globalCompositeOperation = 'lighter';
    const lampStrength = .35 + night * .65;
    for (const l of zone.lights) {
      if (!inView(l.x, l.y, 500)) continue;
      const flick = 1 + Math.sin(time * 7 + l.seed) * l.flicker;
      const grd = lg.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
      const col = l.col;
      grd.addColorStop(0, P.rgba(col, .75 * lampStrength * flick * l.i));
      grd.addColorStop(.4, P.rgba(col, .3 * lampStrength * flick * l.i));
      grd.addColorStop(1, P.rgba(col, 0));
      lg.fillStyle = grd; lg.beginPath(); lg.arc(l.x, l.y, l.r, 0, TAU); lg.fill();
    }
    // the Lantern-Keeper's carried light
    if (game && game.player && game.player.lamp && night > .25 && game.mode !== 'title') {
      const p = game.player, r = 260;
      const grd = lg.createRadialGradient(p.x, p.y - 40, 0, p.x, p.y - 40, r);
      grd.addColorStop(0, 'rgba(255,214,150,' + (.7 * night).toFixed(3) + ')'); grd.addColorStop(1, 'rgba(255,214,150,0)');
      lg.fillStyle = grd; lg.beginPath(); lg.arc(p.x, p.y - 40, r, 0, TAU); lg.fill();
    }
    // spell lights
    if (game && game.activeLights) for (const l of game.activeLights) {
      const grd = lg.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
      grd.addColorStop(0, P.rgba(l.col, .8)); grd.addColorStop(1, P.rgba(l.col, 0));
      lg.fillStyle = grd; lg.beginPath(); lg.arc(l.x, l.y, l.r, 0, TAU); lg.fill();
    }
    // sun shafts through the town and trees, only in daylight/dusk
    if (baseDark > .2 && sun > .25) {
      lg.globalAlpha = .1 * sun;
      const shafts = 5;
      for (let i = 0; i < shafts; i++) {
        const x = ((i / shafts) * (vw + 600) + Math.sin(time * .05 + i) * 40) + (cam.x - vw / 2);
        lg.save(); lg.translate(x, cam.y - vh); lg.rotate(.5);
        const grd = lg.createLinearGradient(0, 0, 0, vh * 2.4);
        grd.addColorStop(0, 'rgba(255,226,170,.55)'); grd.addColorStop(1, 'rgba(255,226,170,0)');
        lg.fillStyle = grd; lg.fillRect(0, 0, 120 + i * 18, vh * 2.4);
        lg.restore();
      }
      lg.globalAlpha = 1;
    }
    lg.globalCompositeOperation = 'source-over';
    lg.setTransform(1, 0, 0, 1, 0, 0);

    screenPath();
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(lm, 0, 0, cssW, cssH);
    ctx.restore();
    // warm halos
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = .35 + night * .3;
    for (const l of zone.lights) {
      if (!inView(l.x, l.y, 300)) continue;
      const sxp = (l.x - cam.x) * scale * cam.zoom + cssW / 2, syp = (l.y - cam.y) * scale * cam.zoom + cssH / 2;
      const rad = l.r * scale * cam.zoom * .5;
      const grd = ctx.createRadialGradient(sxp, syp, 0, sxp, syp, rad);
      grd.addColorStop(0, P.rgba(l.col, .35 * l.i)); grd.addColorStop(1, P.rgba(l.col, 0));
      ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(sxp, syp, rad, 0, TAU); ctx.fill();
    }
    ctx.restore();
    hurt = Math.max(0, hurt);
    if (hurt > 0) {
      ctx.save(); ctx.globalAlpha = hurt * .5;
      const grd = ctx.createRadialGradient(cssW / 2, cssH / 2, cssH * .28, cssW / 2, cssH / 2, cssH * .72);
      grd.addColorStop(0, 'rgba(120,10,4,0)'); grd.addColorStop(1, 'rgba(150,16,8,.7)');
      ctx.fillStyle = grd; ctx.fillRect(0, 0, cssW, cssH); ctx.restore();
    }
  }
  let lightMapC, lightMapG;

  // HD-2D's diorama look: the top and bottom of the frame drift out of focus.
  let tsC = null, tsG = null;
  function tiltShift(battle) {
    if (!('filter' in ctx)) return;
    const w = canvas.width, h = canvas.height, band = Math.round(h * (battle ? .3 : .22));
    if (!tsC || tsC.width !== w || tsC.height !== band) { tsC = document.createElement('canvas'); tsC.width = w; tsC.height = band; tsG = tsC.getContext('2d'); }
    const blur = Math.max(1.5, (battle ? 4.4 : 2.6) * (w / Math.max(1, cssW)));   // in battle the world beyond the fight goes soft
    for (const top of [true, false]) {
      const sy = top ? 0 : h - band;
      tsG.globalCompositeOperation = 'source-over';
      tsG.clearRect(0, 0, w, band);
      tsG.filter = 'blur(' + blur.toFixed(1) + 'px)';
      tsG.drawImage(canvas, 0, sy, w, band, 0, 0, w, band);
      tsG.filter = 'none';
      tsG.globalCompositeOperation = 'destination-in';
      const g = tsG.createLinearGradient(0, 0, 0, band);
      if (top) { g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); }
      else { g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); }
      tsG.fillStyle = g; tsG.fillRect(0, 0, w, band);
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(tsC, 0, sy); ctx.restore();
    }
    tsG.globalCompositeOperation = 'source-over';
  }

  // The light through the day: cool dawn, neutral noon, a long amber dusk, a violet hour, deep night.
  const DAY_KEYS = [
    [0, 58, 70, 112], [.2, 92, 104, 150], [.26, 168, 172, 210], [.34, 238, 232, 222], [.5, 255, 251, 242],
    [.66, 255, 236, 204], [.74, 255, 204, 156], [.79, 232, 164, 132], [.84, 136, 112, 162], [.9, 72, 84, 128], [1, 58, 70, 112],
  ];
  function dayColour(tod) {
    const t = ((tod % 1) + 1) % 1;
    let i = 0; while (i < DAY_KEYS.length - 2 && DAY_KEYS[i + 1][0] < t) i++;
    const a = DAY_KEYS[i], b = DAY_KEYS[i + 1], k = smooth(clamp((t - a[0]) / Math.max(1e-6, b[0] - a[0]), 0, 1));
    return [lerp(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k)];
  }
  // shadows stretch away from a low sun: long at dawn and dusk, short at noon, faint at night
  function shadowStretch() {
    const t = curTod;
    if (t < .23 || t > .83) return { len: 0, alpha: .55, dir: 1 };
    const sun = Math.sin((t - .23) / .6 * Math.PI);            // 0 at the horizons, 1 at noon
    return { len: (1 - sun) * 2.2, alpha: 1, dir: t < .5 ? -1 : 1 };
  }
  let curTod = .5;

  function drawWeatherFront(tod) {
    const sun = sunAmount(tod);
    const night = 1 - sun;
    if (zone.def.weather === 'fireflies' || night > .65) {
      // low mist
      ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = .06;
      const grd = ctx.createLinearGradient(0, cam.y + vh * .1, 0, cam.y + vh * .5);
      grd.addColorStop(0, 'rgba(160,190,200,0)'); grd.addColorStop(1, 'rgba(160,190,200,.8)');
      ctx.fillStyle = grd;
      ctx.fillRect(cam.x - vw, cam.y, vw * 2, vh);
      ctx.restore();
    }
  }

  function drawGlow() {
    if (!quality.bloom) return;
    screenPath();
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = .85;
    ctx.filter = 'blur(10px)';
    ctx.drawImage(glowC, 0, 0, cssW, cssH);
    ctx.filter = 'none';
    ctx.globalAlpha = .25;
    ctx.drawImage(glowC, 0, 0, cssW, cssH);
    ctx.restore();
  }

  function drawScreenFx(game, night) {
    // subtle grade: warm highlights, cool shadows
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    ctx.globalAlpha = .16;
    const grd = ctx.createLinearGradient(0, 0, 0, cssH);
    grd.addColorStop(0, 'rgba(255,190,110,.5)'); grd.addColorStop(.55, 'rgba(0,0,0,0)'); grd.addColorStop(1, 'rgba(30,50,80,.55)');
    ctx.fillStyle = grd; ctx.fillRect(0, 0, cssW, cssH);
    ctx.restore();
    if (flash.t > 0) {
      ctx.save(); ctx.globalAlpha = (flash.t / flash.dur) * flash.a;
      ctx.fillStyle = 'rgb(' + flash.r + ',' + flash.g + ',' + flash.b + ')'; ctx.fillRect(0, 0, cssW, cssH); ctx.restore();
    }
    // low-health edge pulse
    if (game && game.player && game.mode === 'play' && game.player.hp / game.player.maxHp < .25) {
      const pulse = .18 + Math.sin(time * 5) * .08;
      ctx.save(); ctx.globalAlpha = pulse;
      const rg = ctx.createRadialGradient(cssW / 2, cssH / 2, cssH * .3, cssW / 2, cssH / 2, cssH * .75);
      rg.addColorStop(0, 'rgba(120,0,0,0)'); rg.addColorStop(1, 'rgba(160,10,6,.9)');
      ctx.fillStyle = rg; ctx.fillRect(0, 0, cssW, cssH); ctx.restore();
    }
  }

  // ---------------------------------------------------------------- audio
  const Audio_ = (function () {
    let ac = null, master, music, sfx, windG, padG, started = false;
    let zoneKey = 'oakhaven', muted = false, musicOn = true;
    let noiseBuf = null, nextBeat = 0, beatI = 0, windSrc = null;
    const ROOT = { oakhaven: 174.61, reach: 196, depot: 146.83, grove: 220, deepgrove: 130.81 };
    const SCALE = [0, 3, 5, 7, 10, 12, 15];
    function init() {
      if (started) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        ac = new AC(); master = ac.createGain(); master.gain.value = .8; master.connect(ac.destination);
        music = ac.createGain(); music.gain.value = .32; music.connect(master);
        sfx = ac.createGain(); sfx.gain.value = .42; sfx.connect(master);
        noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
        const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        // wind bed
        windSrc = ac.createBufferSource(); windSrc.buffer = noiseBuf; windSrc.loop = true;
        const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; lp.Q.value = .6;
        windG = ac.createGain(); windG.gain.value = .05;
        windSrc.connect(lp); lp.connect(windG); windG.connect(master); windSrc.start();
        // pad
        padG = ac.createGain(); padG.gain.value = .0; padG.connect(music);
        const o1 = ac.createOscillator(), o2 = ac.createOscillator(), o3 = ac.createOscillator();
        o1.type = 'sine'; o2.type = 'sine'; o3.type = 'triangle';
        o1.frequency.value = ROOT[zoneKey]; o2.frequency.value = ROOT[zoneKey] * 1.5; o3.frequency.value = ROOT[zoneKey] * 2;
        const og = ac.createGain(); og.gain.value = .12;
        o1.connect(og); o2.connect(og); o3.connect(og); og.connect(padG);
        o1.start(); o2.start(); o3.start();
        padG.gain.linearRampToValueAtTime(.08, ac.currentTime + 3);
        started = true;
        nextBeat = ac.currentTime + 1;
        setInterval(schedule, 260);
      } catch (e) { started = false; }
    }
    function resume() { if (ac && ac.state === 'suspended') ac.resume(); }
    function note(freq, dur, vol, type, dest) {
      if (!started || muted) return;
      const t = ac.currentTime;
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .02);
      g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g); g.connect(dest || music); o.start(t); o.stop(t + dur + .05);
    }
    function schedule() {
      if (!started || muted || !musicOn || !ac) return;
      const now = ac.currentTime;
      if (now < nextBeat) return;
      const root = ROOT[zoneKey] || 174.61;
      const deg = SCALE[(beatI * 3) % SCALE.length];
      if (beatI % 8 === 0) {
        // slow chord
        [1, 1.5, 2.25].forEach((m, i) => note(root * m, 7.5, .05, i ? 'sine' : 'triangle', music));
      }
      if (Math.random() < .62) {
        const f = root * Math.pow(2, (deg + (Math.random() < .3 ? 12 : 0)) / 12) * 2;
        note(f, 2.2 + Math.random() * 2, .025 + Math.random() * .02, 'sine', music);
        if (Math.random() < .4) setTimeout(() => note(f * 1.5, 1.4, .018, 'sine', music), 380);
      }
      beatI++;
      nextBeat = now + 2.4 + Math.random() * 1.6;
    }
    function setZone(k) {
      zoneKey = k;
      if (started && windG) {
        const target = k === 'depot' ? .012 : k === 'deepgrove' ? .035 : .05;
        windG.gain.linearRampToValueAtTime(target, ac.currentTime + 2);
      }
    }
    function noiseBurst(dur, freq, q, vol, type) {
      if (!started || muted) return;
      const t = ac.currentTime;
      const src = ac.createBufferSource(); src.buffer = noiseBuf;
      const f = ac.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1;
      const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      src.connect(f); f.connect(g); g.connect(sfx); src.start(t); src.stop(t + dur + .05);
    }
    function thump(freq, dur, vol) {
      if (!started || muted) return;
      const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * .4), t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g); g.connect(sfx); o.start(t); o.stop(t + dur + .03);
    }
    const api = {
      init, resume, setZone,
      setMuted(v) { muted = !!v; if (master) master.gain.value = muted ? 0 : .8; },
      setMusic(v) { musicOn = !!v; if (music && ac) music.gain.value = musicOn ? .32 : 0; },
      setVolumes(musicV, sfxV) { if (music) music.gain.value = clamp(+musicV, 0, 1); if (sfx) sfx.gain.value = clamp(+sfxV, 0, 1); },
      ui() { note(660, .08, .05, 'sine', sfx); },
      step(surface) {
        if (surface === 'stone') { noiseBurst(.06, 2600, 2, .06); thump(180, .06, .03); }
        else if (surface === 'water') noiseBurst(.16, 900, .7, .08);
        else noiseBurst(.08, 700, 1.4, .04);
      },
      swing() { noiseBurst(.16, 1500, .8, .09, 'bandpass'); },
      hit(heavy) { thump(heavy ? 70 : 95, heavy ? .22 : .13, heavy ? .22 : .13); noiseBurst(.1, 2400, 1, .08); },
      parry() { note(1320, .4, .12, 'triangle', sfx); note(1980, .3, .06, 'sine', sfx); },
      cast() { [174, 261, 348].forEach((f, i) => setTimeout(() => note(f, 1.6, .07, 'sine', sfx), i * 70)); },
      heal() { [523, 659, 784].forEach((f, i) => setTimeout(() => note(f, .8, .05, 'sine', sfx), i * 90)); },
      pickup() { note(880, .18, .05, 'sine', sfx); setTimeout(() => note(1320, .25, .04, 'sine', sfx), 80); },
      hurt() { thump(120, .2, .1); noiseBurst(.18, 600, .7, .06); },
      death() { thump(60, 1.2, .18); note(110, 2, .05, 'sine', sfx); },
      boss() { thump(45, 1.8, .22); noiseBurst(.8, 300, .5, .06, 'lowpass'); },
      tell() { note(300, .12, .03, 'triangle', sfx); },
      song(id) { const base = id === 'fifth' ? 116 : 174; [1, 1.2, 1.5, 1.8].forEach((m, i) => setTimeout(() => note(base * m, 1.8, .05, 'sine', sfx), i * 100)); },
      click() { note(420, .05, .03, 'sine', sfx); },
      rain(v) { if (windG && started) windG.gain.linearRampToValueAtTime(v ? .09 : (zoneKey === 'depot' ? .012 : .05), ac.currentTime + 1.5); },
      banner() { note(392, .5, .05, 'sine', sfx); setTimeout(() => note(523, .8, .05, 'sine', sfx), 160); },
    };
    return api;
  })();

  // expose debug for tools
  function debugInfo() {
    return { cam: { x: cam.x | 0, y: cam.y | 0, zoom: +cam.zoom.toFixed(2) }, particles: particles.length, zone: zone && zone.key };
  }

  return {
    init, resize, update, render, setZone, shake, screenFlash, hurtFlash, cameraTo, setCinematic,
    addParticle, burst, dust, spark, floatText, slash, shockwave, noteFx,
    setQuality, setRenderScale, get ctx() { return ctx; }, get cam() { return cam; },
    get time() { return time; }, set time(v) { time = v; }, particles, floaters, zone, sunAmount,
    audio: Audio_, debugInfo, quality,
    get view() { return { w: vw, h: vh, scale, cssW, cssH, zoom: cam.zoom }; },
  };
})();
