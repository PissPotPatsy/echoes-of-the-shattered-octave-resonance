// ============================================================
//  scenes.js — narrated scenes, read aloud.
//
//  A scene is a run of beats in the book's own words over a painted backdrop.
//  Each beat can carry recorded lines (voices/lines.json, the main game's
//  recordings), and anything without a recording is read aloud. Three voices,
//  best first:
//    1. your own voice pack: voices/custom/index.json lists the keys you have
//       recorded (a scene beat is "<scene>.<beat>", a line is its line id), each
//       an MP3 at voices/custom/<key>.mp3. A cloned voice goes here.
//    2. the recorded cast lines that ship with the game.
//    3. the browser's own speech, if Read aloud is on in Options.
//  The full list of keys and words to record is tools/narration-script.md.
// ============================================================
'use strict';

RES.SCENES = (function () {
  const C = RES.CONTENT;
  const KEY = 'octave.resonance.narration.v1';
  const settings = Object.assign({ readAloud: true, auto: false, rate: .95, voice: '', volume: 1 }, (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } })());
  function saveSettings() { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (e) { /* storage blocked */ } }

  let LINES = null, CUSTOM = null, SPEAKERS = null;
  const ready = Promise.all([
    fetch('voices/lines.json').then(r => r.ok ? r.json() : { lines: {} }).then(d => { LINES = d.lines || {}; }).catch(() => { LINES = {}; }),
    fetch('voices/speakers.json').then(r => r.ok ? r.json() : {}).then(d => { SPEAKERS = d; }).catch(() => { SPEAKERS = {}; }),
    fetch('voices/custom/index.json').then(r => r.ok ? r.json() : []).then(d => { CUSTOM = new Set(Array.isArray(d) ? d : Object.keys(d || {})); }).catch(() => { CUSTOM = new Set(); }),
  ]);

  const $ = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const plain = (s) => String(s || '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

  let root = null, cur = null;
  function build() {
    if (root) return root;
    root = $(`<div id="scene" class="scene hidden" aria-live="polite">
      <div class="scene-vignette"></div>
      <div class="scene-bars"></div>
      <div class="scene-head"><span class="scene-kicker"></span><h2 class="scene-title"></h2></div>
      <div class="scene-card">
        <div class="scene-speaker"></div>
        <div class="scene-text"></div>
        <div class="scene-choices"></div>
        <div class="scene-foot"><span class="scene-vo" title="Voice"></span><span class="scene-hint">Space or click · next &nbsp;·&nbsp; Esc · skip the scene</span></div>
      </div>
    </div>`);
    document.body.appendChild(root);
    root.addEventListener('click', (e) => {
      const ch = e.target.closest('[data-ch]');
      if (ch) { choose(+ch.dataset.ch); return; }
      if (e.target.closest('.scene-choices')) return;
      next();
    });
    window.addEventListener('keydown', (e) => {
      if (!cur) return;
      const k = (e.key || '').toLowerCase();
      if (k === 'escape') { e.preventDefault(); e.stopImmediatePropagation(); skip(); return; }
      if (/^[1-9]$/.test(k) && cur.choices.length) { e.preventDefault(); e.stopImmediatePropagation(); choose(parseInt(k, 10) - 1); return; }
      if (k === ' ' || k === 'enter') { e.preventDefault(); e.stopImmediatePropagation(); next(); return; }
      e.stopImmediatePropagation();
    }, true);
    return root;
  }

  // ---------------------------------------------------------------- voice
  let audio = null, voTok = 0;
  function hush() {
    voTok++;
    if (audio) { try { audio.pause(); } catch (e) { /* gone */ } audio = null; }
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { /* no speech */ }
    if (root) root.querySelector('.scene-vo').textContent = '';
  }
  function playFile(src, tok) {
    return new Promise((res) => {
      if (tok !== voTok) { res(false); return; }
      const a = new Audio(src); audio = a; a.volume = settings.volume;
      a.onended = () => res(true); a.onerror = () => res(false);
      a.play().catch(() => res(false));
    });
  }
  function pickVoice() {
    if (!window.speechSynthesis) return null;
    const vs = window.speechSynthesis.getVoices() || [];
    if (settings.voice) { const v = vs.find(x => x.name === settings.voice); if (v) return v; }
    return vs.find(v => /en-GB/i.test(v.lang) && /male|daniel|arthur|george/i.test(v.name)) || vs.find(v => /en-GB/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null;
  }
  function speak(text, tok) {
    return new Promise((res) => {
      if (!settings.readAloud || !window.speechSynthesis || tok !== voTok || !text) { res(false); return; }
      try {
        const u = new SpeechSynthesisUtterance(text);
        const v = pickVoice(); if (v) u.voice = v;
        u.rate = settings.rate; u.pitch = .92; u.volume = settings.volume;
        u.onend = () => res(true); u.onerror = () => res(false);
        window.speechSynthesis.speak(u);
      } catch (e) { res(false); }
    });
  }
  // a beat's voice: your own recording of it, else its recorded lines, else the browser reads it
  async function voiceBeat(sceneId, idx, beat) {
    await ready;
    const tok = ++voTok;
    const tag = root.querySelector('.scene-vo');
    const key = sceneId + '.' + idx;
    if (CUSTOM.has(key)) { tag.textContent = '♪ your voice'; await playFile('voices/custom/' + key + '.mp3', tok); return; }
    const ids = (beat.vo || []).filter(id => LINES[id] || CUSTOM.has(id));
    if (ids.length) {
      for (const id of ids) {
        if (tok !== voTok) return;
        const own = CUSTOM.has(id);
        const l = LINES[id];
        const who = l && SPEAKERS[l.s] ? SPEAKERS[l.s].name : '';
        tag.textContent = own ? '♪ your voice' : '♪ ' + (who || (l && l.s === 'narrator' ? 'the narrator' : 'recorded'));
        const ok = await playFile(own ? 'voices/custom/' + id + '.mp3' : 'voices/' + l.f, tok);
        if (!ok && l) await speak(l.t, tok);
        if (tok === voTok) await new Promise(r => setTimeout(r, 250));
      }
      return;
    }
    if (settings.readAloud && window.speechSynthesis) { tag.textContent = '♪ read aloud'; await speak(plain(beat.text), tok); }
  }

  // ---------------------------------------------------------------- playing
  function g() { return RES.GAME && RES.GAME.g ? RES.GAME.g : null; }
  function GS() { return RES.GAME && RES.GAME.G; }
  function visibleBeats(scene) { return scene.beats.filter(b => !b.if || b.if(g())); }

  function play(sceneOrId, opts) {
    const scene = typeof sceneOrId === 'string' ? (C.SCENES || {})[sceneOrId] : sceneOrId;
    if (!scene) return Promise.resolve(false);
    build();
    if (cur) finish(true);
    return new Promise((resolve) => {
      const beats = visibleBeats(scene);
      cur = { scene, beats, i: -1, typed: false, timer: 0, resolve, choices: [], opts: opts || {}, prevMode: (GS() && GS().mode) || 'play' };
      if (GS() && GS().mode !== 'title') GS().mode = 'scene';
      if (scene.stage && RES.GAME.stageScene) RES.GAME.stageScene(scene.stage);
      root.classList.toggle('grey', !!scene.grey);
      root.querySelector('.scene-kicker').textContent = scene.kicker || '';
      root.querySelector('.scene-title').textContent = scene.title || '';
      root.classList.remove('hidden'); document.body.classList.add('in-scene');
      requestAnimationFrame(() => root.classList.add('on'));
      if (RES.ENGINE && RES.ENGINE.audio && RES.ENGINE.audio.ui) try { RES.ENGINE.audio.ui(); } catch (e) { /* silent */ }
      next();
    });
  }

  function show(beat, idx) {
    const sp = root.querySelector('.scene-speaker'), tx = root.querySelector('.scene-text'), chs = root.querySelector('.scene-choices');
    const name = beat.speaker ? ((C.NPCS[beat.speaker] && C.NPCS[beat.speaker].name) || (C.PARTY && C.PARTY[beat.speaker] && C.PARTY[beat.speaker].name) || beat.speaker) : '';
    sp.textContent = beat.who || name;
    sp.style.display = sp.textContent ? '' : 'none';
    if (beat.stage && RES.GAME.stageScene) RES.GAME.stageScene(Object.assign({ keep: true }, beat.stage));
    root.classList.toggle('grey', !!(beat.grey || cur.scene.grey));
    const html = typeof beat.text === 'function' ? beat.text(g()) : beat.text;
    tx.innerHTML = html;
    tx.classList.remove('typed'); void tx.offsetWidth; tx.classList.add('typing');
    cur.typed = false;
    clearTimeout(cur.timer);
    const len = plain(html).length;
    cur.timer = setTimeout(() => { tx.classList.remove('typing'); tx.classList.add('typed'); cur && (cur.typed = true); }, Math.min(2600, 300 + len * 12));
    cur.choices = (beat.choices || []).filter(c => !c.if || c.if(g()));
    chs.innerHTML = cur.choices.map((c, i) => `<button class="scene-ch" data-ch="${i}"><em>${i + 1}</em>${esc(c.t)}</button>`).join('');
    root.querySelector('.scene-hint').style.visibility = cur.choices.length ? 'hidden' : '';
    if (beat.do) try { beat.do(g()); } catch (e) { console.warn('scene beat', e); }
    hush();
    const id = cur.scene.id;
    voiceBeat(id, idx, beat).then(() => {
      if (cur && cur.beats[cur.i] === beat && settings.auto && !cur.choices.length) setTimeout(() => { if (cur && cur.beats[cur.i] === beat) next(); }, 900);
    });
  }

  function next() {
    if (!cur) return;
    const tx = root.querySelector('.scene-text');
    if (cur.i >= 0 && !cur.typed) { clearTimeout(cur.timer); tx.classList.remove('typing'); tx.classList.add('typed'); cur.typed = true; return; }
    if (cur.choices.length) return;
    cur.i++;
    if (cur.i >= cur.beats.length) { finish(false); return; }
    show(cur.beats[cur.i], cur.scene.beats.indexOf(cur.beats[cur.i]));
  }

  function choose(n) {
    if (!cur) return;
    const c = cur.choices[n]; if (!c) return;
    if (c.do) try { c.do(g()); } catch (e) { console.warn('scene choice', e); }
    cur.choices = [];
    if (c.goto) {
      // jump to the beat with this id
      const j = cur.beats.findIndex(b => b.id === c.goto);
      if (j >= 0) { cur.i = j - 1; cur.typed = true; next(); return; }
    }
    if (c.end) { finish(false); return; }
    cur.typed = true; next();
  }

  function skip() {
    if (!cur) return;
    // a skipped scene still does everything it would have done, and stops at a choice
    for (let i = cur.i + 1; i < cur.beats.length; i++) {
      const b = cur.beats[i];
      const chs = (b.choices || []).filter(c => !c.if || c.if(g()));
      if (chs.length) { cur.i = i; cur.typed = true; show(b, cur.scene.beats.indexOf(b)); cur.typed = true; return; }
      if (b.do) try { b.do(g()); } catch (e) { console.warn('scene beat', e); }
    }
    finish(false);
  }

  function finish(cut) {
    if (!cur) return;
    const c = cur; cur = null;
    clearTimeout(c.timer); hush();
    if (RES.GAME.clearStage && !c.scene.keepStage) RES.GAME.clearStage();
    root.classList.remove('on'); document.body.classList.remove('in-scene');
    setTimeout(() => { if (!cur) root.classList.add('hidden'); }, 420);
    const G = GS();
    if (G && G.mode === 'scene') G.mode = c.prevMode === 'scene' || c.prevMode === 'dialogue' ? 'play' : (c.prevMode || 'play');
    if (!cut && c.scene.after) try { c.scene.after(g()); } catch (e) { console.warn('scene after', e); }
    if (!cut && G && G.flags) { G.flags['seen_' + c.scene.id] = 1; if (RES.GAME && RES.GAME.save) RES.GAME.save(); }
    c.resolve(!cut);
  }

  function voices() { try { return (window.speechSynthesis && window.speechSynthesis.getVoices()) || []; } catch (e) { return []; } }

  return {
    play, next, skip, choose, active: () => !!cur, current: () => cur && { id: cur.scene.id, i: cur.i, choices: cur.choices.length },
    settings, saveSettings, voices, ready, lines: () => LINES,
  };
})();
