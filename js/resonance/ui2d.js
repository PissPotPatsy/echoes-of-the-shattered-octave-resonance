// ============================================================
//  ui2d.js — the hand keeping the chronicle.
//
//  Title, creation, HUD, branching dialogue, journal, map, pack,
//  skill paths, crafting, codex, options, saves — and the turn-based
//  battle command line: party cards, turn order, target markers,
//  songs, items, guard, flee, boss bar and aftermath.
// ============================================================
'use strict';

RES.UI = (function () {
  const G = RES.GAME.G, C = RES.CONTENT, E = RES.ENGINE, S = RES.SPRITES, P = RES.PAINT, W = RES.WORLD;
  const $ = id => document.getElementById(id);
  const TAU = Math.PI * 2;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pct = (a, b) => clamp(b ? a / b * 100 : 0, 0, 100);

  let el = {}, sel = { calling: 'blade', cloak: null, item: null, recipe: 'r_tonic', tab: 'character', mapZone: null, battleTargetKind: null };
  let opts = loadOptions();
  let toastList = [];
  let areaTimer = 0;
  let hudT = 0, miniT = 0, promptT = 0, battleT = 0;
  let playerPortrait = '';
  let dialogueNode = null;
  let battleUI = null, battleEls = {};
  let coopBattleSig = '';

  // ---------------------------------------------------------------- options
  function loadOptions() {
    const base = { music: .32, sfx: .42, mute: false, musicOn: true, bloom: true, weather: true, grain: true, scale: 1, tiltshift: true, rim: true };
    try { return Object.assign(base, JSON.parse(localStorage.getItem('octave.resonance.opts') || '{}')); } catch (e) { return base; }
  }
  function saveOptions() { try { localStorage.setItem('octave.resonance.opts', JSON.stringify(opts)); } catch (e) { /* no storage */ } }
  function applyOptions() {
    try {
      E.audio.setMuted(opts.mute);
      E.audio.setMusic(opts.musicOn);
      E.audio.setVolumes(opts.music, opts.sfx);
      E.setQuality({ bloom: !!opts.bloom, weather: !!opts.weather, tiltshift: opts.tiltshift !== false, rim: opts.rim !== false });
      E.setRenderScale(opts.scale || 1);
      const grain = $('grain'); if (grain) grain.style.opacity = opts.grain ? '.035' : '0';
    } catch (e) { /* renderer may not be ready */ }
  }

  // ---------------------------------------------------------------- init
  function init() {
    el = {
      stage: $('stage'), canvas: $('gl'), loading: $('loading'), loadText: $('load-text'), loadFill: $('load-fill'),
      title: $('title'), creation: $('creation'), hud: $('hud'), dialogue: $('dialogue'), menu: $('menu'),
      coop: $('coop'), death: $('death'), ending: $('ending'), touch: $('touch'), prompt: $('prompt'),
      promptText: $('prompt-text'), promptKey: $('prompt-key'), questTitle: $('q-title'), qKind: $('q-kind'),
      qObjectives: $('q-objectives'), qToggle: $('q-toggle'), mini: $('minimap'), compStrip: $('comp-strip'),
      compName: $('comp-name'), compState: $('comp-state'), compFace: $('comp-face'), compHp: $('comp-hp'),
      compVoice: $('comp-voice'), songWheel: $('song-wheel'), wheelVoice: $('wheel-voice'), bossbar: $('bossbar'),
      bossName: $('boss-name'), bossFill: $('boss-fill'), bossDelay: $('boss-delay'), bossPips: $('boss-pips'),
      coopBattle: $('coop-battle'), coopBattleTitle: $('coop-battle-title'), coopBattleSub: $('coop-battle-sub'),
      lock: $('lock-on'), lockName: $('lock-name'), area: $('area-title'), areaKicker: $('area-kicker'),
      areaName: $('area-name'), areaSub: $('area-sub'), toasts: $('toasts'), vite: $('vitals'),
      npcPortrait: $('dlg-img'), dlgName: $('dlg-name'), dlgRole: $('dlg-role'), dlgText: $('dlg-text'),
      dlgChoices: $('dlg-choices'), dlgHint: $('dlg-hint'), dlgAffinity: $('dlg-affinity'),
      menuMain: $('menu-main'), menuRail: $('menu-rail'), deathTitle: $('death-title'), deathText: $('death-text'),
      endKicker: $('end-kicker'), endTitle: $('end-title'), endText: $('end-text'), endStats: $('end-stats'),
      compassTape: $('compass-tape'), compassMarks: $('compass-marks'), compassPlace: $('compass-place'),
      narrowNeedle: $('narrow-needle'), portraitMini: $('portrait-mini'), hpFill: $('hp-fill'), hpDelay: $('hp-delay'),
      hpNum: $('hp-num'), voiceFill: $('voice-fill'), voiceDelay: $('voice-delay'), voiceNum: $('voice-num'),
      stamFill: $('stam-fill'), xpFill: $('xp-fill'), level: $('lvl'), callingName: $('calling-name'),
    };
    buildCreation();
    buildBattleUI();
    makeFade();
    bind();
    applyOptions();
    builderPortrait();
    if (RES.GAME.hasSave && RES.GAME.hasSave()) { const b = $('btn-continue'); if (b) b.textContent = 'Continue'; }
    const c = $('btn-continue'); if (c) c.disabled = !(RES.GAME.hasSave && RES.GAME.hasSave());
  }

  function builderPortrait() {
    try {
      const c = P.mk(128, 128), call = C.CALLINGS[G.callingId] || C.CALLINGS.blade;
      const look = G.look && G.look.cloak ? G.look : { skin: '#c79a74', hair: '#3a2c22', coat: '#4a3a2c', cloak: call.cloak, accent: '#d9a441' };
      S.drawPreview(c, call, look, 0);
      playerPortrait = c.toDataURL();
      if (el.portraitMini) el.portraitMini.style.backgroundImage = 'url(' + playerPortrait + ')';
    } catch (e) { playerPortrait = ''; }
  }

  function makeFade() {
    if ($('fade')) return;
    const f = document.createElement('div'); f.id = 'fade';
    el.stage.appendChild(f);
  }
  function fade(on) { const f = $('fade'); if (!f) return; f.classList.toggle('on', !!on); }

  // A shared link (…#join=KRT-4MW) opens the Together lobby with the code filled in. The hash is read
  // now, while the page is still parsing, because the transport strips it once the page has loaded.
  const ROOM_CODE = /^[2-9A-HJKMNP-TV-Z]{6}$/;
  function codeFromHash() {
    let m = null;
    try { m = /[#&]join=([A-Za-z0-9-]{4,16})/.exec(location.hash || ''); } catch (e) { return ''; }
    const code = m ? m[1].toUpperCase().replace(/[^A-Z0-9]/g, '') : '';
    return ROOM_CODE.test(code) ? code : '';
  }
  let pendingJoin = codeFromHash();
  function showCode(code) { return code.slice(0, 3) + '-' + code.slice(3); }
  function joinLink(code) { return location.origin + location.pathname + '#join=' + showCode(code); }
  function openPendingJoin() {
    if (!pendingJoin || G.mode !== 'title') return;
    const code = pendingJoin; pendingJoin = '';
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* file: */ }
    showCoop('title');
    const box = $('join-code'); if (box) box.value = showCode(code);
    const btn = $('coop-join'); if (btn) btn.focus();
    toast('Your friend\'s room code is filled in. Press Join.', 'voice');
  }

  function ready() {
    if (!el.loading) return;
    el.loading.classList.add('out');
    setTimeout(() => { if (el.loading) el.loading.classList.add('hidden'); }, 900);
    openPendingJoin();
  }
  function progress(n, text) {
    if (el.loadFill) el.loadFill.style.width = clamp(n, 0, 100) + '%';
    if (text && el.loadText) el.loadText.textContent = text;
  }

  // ---------------------------------------------------------------- creation
  function buildCreation() {
    const grid = $('calling-grid'); if (!grid) return;
    grid.innerHTML = '';
    const cloaks = ['#6f2f26', '#2f5a4a', '#8a5a2b', '#3c3a44', '#5a2a22', '#4b4437', '#6b4a6a', '#2a4a5a'];
    sel.cloak = sel.cloak || C.CALLINGS[sel.calling].cloak;
    grid.innerHTML = Object.values(C.CALLINGS).map(c => `
      <button class="calling${c.id === sel.calling ? ' sel' : ''}" data-call="${c.id}">
        <span class="c-hz">${esc(c.hz)}</span>
        <canvas class="c-prev" width="72" height="92" data-prev="${c.id}"></canvas>
        <div class="c-copy"><h3>${esc(c.name)}</h3><div class="c-line">${esc(c.line)}</div>
        <p>${esc(c.blurb)}</p>
        <div class="c-stats"><span>${c.hp} HP</span><span>${c.voice} voice</span><span>${c.speed > 1 ? 'quick' : c.speed < 1 ? 'steady' : 'even'} pace</span><span>${esc(c.passive.split(':')[0])}</span></div></div>
      </button>`).join('');
    for (const b of grid.querySelectorAll('[data-call]')) b.addEventListener('click', () => { selectCalling(b.dataset.call); });
    const sw = $('swatches');
    if (sw) {
      sw.innerHTML = cloaks.map(c => `<button class="swatch${c === sel.cloak ? ' sel' : ''}" data-cloak="${c}" style="background:${c}" title="Cloak"></button>`).join('');
      for (const b of sw.querySelectorAll('[data-cloak]')) b.addEventListener('click', () => { sel.cloak = b.dataset.cloak; syncCreation(); });
    }
    syncCreation();
    drawCreationPreviews();
  }

  function selectCalling(id) {
    sel.calling = id; sel.cloak = C.CALLINGS[id].cloak;
    const sw = $('swatches'); if (sw) for (const b of sw.querySelectorAll('[data-cloak]')) b.classList.toggle('sel', b.dataset.cloak === sel.cloak);
    syncCreation(); drawCreationPreviews();
    E.audio.ui();
  }
  function creationLook(id) {
    const c = C.CALLINGS[id || sel.calling];
    return {
      skin: '#c79a74', hair: id === 'archivist' ? '#6b5a42' : '#3a2c22', hairStyle: id === 'cantor' ? 'long' : id === 'corsair' ? 'tied' : 'short',
      coat: c.id === 'penitent' ? '#5a2a22' : c.id === 'quarry' ? '#4b4437' : '#4a3a2c',
      trim: '#8a6a48', cloak: sel.cloak, accent: '#d9a441', female: c.id === 'cantor' || c.id === 'archivist', tall: 1,
    };
  }
  function drawCreationPreviews() {
    for (const cv of document.querySelectorAll('[data-prev]')) {
      const c = C.CALLINGS[cv.dataset.prev];
      const look = creationLook(c.id); look.cloak = c.cloak;
      S.drawPreview(cv, c, look, 0);
    }
  }
  function syncCreation() {
    const c = C.CALLINGS[sel.calling];
    for (const b of document.querySelectorAll('.calling')) b.classList.toggle('sel', b.dataset.call === sel.calling);
    const sum = $('creation-summary');
    if (sum) sum.innerHTML = `<b style="color:var(--gold-2)">${esc(c.name)}</b><br>${c.hp} health · ${c.voice} voice<br><i>${esc(c.passive)}</i>`;
    const sw = $('swatches'); if (sw) for (const b of sw.querySelectorAll('[data-cloak]')) b.classList.toggle('sel', b.dataset.cloak === sel.cloak);
  }

  // ---------------------------------------------------------------- title / play
  function bootTitle() {
    G.mode = 'title';
    G.battle = null;
    if (battleEls.root) battleEls.root.classList.add('hidden');
    document.body.classList.remove('in-battle');
    if (!G.zone) RES.GAME.loadZone('oakhaven', 1500, 1240, { snap: true });
    E.setCinematic({ x: 1500, y: 1010, zoom: 1.1 });
    showOnly('title');
    el.hud.classList.add('hidden');
    el.touch.classList.add('hidden');
    document.body.classList.remove('playing', 'in-battle');
    const c = $('btn-continue'); if (c) c.disabled = !(RES.GAME.hasSave && RES.GAME.hasSave());
    const c2 = $('btn-continue'); if (c2 && RES.GAME.hasSave && RES.GAME.hasSave()) c2.textContent = 'Continue';
  }

  function showOnly(which) {
    for (const k of ['title', 'creation', 'coop', 'dialogue', 'menu', 'death', 'ending']) {
      if (el[k]) el[k].classList.toggle('hidden', k !== which);
    }
  }

  function startPlay() {
    showOnly(null);
    if (battleEls.root) battleEls.root.classList.add('hidden');
    document.body.classList.remove('in-battle');
    el.hud.classList.remove('hidden');
    document.body.classList.add('playing');
    document.body.classList.remove('in-battle');
    G.mode = 'play';
    E.setCinematic(null);
    const p = G.player;
    if (p) E.cameraTo(p.x, p.y - 30, 1.04, true);
    if (G.zone) area(G.zone.def.name, G.zone.def.sub, G.zone.def.kicker);
    builderPortrait();
    refreshHUD();
    fade(false);
    if (isTouch()) { el.touch.classList.remove('hidden'); document.body.classList.add('touch'); }
  }

  function newChronicle() {
    showOnly('creation');
    G.mode = 'creation';
    E.setCinematic({ x: 1500, y: 1040, zoom: 1.06 });
    syncCreation();
    drawCreationPreviews();
    const name = $('hero-name'); if (name) { name.focus(); name.select(); }
  }

  function beginChronicle() {
    const nameEl = $('hero-name');
    const name = (nameEl && nameEl.value || 'Wren').trim().slice(0, 18) || 'Wren';
    RES.GAME.newGame(name, sel.calling, creationLook(sel.calling), sel.cloak);
    startPlay();
    E.audio.init(); E.audio.banner();
  }

  function continueChronicle() {
    if (!RES.GAME.load || !RES.GAME.load()) { toast('No chronicle to continue.', 'bad'); return; }
    if (G.mode === 'title') G.mode = 'play';
    startPlay();
    E.audio.init();
    toast('The Reach remembers you.', 'voice');
  }

  function toTitle() {
    if (RES.NET && RES.NET.leave) RES.NET.leave();
    G.battle = null;
    saveIfPossible();
    bootTitle();
  }

  function isTouch() { return ('ontouchstart' in window) || (navigator.maxTouchPoints || 0) > 0; }

  // ---------------------------------------------------------------- HUD
  function refreshHUD() {
    const p = G.player;
    if (!p) return;
    if (el.hpFill) el.hpFill.style.width = pct(p.hp, p.maxHp) + '%';
    if (el.hpDelay) el.hpDelay.style.width = pct(p.hp, p.maxHp) + '%';
    if (el.hpNum) el.hpNum.textContent = Math.ceil(p.hp) + ' / ' + p.maxHp;
    if (el.voiceFill) el.voiceFill.style.width = pct(p.voice, p.maxVoice) + '%';
    if (el.voiceDelay) el.voiceDelay.style.width = pct(p.voice, p.maxVoice) + '%';
    if (el.voiceNum) el.voiceNum.textContent = Math.floor(p.voice) + ' / ' + p.maxVoice;
    if (el.stamFill) el.stamFill.style.width = pct(p.stamina, p.maxStamina) + '%';
    if (el.xpFill) el.xpFill.style.width = pct(p.xp, RES.GAME.xpNeed(p.level)) + '%';
    if (el.level) el.level.textContent = p.level;
    if (el.callingName) el.callingName.textContent = (C.CALLINGS[p.callingId] || C.CALLINGS.blade).name;
    if (el.portraitMini && playerPortrait) el.portraitMini.style.backgroundImage = 'url(' + playerPortrait + ')';
    // quest
    const q = G.quests.mq;
    if (el.questTitle) {
      const def = C.QUESTS.mq;
      el.questTitle.textContent = q && !q.done ? def.title : 'The Reach is quiet';
      if (el.qKind) el.qKind.textContent = q && q.done ? 'Complete' : def.kind;
      if (el.qObjectives) {
        el.qObjectives.innerHTML = q && !q.done
          ? `<li>${esc(def.stages[Math.min(q.stage, def.stages.length - 1)].obj)}</li>`
          : '<li class="done">The Casing is silent.</li>';
      }
    }
    // companion
    const co = G.companion;
    if (el.compStrip) {
      el.compStrip.style.display = co ? '' : 'none';
      if (co) {
        if (el.compName) el.compName.textContent = co.name;
        if (el.compState) el.compState.textContent = co.hp <= 0 ? 'Down' : co.mode === 'wait' ? 'Waiting here' : 'Following';
        if (el.compFace) {
          el.compFace.style.backgroundImage = 'url(img/p_' + ((C.PARTY && C.PARTY[co.id] && C.PARTY[co.id].portrait) || co.id) + '.jpg)';
          el.compFace.textContent = '';
        }
        if (el.compHp) el.compHp.style.setProperty('--v', pct(co.hp, co.maxHp) / 100);
        if (el.compVoice) el.compVoice.style.setProperty('--v', pct(co.voice || 0, co.maxVoice || 40) / 100);
      }
    }
    const tonic = G.inv.tonic || 0;
    const slotT = document.querySelector('.slot[data-slot="4"] b'); if (slotT) slotT.textContent = tonic;
  }

  function area(name, sub, kicker) {
    if (G.mode === 'title' || G.mode === 'creation') return;
    if (!el.area) return;
    el.areaKicker.textContent = kicker || '';
    el.areaName.textContent = name || '';
    el.areaSub.textContent = sub || '';
    el.area.classList.remove('hidden');
    el.area.style.animation = 'none'; void el.area.offsetWidth; el.area.style.animation = '';
    clearTimeout(areaTimer);
    areaTimer = setTimeout(() => el.area.classList.add('hidden'), 4600);
  }

  function toast(text, cls) {
    if (!text || !el.toasts) return;
    if (toastList.length && toastList[toastList.length - 1].textContent === String(text)) return;
    const d = document.createElement('div');
    d.className = 'toast ' + (cls || '');
    d.textContent = String(text);
    el.toasts.appendChild(d); toastList.push(d);
    while (toastList.length > 5) { const old = toastList.shift(); old.remove(); }
    setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 500); toastList = toastList.filter(x => x !== d); }, 3600);
  }
  function ambient(text) { if (G.mode === 'play') toast(text, 'voice'); }

  function tickCoop() {
    const b = RES.NET && RES.NET.hostBattle ? RES.NET.hostBattle() : null;
    const show = !!(b && G.net.role === 'guest' && RES.NET.connected && RES.NET.connected());
    if (!show) {
      if (coopBattleSig) { coopBattleSig = ''; if (el.coopBattle) el.coopBattle.classList.add('hidden'); }
      return;
    }
    const host = (RES.NET.peer && RES.NET.peer()) || 'Your friend';
    const round = b.round || 1;
    const phase = b.phase || '';
    const line = phase === 'victory' ? 'the host is finishing the fight'
      : phase === 'defeat' ? "the host's line has broken"
      : phase === 'fled' ? 'the host is breaking away'
      : (phase === 'anim' || phase === 'between') ? 'blows are being traded'
      : 'the host is choosing the line';
    const sig = host + '|' + round + '|' + phase;
    if (sig !== coopBattleSig) {
      coopBattleSig = sig;
      if (el.coopBattleTitle) el.coopBattleTitle.textContent = host + ' is in battle';
      if (el.coopBattleSub) el.coopBattleSub.textContent = 'Round ' + round + ' · ' + line + '. The Reach is still yours to walk.';
    }
    if (el.coopBattle) el.coopBattle.classList.remove('hidden');
  }

  function targetLabel(t) {
    if (!t) return null;
    switch (t.kind) {
      case 'npc': return t.npc.kind === 'crowd' ? 'Listen to ' + t.npc.name : 'Speak with ' + t.npc.name;
      case 'pickup': return 'Take ' + (C.ITEMS[t.data.item] ? C.ITEMS[t.data.item].name : 'it');
      case 'lamp': return 'Rest at the lamp';
      case 'gate': return 'Travel: ' + (t.data.label || 'the way on');
      case 'bench': return 'Use the tannery bench';
      case 'notice': return 'Read the notices';
      case 'sign': return 'Read the sign';
      case 'stone': return 'Knock the stone (' + t.data.note + ')';
      case 'crates': return 'Listen at the crates';
      case 'coil': return 'Take the reverse-phase coil';
      case 'bossgate': return 'Approach the Casing';
      case 'shade': return 'Look closer at the cold spot';
      default: return 'Use';
    }
  }

  function tickPrompt() {
    if (G.mode !== 'play' || !G.player) { el.prompt.classList.add('hidden'); return; }
    const t = RES.GAME.interactTarget();
    if (!t) { el.prompt.classList.add('hidden'); return; }
    const label = targetLabel(t);
    if (!label) { el.prompt.classList.add('hidden'); return; }
    el.prompt.classList.remove('hidden');
    el.promptText.textContent = label;
    el.promptKey.textContent = 'E';
  }

  // ---------------------------------------------------------------- minimap & compass
  function drawMini() {
    const c = el.mini; if (!c || !G.zone || !G.player) return;
    const g = c.getContext('2d'), S = c.width, p = G.player;
    g.clearRect(0, 0, S, S);
    g.save();
    g.beginPath(); g.arc(S / 2, S / 2, S / 2, 0, TAU); g.clip();
    g.fillStyle = '#12100c'; g.fillRect(0, 0, S, S);
    const span = 760;
    const sc = S / span;
    g.translate(S / 2, S / 2); g.scale(sc, sc); g.translate(-p.x, -p.y);
    try { g.drawImage(G.zone.ground, 0, 0, G.zone.ground.width, G.zone.ground.height, 0, 0, G.zone.w, G.zone.h); } catch (e) { /* no ground */ }
    g.fillStyle = 'rgba(10,8,6,.28)'; g.fillRect(0, 0, G.zone.w, G.zone.h);
    for (const w of G.zone.water) { g.fillStyle = 'rgba(80,170,160,.25)'; g.beginPath(); if (w.rx) g.ellipse(w.x, w.y, w.rx, w.ry, 0, 0, TAU); else g.rect(w.x, w.y, w.w, w.h); g.fill(); }
    for (const n of G.npcs) {
      if (n.questMark) { g.fillStyle = n.questMark === 'main' ? '#ffd98a' : '#c0a6ff'; g.beginPath(); g.arc(n.x, n.y, 9, 0, TAU); g.fill(); }
      else { g.fillStyle = 'rgba(236,220,186,.65)'; g.beginPath(); g.arc(n.x, n.y, 4.5, 0, TAU); g.fill(); }
    }
    for (const en of G.enemies) if (!en.dead) { g.fillStyle = 'rgba(220,80,60,.85)'; g.beginPath(); g.arc(en.x, en.y, 5, 0, TAU); g.fill(); }
    for (const it of G.zone.interact) {
      if (it.kind === 'lamp') { g.fillStyle = '#8ee6d2'; g.beginPath(); g.arc(it.x, it.y, 5, 0, TAU); g.fill(); }
      if (it.kind === 'gate') { g.fillStyle = '#e0a84e'; g.fillRect(it.x - 6, it.y - 6, 12, 12); }
    }
    if (G.companion) { g.fillStyle = '#b6e59a'; g.beginPath(); g.arc(G.companion.x, G.companion.y, 5, 0, TAU); g.fill(); }
    g.fillStyle = '#fff6dc';
    g.beginPath(); g.moveTo(p.x, p.y - 12); g.lineTo(p.x + 8, p.y + 7); g.lineTo(p.x, p.y + 3); g.lineTo(p.x - 8, p.y + 7); g.closePath(); g.fill();
    g.restore();
    g.strokeStyle = 'rgba(224,168,78,.35)'; g.lineWidth = 1; g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 1, 0, TAU); g.stroke();
  }

  function questTargetPos() {
    if (!G.player) return null;
    const stage = G.quests.mq ? G.quests.mq.stage : 0;
    if (G.quests.mq && G.quests.mq.done) return null;
    if (stage <= 1) return G.zoneKey === 'oakhaven' && C.NPCS.lyra ? { x: C.NPCS.lyra.pos[0], y: C.NPCS.lyra.pos[1] } : null;
    if (stage === 2) return G.zoneKey === 'oakhaven' ? { x: 1500, y: 280 } : { x: 1900, y: 2620 };
    if (stage === 3) {
      if (G.zoneKey === 'oakhaven') return { x: 1500, y: 280 };
      if (G.zoneKey === 'reach') return { x: 2620, y: 1010 };
      return { x: 980, y: 470 };
    }
    if (stage === 4) return G.zoneKey === 'depot' ? { x: 980, y: 470 } : G.zoneKey === 'reach' ? { x: 2620, y: 1010 } : null;
    if (stage >= 5) return G.zoneKey === 'deepgrove' ? { x: 1100, y: 700 } : G.zoneKey === 'reach' ? { x: 1900, y: 160 } : null;
    return null;
  }

  function drawCompass() {
    if (!G.player || !el.compassMarks) return;
    const p = G.player, t = questTargetPos();
    if (el.compassPlace) el.compassPlace.textContent = G.zone ? G.zone.def.name : '';
    const facing = Math.atan2(G.input.aimY - p.y, G.input.aimX - p.x);
    el.compassTape.style.transform = 'translateX(-50%) translateX(' + (-facing * 26) + 'px)';
    let html = '';
    if (t) {
      const a = Math.atan2(t.y - p.y, t.x - p.x);
      let rel = ((a - facing + Math.PI) % TAU + TAU) % TAU - Math.PI;
      if (Math.abs(rel) < 2.2) html += '<i class="quest" style="left:' + (50 + rel / Math.PI * 46) + '%"></i>';
    }
    for (const n of G.npcs) {
      if (!n.questMark || n.questMark === 'main') continue;
      const a = Math.atan2(n.y - p.y, n.x - p.x);
      let rel = ((a - facing + Math.PI) % TAU + TAU) % TAU - Math.PI;
      if (Math.abs(rel) < 2.2) html += '<i class="side" style="left:' + (50 + rel / Math.PI * 46) + '%"></i>';
    }
    if (G.companion) {
      const a = Math.atan2(G.companion.y - p.y, G.companion.x - p.x);
      let rel = ((a - facing + Math.PI) % TAU + TAU) % TAU - Math.PI;
      if (Math.abs(rel) < 2.2) html += '<i class="ally" style="left:' + (50 + rel / Math.PI * 46) + '%"></i>';
    }
    el.compassMarks.innerHTML = html;
  }

  function drawNarrow() {
    if (!el.narrowNeedle) return;
    const v = G.narrow == null ? 50 : G.narrow;
    el.narrowNeedle.style.left = clamp(v, 2, 98) + '%';
    const meter = $('narrow-meter');
    if (meter) {
      const st = RES.GAME.narrowState();
      meter.dataset.state = st;
      meter.title = st === 'loud' ? 'Loud: the hounds and swarms hear you from further off' : st === 'quiet' ? 'Quiet: the Quiet comes looking' : 'In the Narrow: Shattered foes take more, and blows land true more often';
    }
  }

  // ---------------------------------------------------------------- dialogue
  function openDialogue(npc, node) {
    if (!node) return;
    dialogueNode = node;
    showOnly('dialogue');
    el.hud.classList.add('hidden');
    G.mode = 'dialogue';
    const portrait = $('dlg-img'), ph = document.querySelector('.dlg-portrait');
    const dlgCard = el.dialogue.querySelector('.dlg');
    if (dlgCard) dlgCard.classList.toggle('no-portrait', !npc);
    if (npc && ph) {
      ph.style.display = '';
      portrait.style.display = '';
      const pid = (C.NPCS[npc.npcId] && C.NPCS[npc.npcId].portrait) || npc.npcId;
      portrait.src = 'img/p_' + pid + '.jpg';
      portrait.onerror = () => { portrait.style.display = 'none'; };
      el.dlgName.textContent = npc.name;
      el.dlgRole.textContent = npc.role || '';
      el.dlgAffinity.textContent = G.affinity[npc.npcId] ? 'regard ' + G.affinity[npc.npcId] : '';
    } else if (ph) {
      ph.style.display = 'none';
      el.dlgName.textContent = 'The Reach';
      el.dlgRole.textContent = 'the Root-vault';
      el.dlgAffinity.textContent = '';
    }
    const text = RES.GAME.nodeText(node) || '';
    el.dlgText.innerHTML = '<p>' + text.replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br>') + '</p>';
    const choices = RES.GAME.availableChoices(node);
    el.dlgChoices.innerHTML = '';
    if (choices.length) {
      choices.forEach((c, i) => {
        const b = document.createElement('button');
        b.className = 'choice' + (c.tag === 'quest' ? ' quest' : '');
        b.innerHTML = '<b>' + (i + 1) + '</b><span>' + esc(c.t || '') + '</span>' + (c.tag ? '<span class="tag">' + esc(c.tag) + '</span>' : '');
        b.addEventListener('click', () => RES.GAME.choose(i));
        el.dlgChoices.appendChild(b);
      });
      el.dlgHint.textContent = 'Choose one — keys 1–' + choices.length;
    } else if (node.next !== null && node.next !== undefined) {
      el.dlgHint.textContent = 'Space or click to continue';
    } else {
      el.dlgHint.textContent = 'Space to close';
    }
    el.dialogue.classList.remove('hidden');
    // small entrance animation each node
    const dlg = el.dialogue.querySelector('.dlg');
    if (dlg) { dlg.style.animation = 'none'; void dlg.offsetWidth; dlg.style.animation = ''; }
    E.audio.resume();
  }

  function closeDialogue() {
    el.dialogue.classList.add('hidden');
    if (G.mode === 'play') { el.hud.classList.remove('hidden'); }
    dialogueNode = null;
  }

  // ---------------------------------------------------------------- menu shell
  function openMenu(tab) {
    if (!G.player || G.mode === 'battle' || G.mode === 'dialogue' || G.mode === 'dead' || G.mode === 'ending') return;
    G.mode = 'menu';
    sel.tab = tab || sel.tab || 'character';
    el.hud.classList.add('hidden');
    showOnly('menu');
    for (const b of el.menuRail.querySelectorAll('[data-tab]')) b.classList.toggle('on', b.dataset.tab === sel.tab);
    renderMenu();
    E.audio.ui();
  }
  // From the title, the Codex (of the saved chronicle) and Options open in the same shell, alone.
  function openTitleMenu(tab) {
    if (G.mode !== 'title') return;
    sel.titleView = true; sel.tab = tab;
    G.mode = 'menu';
    el.menu.classList.add('title-view');
    showOnly('menu');
    renderMenu();
    E.audio.ui();
  }
  function savedUnlocked() {
    try { const d = JSON.parse(localStorage.getItem('octave.resonance.save.v1') || 'null'); return (d && d.unlocked) || []; } catch (e) { return []; }
  }
  function openTrade(who) {
    if (!G.player) return;
    sel.trade = who || 'the trader'; sel.item = null;
    if (G.mode === 'dialogue') RES.GAME.endDialogue();
    openMenu('inventory');
  }
  function closeMenu() {
    sel.trade = null;
    if (sel.titleView) { sel.titleView = false; el.menu.classList.remove('title-view'); bootTitle(); return; }
    el.menu.classList.add('hidden');
    if (G.mode === 'menu') G.mode = 'play';
    el.hud.classList.remove('hidden');
    E.cameraTo(G.player.x, G.player.y - 30, 1.04);
  }

  function renderMenu() {
    const main = el.menuMain;
    for (const b of el.menuRail.querySelectorAll('[data-tab]')) b.classList.toggle('on', b.dataset.tab === sel.tab);
    switch (sel.tab) {
      case 'character': main.innerHTML = renderCharacter(); drawPaperdoll(); break;
      case 'inventory': main.innerHTML = renderInventory(); break;
      case 'party': main.innerHTML = renderParty(); drawPartyFigures(); break;
      case 'skills': main.innerHTML = renderSkills(); break;
      case 'craft': main.innerHTML = renderCraft(); break;
      case 'journal': main.innerHTML = renderJournal(); break;
      case 'map': main.innerHTML = renderMap(); requestAnimationFrame(drawMap); break;
      case 'codex': main.innerHTML = renderCodex(); break;
      case 'coop': main.innerHTML = renderCoop(); break;
      case 'options': main.innerHTML = renderOptions(); break;
      case 'save': main.innerHTML = renderSave(); break;
      default: main.innerHTML = renderCharacter(); drawPaperdoll();
    }
    main.scrollTop = 0;
  }

  function header(kicker, title, sub) {
    return `<div class="menu-h"><span class="eyebrow">${esc(kicker)}</span><h2>${esc(title)}</h2><p>${esc(sub)}</p><hr></div>`;
  }
  function icon(id, cls) {
    const it = C.ITEMS[id];
    if (!it) return '';
    try { return `<img class="${cls || 'ic'}" src="${P.itemIcon(it.icon, 36).toDataURL()}" alt="">`; } catch (e) { return ''; }
  }
  function playtime() {
    const s = Math.floor((G.meta.playtime || 0));
    return Math.floor(s / 3600) + 'h ' + Math.floor(s % 3600 / 60) + 'm';
  }

  function renderCharacter() {
    const p = G.player, call = C.CALLINGS[p.callingId] || C.CALLINGS.blade;
    const w = RES.GAME.weaponDef(), a = RES.GAME.armorDef();
    const done = Object.keys(G.quests).filter(k => G.quests[k].done).length;
    return header('The traveller', G.name, call.name + ' · ' + call.hz + ' · ' + call.line) + `
      <div class="grid-2">
        <div>
          <div class="panel-card">
            <h3>The Measure</h3>
            <div class="stat-list">
              <span>Level</span><b>${p.level}</b>
              <span>Health</span><b>${Math.ceil(p.hp)} / ${p.maxHp}</b>
              <span>Voice</span><b>${Math.floor(p.voice)} / ${p.maxVoice}</b>
              <span>The Narrow</span><b>${({ loud: 'Loud', quiet: 'Quiet', narrow: 'In the band' })[RES.GAME.narrowState()]}</b>
              <span>Attack</span><b>${w.dmg} (${esc(w.name)})</b>
              <span>Defence</span><b>${RES.GAME.gearDef()}</b>
              <span>Sovereigns</span><b>${p.gold}</b>
              <span>Skill points</span><b>${p.points}</b>
              <span>Played</span><b>${playtime()}</b>
              <span>Tasks kept</span><b>${done}</b>
            </div>
          </div>
          <div class="panel-card" style="margin-top:14px">
            <h3>The Calling</h3>
            <div class="hero-bio">${esc(call.desc)}</div>
            <div class="craft-effect" style="margin-top:12px">${esc(call.passive)}</div>
          </div>
        </div>
        <div class="panel-card">
          <h3>The Figure</h3>
          <div class="paperdoll"><canvas id="pdoll" width="300" height="390"></canvas></div>
          <div style="margin-top:12px">
            <div class="equip-row"><span>Weapon</span><b>${esc(w.name)}</b></div>
            <div class="equip-row"><span>Head</span><b>${G.equip.head ? esc(RES.GAME.item(G.equip.head).name) : '—'}</b></div>
            <div class="equip-row"><span>Body</span><b>${esc(a.name)}</b></div>
            <div class="equip-row"><span>Hands</span><b>${G.equip.hands ? esc(RES.GAME.item(G.equip.hands).name) : '—'}</b></div>
            <div class="equip-row"><span>Feet</span><b>${G.equip.feet ? esc(RES.GAME.item(G.equip.feet).name) : '—'}</b></div>
            <div class="equip-row"><span>Off hand</span><b>${G.equip.off ? esc(RES.GAME.item(G.equip.off).name) : '—'}</b></div>
            <div class="equip-row"><span>Ward</span><b>${G.equip.charm ? esc(RES.GAME.item(G.equip.charm).name) : '—'}</b></div>
            ${G.companion ? `<div class="equip-row"><span>Companion</span><b>${esc(G.companion.name)}</b></div>` : ''}
          </div>
        </div>
      </div>`;
  }

  function drawPaperdoll() {
    const c = $('pdoll'); if (!c) return;
    const call = C.CALLINGS[G.player.callingId] || C.CALLINGS.blade;
    S.drawPreview(c, call, G.player.look, E.time);
  }

  function renderInventory() {
    const p = G.player;
    const ids = Object.keys(G.inv).filter(id => G.inv[id] > 0);
    const order = { weapon: 0, armor: 1, ward: 2, use: 3, quest: 4, mat: 5 };
    ids.sort((a, b) => (order[RES.GAME.item(a).kind] || 9) - (order[RES.GAME.item(b).kind] || 9) || a.localeCompare(b));
    if (!sel.item || !G.inv[sel.item]) sel.item = ids[0] || null;
    const detail = sel.item ? inventoryDetail(sel.item) : '<div class="panel-card"><h3>Pack</h3><p class="hero-bio">Empty. The road will fill it.</p></div>';
    return header(sel.trade ? 'Trading with ' + sel.trade : 'The pack', sel.trade ? 'What will you sell?' : 'What you carry', p.gold + ' sovereigns · ' + ids.length + ' kinds of thing · ' + (sel.trade ? 'pick a thing to see its price' : 'quest goods are kept safe')) + `
      <div class="grid-2">
        ${shopWares()}<div class="item-grid">${ids.map(id => {
          const it = RES.GAME.item(id);
          return `<button class="item${sel.item === id ? ' sel' : ''}" data-m="item" data-id="${id}">${icon(id)}<b>${esc(it.name)}</b><span>${esc(it.kind)}</span><em>${G.inv[id]}</em><p>${esc(it.desc || '')}</p></button>`;
        }).join('') || '<p class="hero-bio">Nothing but lamp-oil and conviction.</p>'}</div>
        <div>${detail}</div>
      </div>`;
  }

  // the trader's own wares, above your pack, when you are trading with someone who sells
  function tradeShop() {
    if (!sel.trade || !C.SHOPS) return null;
    for (const k in C.SHOPS) if (C.SHOPS[k].who === sel.trade || k === sel.trade) return C.SHOPS[k];
    return null;
  }
  function shopWares() {
    const shop = tradeShop(); if (!shop) return '';
    return `<div class="wares"><h3>${esc(shop.who)} sells</h3><div class="wares-row">${shop.wares.map(([id, price]) => {
      const it = RES.GAME.item(id), can = G.player.gold >= price;
      return `<button class="ware${can ? '' : ' dim'}" data-m="buy" data-id="${id}" data-price="${price}" title="${esc(it.desc || '')}">${icon(id)}<b>${esc(it.name)}</b><em>${price}</em></button>`;
    }).join('')}</div></div>`;
  }

  function inventoryDetail(id) {
    const it = RES.GAME.item(id), n = G.inv[id] || 0;
    const kind = it.kind;
    let action = '';
    const worn = RES.GAME.isEquipped(id);
    if (kind === 'weapon') action = worn ? `<span class="map-hint">In your hand.</span>` : `<button class="btn gold small" data-m="equip" data-id="${id}">Equip</button>`;
    else if (kind === 'armor' || kind === 'ward') action = `<button class="btn gold small" data-m="equip" data-id="${id}">${worn ? (it.slot === 'body' || !it.slot ? 'Worn' : 'Take off') : 'Wear'}</button>`;
    else if (kind === 'use') action = `<button class="btn gold small" data-m="use" data-id="${id}">Use</button>`;
    const price = sel.trade ? RES.GAME.sellPrice(id) : 0;
    if (price) action += `<button class="btn small" data-m="sell" data-id="${id}">Sell one for ${price}</button>`;
    else if (sel.trade && !action) action = `<span class="map-hint">${esc(sel.trade)} will not buy this.</span>`;
    if (id === 'sap_list') action = sel.sap
      ? `<button class="btn gold small" data-m="sap" data-id="burn">Burn it in the tannery fire</button><button class="btn small" data-m="sap" data-id="give">Give it to the Inquisitor</button>`
      : `<button class="btn gold small" data-m="use" data-id="${id}">Decide</button>`;
    return `<div class="panel-card"><h3>${esc(it.name)}</h3>
      <div style="display:flex;gap:12px;align-items:center">${icon(id, 'ic')}<span style="font:11px var(--font-sc);color:var(--gold-dim);text-transform:uppercase;letter-spacing:.16em">${esc(kind)} · ${n} held</span></div>
      <p class="hero-bio">${esc(it.desc || '')}</p>
      ${it.dmg ? `<div class="craft-effect">${it.dmg} damage · reach ${it.reach || 60} · ${it.glass ? 'leaves glass' : 'honest steel'}</div>` : ''}
      ${it.def ? `<div class="craft-effect">+${it.def} defence · ${({ head: 'head', body: 'body', hands: 'hands', feet: 'feet', off: 'off hand' })[it.slot] || 'body'}${it.hush ? ' · the Hush leans away' : ''}${it.noise > 0 ? ' · loud: the hounds hear it' : it.noise < 0 ? ' · quiet: the hounds lose you, the Quiet finds you' : ''}${it.disguise ? ' · Office eyes slide past you' : ''}</div>` : ''}
      ${it.ranged ? `<div class="craft-effect">Shoots from the back line.</div>` : ''}
      ${it.heal ? `<div class="craft-effect">Restores ${it.heal} health.</div>` : ''}
      ${it.voice ? `<div class="craft-effect">Restores ${it.voice} voice.</div>` : ''}
      <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap">${action}</div>
    </div>`;
  }

  function renderSkills() {
    const p = G.player;
    const branches = [['blade', 'Blade'], ['song', 'Song'], ['hedge', 'Hedge']];
    return header('The Narrow', 'Skill paths', 'One point each level. Three paths, nine notes each — spend them where your chronicle needs them.') + `
      <div class="skill-points">Points to spend: <b>${p.points}</b></div>
      <div class="skill-cols">${branches.map(([b, label]) => `
        <div class="skill-col"><h3>${label}<em>${Object.keys(C.SKILLS).filter(k => C.SKILLS[k].branch === b && G.skills[k]).length} / 9</em></h3>
        ${Object.keys(C.SKILLS).filter(k => C.SKILLS[k].branch === b).sort((x, y) => C.SKILLS[x].tier - C.SKILLS[y].tier).map(id => {
          const s = C.SKILLS[id], taken = !!G.skills[id], req = s.req.every(r => G.skills[r]);
          const avail = !taken && req && p.points > 0;
          return `<div class="skill-node ${taken ? 'taken' : avail ? 'avail' : 'locked'}" ${avail ? `data-m="learn" data-id="${id}"` : ''}>
            <div class="sigil">${s.sigil}</div><div><b>${esc(s.name)}</b><p>${esc(s.desc)}</p><small>${taken ? 'kept' : req ? (p.points ? 'available' : 'needs a point') : 'locked by the path'}</small></div></div>`;
        }).join('')}</div>`).join('')}</div>`;
  }

  function renderCraft() {
    const r = C.RECIPES.find(x => x.id === sel.recipe) || C.RECIPES[0];
    const nearBench = G.zoneKey === C.BENCH.zone && Math.hypot(G.player.x - C.BENCH.pos[0], G.player.y - C.BENCH.pos[1]) < 200;
    const field = !!G.skills.h_field && r.kind === 'use';
    const canHere = nearBench || field;
    return header('The bench', 'Crafting', nearBench ? 'The tannery bench is warm. The tools are where Rooke left them.' : field ? 'Fieldcraft: you can brew salves anywhere. Armour still wants a bench.' : 'You can work the tannery bench in Oakhaven. Fieldcraft opens salves on the road.') + `
      <div class="craft-wrap">
        <div>${C.RECIPES.map(x => {
          const ok = x.mats.every(([id, n]) => (G.inv[id] || 0) >= n);
          return `<div class="recipe${x.id === r.id ? ' sel' : ''}" data-m="recipe" data-id="${x.id}">
            <div class="ric">${icon(x.out[0], 'ric')}</div><div><b>${esc(x.name)}</b><span>${x.mats.map(([id, n]) => esc(RES.GAME.item(id).name) + ' ×' + n).join(' · ')}</span></div>
            <em class="${ok ? 'can' : 'can cant'}">${ok ? 'ready' : 'short'}</em></div>`;
        }).join('')}</div>
        <div class="craft-detail">
          <h3>${esc(r.name)}</h3>
          <p class="desc">${esc(r.desc)}</p>
          <div class="mat-list">${r.mats.map(([id, n]) => `<div class="mat ${((G.inv[id] || 0) < n) ? 'short' : ''}"><span>${esc(RES.GAME.item(id).name)}</span><b>${G.inv[id] || 0} / ${n}</b></div>`).join('')}</div>
          <div class="craft-effect">${esc(r.effect)}</div>
          <button class="btn gold" data-m="craft" data-id="${r.id}" ${canHere ? '' : 'disabled'}>${field && r.kind === 'use' ? 'Brew in the field' : 'Work the bench'}</button>
          ${!canHere ? '<p class="map-hint">Too far from the bench.</p>' : ''}
        </div>
      </div>`;
  }

  function renderJournal() {
    const ids = Object.keys(G.quests);
    return header('The chronicle', 'Journal', 'Every promise, kept or otherwise. The main chronicle is the Cantor\'s word; the rest are yours.') + (ids.length ? ids.map(id => {
      const def = C.QUESTS[id], q = G.quests[id];
      if (!def) return '';
      const stage = def.stages[Math.min(q.stage, def.stages.length - 1)];
      return `<div class="journal-entry${q.done ? ' done' : ''}"><h3>${esc(def.title)}</h3><div class="meta">${esc(def.kind)} · ${q.done ? 'complete' : 'stage ' + (q.stage + 1)}</div>
        <p>${esc(stage.journal)}</p><div class="obj">${esc(stage.obj)}</div></div>`;
    }).join('') : '<p class="hero-bio">No promises yet.</p>');
  }

  function renderMap() {
    const zones = Object.keys(C.ZONES);
    sel.mapZone = sel.mapZone || G.zoneKey;
    return header('The Reach', 'Map', 'Oakhaven inside the Hedge, the Long Common without, the quarry under it, and the green country north.') + `
      <div class="map-wrap">
        <div class="map-canvas-box"><canvas id="mapcanvas" width="1000" height="620"></canvas></div>
        <div>
          <div class="panel-card"><h3>Places</h3>${zones.map(k => `<button class="btn small ${sel.mapZone === k ? 'gold' : 'ghost'}" style="display:block;width:100%;margin-bottom:5px;text-align:left" data-m="mapzone" data-id="${k}">${esc(C.ZONES[k].name)}</button>`).join('')}</div>
          <div class="panel-card" style="margin-top:12px"><h3>Legend</h3><div class="map-legend"><i class="quest"></i>chronicle<br><i class="side"></i>task<br><i class="lamp"></i>lamp / rest<br><i class="npc"></i>person<br><i></i>gate</div><p class="map-hint">Travel is by the roads and gates, not by map-click.</p></div>
        </div>
      </div>`;
  }

  function drawMap() {
    const c = $('mapcanvas'); if (!c) return;
    const g = c.getContext('2d');
    const key = sel.mapZone || G.zoneKey;
    const z = key === G.zoneKey ? G.zone : W.build(key);
    const Wc = c.width, Hc = c.height;
    g.fillStyle = '#17120d'; g.fillRect(0, 0, Wc, Hc);
    const sc = Math.min((Wc - 60) / z.w, (Hc - 60) / z.h);
    const ox = (Wc - z.w * sc) / 2, oy = (Hc - z.h * sc) / 2;
    g.save(); g.translate(ox, oy); g.scale(sc, sc);
    try { g.drawImage(z.ground, 0, 0, z.ground.width, z.ground.height, 0, 0, z.w, z.h); } catch (e) { /* no ground */ }
    g.fillStyle = 'rgba(14,10,8,.3)'; g.fillRect(0, 0, z.w, z.h);
    g.strokeStyle = 'rgba(224,168,78,.25)'; g.lineWidth = 3; g.strokeRect(0, 0, z.w, z.h);
    for (const w of z.water) { g.fillStyle = 'rgba(80,170,160,.25)'; g.beginPath(); if (w.rx) g.ellipse(w.x, w.y, w.rx, w.ry, 0, 0, TAU); else g.rect(w.x, w.y, w.w, w.h); g.fill(); }
    for (const it of z.interact) {
      if (it.kind === 'lamp') { g.fillStyle = '#8ee6d2'; g.beginPath(); g.arc(it.x, it.y, 7, 0, TAU); g.fill(); }
      if (it.kind === 'gate') { g.fillStyle = '#e0a84e'; g.fillRect(it.x - 8, it.y - 8, 16, 16); }
    }
    if (key === G.zoneKey) {
      for (const n of G.npcs) { g.fillStyle = n.questMark === 'main' ? '#ffd98a' : n.questMark === 'side' ? '#c0a6ff' : 'rgba(236,220,186,.55)'; g.beginPath(); g.arc(n.x, n.y, n.questMark ? 8 : 5, 0, TAU); g.fill(); }
      for (const en of G.enemies) if (!en.dead) { g.fillStyle = 'rgba(220,80,60,.8)'; g.beginPath(); g.arc(en.x, en.y, 5, 0, TAU); g.fill(); }
      if (G.player) { g.fillStyle = '#fff6dc'; g.beginPath(); g.moveTo(G.player.x, G.player.y - 14); g.lineTo(G.player.x + 10, G.player.y + 8); g.lineTo(G.player.x, G.player.y + 3); g.lineTo(G.player.x - 10, G.player.y + 8); g.closePath(); g.fill(); }
    }
    g.restore();
    g.fillStyle = 'rgba(236,220,186,.85)'; g.font = '22px Cinzel, serif'; g.textAlign = 'center';
    g.fillText(z.def.name.toUpperCase(), Wc / 2, 34);
    g.fillStyle = 'rgba(236,220,186,.45)'; g.font = 'italic 14px Alegreya, serif';
    g.fillText(z.def.sub, Wc / 2, 54);
  }

  // ---- the party: who has joined, who walks with you, and how they fight
  function renderParty() {
    const P = RES.GAME.ensureParty();
    const roster = P.roster.filter(id => C.PARTY[id]);
    const g = RES.GAME.g;
    const cards = roster.map(id => {
      const d = C.PARTY[id], st = RES.GAME.memberStats(id) || { maxHp: d.hp, maxVoice: d.voice };
      const live = [RES.GAME.G.companion].concat(RES.GAME.G.followers || []).find(m => m && m.id === id);
      const hp = live ? live.hp : (P.hp[id] == null ? st.maxHp : P.hp[id]);
      const on = P.active.includes(id);
      const ab = typeof d.battleAbility === 'function' ? d.battleAbility(g) : [d.ability, d.abilityName];
      const away = d.away && d.away(g);
      const note = typeof d.note === 'function' ? d.note(g) : '';
      return `<div class="party-card${on ? ' on' : ''}${away ? ' away' : ''}">
        <div class="party-face" style="background-image:url(img/p_${esc(d.portrait || id)}.jpg)"><canvas class="party-fig" data-fig="${id}" width="120" height="170"></canvas></div>
        <div class="party-body">
          <h3>${esc(d.name)}<em>${esc(d.role || '')}</em></h3>
          <div class="party-bar"><i style="width:${Math.round(100 * hp / Math.max(1, st.maxHp))}%"></i><span>${Math.ceil(hp)} / ${st.maxHp}</span></div>
          <p class="hero-bio">${esc(d.bio || '')}${note ? ' <b>' + esc(note) + '</b>' : ''}</p>
          <div class="craft-effect">Art: ${esc(ab[1] || '—')}${d.reader ? ' · reads, never strikes' : ''}${d.deaf ? ' · deaf: the chord cannot drop her' : ''}${d.mute ? ' · has no voice' : ''}</div>
          <div style="margin-top:10px">${away ? `<span class="map-hint">${esc(d.awayText || 'Not now.')}</span>` : `<button class="btn ${on ? '' : 'gold '}small" data-m="partytoggle" data-id="${id}">${on ? 'Rest at the lamps' : 'Walk with me'}</button>`}</div>
        </div>
      </div>`;
    }).join('');
    return header('The line', 'Party', roster.length ? 'Three walk and fight beside you; the rest wait at the lamps. ' + P.active.length + ' of 3 walking.' : 'You travel alone. The road will bring you company.') + `
      <div class="party-auto"><label><input type="checkbox" data-m="partyauto" ${P.auto ? 'checked' : ''}> Let the party fight on their own (you still command yourself)</label></div>
      <div class="party-grid">${cards || '<p class="hero-bio">No one yet.</p>'}</div>`;
  }
  function drawPartyFigures() {
    for (const c of document.querySelectorAll('canvas[data-fig]')) {
      const id = c.dataset.fig, d = C.PARTY[id]; if (!d) continue;
      const g2 = c.getContext('2d'); g2.clearRect(0, 0, c.width, c.height);
      try {
        if (d.drawAs) S.drawEnemy(g2, d.drawAs, { seed: 1, scale: .74 }, { x: 60, y: 166, fx: -1, time: E.time || 0, phase: 0, speed: 0 });
        else S.drawCharacter(g2, d.look, { x: 60, y: 164, fx: -.3, fy: 1, time: E.time || 0, phase: 0, speed: 0, weapon: d.weapon, scale: 1.15 });
      } catch (e) { /* a figure that will not draw is left blank */ }
    }
  }

  function renderCodex() {
    const known = sel.titleView ? savedUnlocked() : null;
    const list = known ? Object.keys(C.CODEX).map(id => ({ id, title: C.CODEX[id].title, body: C.CODEX[id].body, unlocked: known.includes(id) })) : RES.GAME.codexList();
    return header('What is known', 'Codex', 'The Reach, its powers and its people. Entries open as you meet them.') + `<div class="codex-grid">${list.map(c => `
      <div class="codex-card${c.unlocked ? '' : ' locked'}"><h3>${esc(c.title)}</h3><p>${esc(c.unlocked ? c.body : 'Not yet entered in the chronicle. Walk further, and ask.')}</p></div>`).join('')}</div>`;
  }

  function renderOptions() {
    return header('The instrument', 'Options', 'Sound, light and the speed of the page. Changes are kept on this device.') + `
      <div class="grid-2">
        <div class="panel-card"><h3>Sound</h3>
          <div class="opt-row"><div><b>Music</b><small>The Reach, breathing</small></div><input type="range" min="0" max="1" step=".05" value="${opts.music}" data-opt="music"></div>
          <div class="opt-row"><div><b>Voices & steel</b><small>Effects</small></div><input type="range" min="0" max="1" step=".05" value="${opts.sfx}" data-opt="sfx"></div>
          <div class="opt-row"><div><b>Mute all</b><small>Silence, held</small></div><input type="checkbox" ${opts.mute ? 'checked' : ''} data-opt="mute"></div>
          <div class="opt-row"><div><b>Generative score</b><small>Slow chords for the Reach</small></div><input type="checkbox" ${opts.musicOn ? 'checked' : ''} data-opt="musicOn"></div>
        </div>
        <div class="panel-card"><h3>Narration</h3>
          <div class="opt-row"><div><b>Read scenes aloud</b><small>Recorded voices where they exist; your browser reads the rest</small></div><input type="checkbox" ${RES.SCENES.settings.readAloud ? 'checked' : ''} data-narr="readAloud"></div>
          <div class="opt-row"><div><b>Turn the page by itself</b><small>Move on when the voice stops</small></div><input type="checkbox" ${RES.SCENES.settings.auto ? 'checked' : ''} data-narr="auto"></div>
          <div class="opt-row"><div><b>Reading speed</b><small>The browser's voice</small></div><input type="range" min=".7" max="1.3" step=".05" value="${RES.SCENES.settings.rate}" data-narr="rate"></div>
          <div class="opt-row"><div><b>Reader's voice</b><small>Your own recordings in voices/custom always come first</small></div><select data-narr="voice"><option value="">Best English voice</option>${RES.SCENES.voices().filter(v => /^en/i.test(v.lang)).map(v => `<option${v.name === RES.SCENES.settings.voice ? ' selected' : ''}>${esc(v.name)}</option>`).join('')}</select></div>
        </div>
        <div class="panel-card"><h3>Light</h3>
          <div class="opt-row"><div><b>Bloom</b><small>Lamp-halo and glass-glow</small></div><input type="checkbox" ${opts.bloom ? 'checked' : ''} data-opt="bloom"></div>
          <div class="opt-row"><div><b>Weather</b><small>Leaves, petals, fireflies</small></div><input type="checkbox" ${opts.weather ? 'checked' : ''} data-opt="weather"></div>
          <div class="opt-row"><div><b>Grain</b><small>The paper of the world</small></div><input type="checkbox" ${opts.grain ? 'checked' : ''} data-opt="grain"></div>
          <div class="opt-row"><div><b>Tilt-shift</b><small>Soft focus at the top and foot of the frame; off for slow devices</small></div><input type="checkbox" ${opts.tiltshift !== false ? 'checked' : ''} data-opt="tiltshift"></div>
          <div class="opt-row"><div><b>Rim light</b><small>A warm edge on people and foes in the dark</small></div><input type="checkbox" ${opts.rim !== false ? 'checked' : ''} data-opt="rim"></div>
          <div class="opt-row"><div><b>Render scale</b><small>Higher is softer and sharper</small></div><select data-opt="scale"><option value=".75" ${opts.scale == .75 ? 'selected' : ''}>75%</option><option value="1" ${opts.scale == 1 ? 'selected' : ''}>100%</option><option value="1.25" ${opts.scale == 1.25 ? 'selected' : ''}>125%</option></select></div>
        </div>
      </div>
      <div class="panel-card" style="margin-top:16px"><h3>The Hand</h3><div class="stat-list">${[
        ['Move', 'W A S D / arrows'], ['Interact', 'E'], ['Journal', 'J'], ['Map', 'M'], ['Pack', 'I'],
        ['Skills', 'K'], ['Craft', 'R'], ['Codex', 'L'], ['Menu', 'Esc'], ['Battle command', 'Click or 1–6'], ['Battle back', 'Esc'],
      ].map(([a, b]) => `<span>${a}</span><b>${b}</b>`).join('')}</div></div>`;
  }

  function renderSave() {
    return header('The chronicle', 'Carry it with you', 'Saves live in this browser. A Chronicle Code carries the whole book — skills, pack, quests, flags — to any device.') + `
      <div class="save-grid">
        <div class="panel-card"><h3>This device</h3>
          <p class="hero-bio">Autosave runs every twenty seconds and at lamps. Everything stays in this browser until you export a Chronicle Code.</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn gold small" data-m="save">Save now</button><button class="btn ghost small" data-m="delete">Delete chronicle</button></div>
          <div class="opt-row" style="margin-top:14px"><div><b>Played</b><small>${playtime()}</small></div></div>
        </div>
        <div class="panel-card"><h3>Chronicle Code</h3>
          <p class="hero-bio">A long string of letters. Copy it somewhere safe; paste it into another device to continue the same chronicle.</p>
          <textarea class="chronicle-code" id="save-code" placeholder="Press Export, then copy the code."></textarea>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button class="btn gold small" data-m="export">Export</button><button class="btn small" data-m="import">Import</button><button class="btn ghost small" data-m="copy">Copy</button></div>
        </div>
      </div>`;
  }

  function renderCoop() {
    const net = RES.NET || {};
    const role = net.role ? net.role() : null;
    const code = net.code ? net.code() : null;
    const connected = net.connected ? net.connected() : false;
    return header('Together', 'Play Together', 'One world, two travellers. The host keeps the hour and the quest; each keeps their own pack and their own chronicle.') + `
      <div class="coop-grid">
        <div class="coop-card"><h3>Host a world</h3><p>Keep the Reach. A friend joins with a six-letter code.</p>
          ${role === 'host' ? `<div class="code-box"><span>Read this to your friend</span><strong>${esc((code || '').slice(0, 3) + '-' + (code || '').slice(3))}</strong><button class="mini-copy" data-m="copynetcode">Copy link</button></div><div class="coop-status">${connected ? 'A traveller is here.' : 'Waiting at the gate.'}</div>` : `<button class="btn gold" data-m="coophost">Host</button>`}
        </div>
        <div class="coop-card"><h3>Join a world</h3><p>Bring your own traveller. Your gear and chronicle come home with you.</p>
          <label class="code-entry"><input id="join-code-menu" placeholder="KRT-4MW" maxlength="8" autocomplete="off"><button class="btn" data-m="coopjoin">Join</button></label>
          <div class="coop-device"><label><input type="checkbox" id="same-device-menu"> Two tabs on this device</label><small>No internet; only this browser.</small></div>
        </div>
      </div>
      ${role ? `<button class="btn ghost small" data-m="coopleave">Leave together</button>` : ''}
      <div class="coop-note">Co-op uses a direct peer-to-peer link. The host's world — its hour, weather, quests and battles — is shared. The guest's pack, skills and chronicle stay theirs. In battle, the host calls the commands for the line.</div>`;
  }

  // ---------------------------------------------------------------- menu actions
  function bind() {
    // title
    $('btn-continue').addEventListener('click', continueChronicle);
    $('btn-new').addEventListener('click', newChronicle);
    $('btn-coop').addEventListener('click', () => showCoop('title'));
    $('btn-codex').addEventListener('click', () => openTitleMenu('codex'));
    $('btn-options').addEventListener('click', () => openTitleMenu('options'));
    $('btn-create-back').addEventListener('click', bootTitle);
    $('btn-begin').addEventListener('click', beginChronicle);
    $('menu-close').addEventListener('click', closeMenu);
    $('menu-resume').addEventListener('click', closeMenu);
    $('menu-title').addEventListener('click', () => { closeMenu(); toTitle(); });
    for (const b of el.menuRail.querySelectorAll('[data-tab]')) {
      b.addEventListener('click', () => { sel.tab = b.dataset.tab; renderMenu(); E.audio.ui(); });
    }
    el.menuMain.addEventListener('click', onMenuClick);
    el.menuMain.addEventListener('input', onMenuInput);
    el.menuMain.addEventListener('change', onMenuInput);
    // quickbar: exploration shortcuts
    document.querySelectorAll('#quickbar .slot').forEach((b, i) => {
      b.addEventListener('click', () => openMenu(['map', 'journal', 'inventory', 'skills', 'craft'][i] || 'character'));
    });
    // dialogue
    $('dlg-close').addEventListener('click', () => RES.GAME.endDialogue());
    $('dlg-text').addEventListener('click', () => { const n = dialogueNode; if (n && !(RES.GAME.availableChoices(n).length)) RES.GAME.advance(); });
    $('dlg-hint').addEventListener('click', () => { const n = dialogueNode; if (n && !(RES.GAME.availableChoices(n).length)) RES.GAME.advance(); });
    // death/ending
    $('btn-wake').addEventListener('click', () => { RES.GAME.wake(); });
    $('btn-death-title').addEventListener('click', toTitle);
    $('btn-end-continue').addEventListener('click', endContinue);
    $('btn-end-title').addEventListener('click', toTitle);
    // coop lobby (title)
    $('coop-host').addEventListener('click', doHost);
    $('coop-join').addEventListener('click', () => doJoin($('join-code')));
    $('coop-back').addEventListener('click', () => { hideCoop(); if (G.player && G.mode !== 'title') openMenu('coop'); else bootTitle(); });
    $('copy-code').addEventListener('click', () => { const c = $('host-code').textContent.replace(/-/g, ''); copyText(c && joinLink(c), 'Join link copied. Your friend can open it, or type the code.'); });
    $('q-toggle').addEventListener('click', () => openMenu('journal'));
    $('minimap-wrap').addEventListener('click', () => openMenu('map'));
    // input
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearMove);
    window.addEventListener('mousemove', onMouseMove);
    el.canvas.addEventListener('pointerdown', onCanvasDown);
    el.canvas.addEventListener('contextmenu', e => e.preventDefault());
    window.addEventListener('pointerdown', () => { try { E.audio.init(); E.audio.resume(); } catch (e) { /* no audio */ } }, { once: true });
    // touch
    setupTouchStick();
    document.querySelectorAll('#touch [data-act]').forEach(b => {
      b.addEventListener('click', () => {
        const a = b.dataset.act;
        if (a === 'attack') { if (G.mode === 'play') RES.GAME.interact(); }
        else if (a === 'song') openMenu('inventory');
        else if (a === 'dodge') openMenu('map');
        else if (a === 'interact') { if (G.mode === 'play') RES.GAME.interact(); }
        else if (a === 'lock') openMenu('journal');
        else if (a === 'menu') openMenu(sel.tab || 'character');
      });
    });
    const touchLabels = { attack: 'Use', dodge: 'Map', song: 'Pack', interact: 'Speak', lock: 'Quest', menu: 'Menu' };
    document.querySelectorAll('#touch [data-act]').forEach(b => { if (touchLabels[b.dataset.act]) b.textContent = touchLabels[b.dataset.act]; });
  }

  function onMenuClick(e) {
    const b = e.target.closest('[data-m]'); if (!b) return;
    const act = b.dataset.m, id = b.dataset.id;
    if (act === 'item') { sel.item = id; sel.sap = false; renderMenu(); E.audio.ui(); }
    else if (act === 'sell') { RES.GAME.sellItem(id); renderMenu(); }
    else if (act === 'partytoggle') { RES.GAME.toggleActive(id); renderMenu(); }
    else if (act === 'buy') { if (RES.GAME.buyItem(id, +b.dataset.price)) sel.item = id; renderMenu(); }
    else if (act === 'sap') { RES.GAME.resolveSap(id === 'burn' ? 'burn' : 'give'); }
    else if (act === 'recipe') { sel.recipe = id; renderMenu(); E.audio.ui(); }
    else if (act === 'use') { RES.GAME.useItem(id); renderMenu(); }
    else if (act === 'equip') { RES.GAME.equipItem(id); renderMenu(); }
    else if (act === 'learn') { if (RES.GAME.learnSkill(id)) renderMenu(); }
    else if (act === 'craft') { if (RES.GAME.craft(id)) renderMenu(); }
    else if (act === 'mapzone') { sel.mapZone = id; renderMenu(); }
    else if (act === 'save') { saveIfPossible(); toast('Chronicle saved.', 'good'); }
    else if (act === 'export') {
      const code = RES.GAME.exportCode();
      const t = $('save-code'); if (t) t.value = code;
      toast(code ? 'Chronicle Code written. Copy it somewhere safe.' : 'Could not write the code.', code ? 'good' : 'bad');
    }
    else if (act === 'import') {
      const t = $('save-code');
      if (!t || !t.value.trim()) { toast('Paste a Chronicle Code first.', 'bad'); return; }
      if (RES.GAME.importCode(t.value)) { toast('Chronicle restored.', 'good'); closeMenu(); startPlay(); }
      else toast('That code does not open a chronicle.', 'bad');
    }
    else if (act === 'copy') { copyText($('save-code') ? $('save-code').value : '', 'Code copied.'); }
    else if (act === 'delete') { if (confirm('Delete this chronicle on this device? Export a Chronicle Code first if you want to keep it.')) { RES.GAME.deleteSave(); toast('Chronicle deleted.', 'bad'); closeMenu(); bootTitle(); } }
    else if (act === 'coophost') { doHost(); setTimeout(() => { if (G.mode === 'menu') renderMenu(); }, 700); }
    else if (act === 'coopjoin') { doJoin($('join-code-menu')); setTimeout(() => { if (G.mode === 'menu') renderMenu(); }, 700); }
    else if (act === 'coopleave') { if (RES.NET) RES.NET.leave(); renderMenu(); }
    else if (act === 'copynetcode') { if (RES.NET && RES.NET.code()) copyText(joinLink(RES.NET.code()), 'Join link copied. Your friend can open it, or type the code.'); }
  }

  function onMenuInput(e) {
    const t = e.target;
    if (t.dataset && t.dataset.m === 'partyauto') { RES.GAME.ensureParty().auto = !!t.checked; RES.GAME.save(); return; }
    if (t.dataset && t.dataset.narr) {
      const N = RES.SCENES.settings, k = t.dataset.narr;
      N[k] = t.type === 'checkbox' ? t.checked : t.type === 'range' ? parseFloat(t.value) : t.value;
      RES.SCENES.saveSettings(); return;
    }
    if (!t.dataset || !t.dataset.opt) return;
    const k = t.dataset.opt;
    let v;
    if (t.type === 'checkbox') v = t.checked;
    else if (t.type === 'range') v = parseFloat(t.value);
    else if (k === 'scale') v = parseFloat(t.value);
    else v = t.value;
    opts[k] = v;
    saveOptions(); applyOptions();
  }

  function saveIfPossible() {
    try { RES.GAME.save(); } catch (e) { /* battle or blocked */ }
  }

  async function copyText(text, ok) {
    if (!text) { toast('Nothing to copy.', 'bad'); return; }
    try { await navigator.clipboard.writeText(text); toast(ok || 'Copied.', 'good'); }
    catch (e) {
      const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); toast(ok || 'Copied.', 'good'); } catch (e2) { toast('Copy it by hand from the box.', 'voice'); }
      t.remove();
    }
  }

  // ---------------------------------------------------------------- co-op
  function showCoop(from) {
    showOnly('coop');
    el.hud.classList.add('hidden');
    G.mode = 'coop';
    const back = $('coop-back'); if (back) back.textContent = from === 'menu' ? 'Back to the chronicle' : 'Back';
    $('coop').dataset.from = from || 'title';
    if (from === 'menu') { /* menu is hidden; return goes back to menu */ }
  }
  function hideCoop() {
    if ($('coop').dataset.from === 'menu' && G.player) { G.mode = 'menu'; showOnly('menu'); renderMenu(); }
    else bootTitle();
  }
  async function doHost() {
    if (!G.player) { toast('Begin a chronicle first, then host.', 'bad'); return; }
    if (!RES.NET) { toast('The together-link is not loaded.', 'bad'); return; }
    const same = ($('same-device') && $('same-device').checked) || ($('same-device-menu') && $('same-device-menu').checked);
    const status = $('host-status'); if (status) status.textContent = 'Opening the gate…';
    try {
      const res = await RES.NET.host({ transport: same ? 'bc' : 'peer' });
      const box = $('host-code-box'); if (box) box.classList.remove('hidden');
      const code = $('host-code'); if (code) code.textContent = (res.code || '').slice(0, 3) + '-' + (res.code || '').slice(3);
      if (status) status.textContent = 'Waiting at the gate. Keep this page open.';
      toast('Hosting. Read the code to your friend.', 'good');
      if (G.mode === 'menu') renderMenu();
    } catch (e) {
      if (status) status.textContent = 'The gate would not open. ' + (e && e.message ? e.message : '');
      toast('Could not host: ' + (e && e.message ? e.message : 'transport'), 'bad');
    }
  }
  async function doJoin(input) {
    if (!RES.NET) { toast('The together-link is not loaded.', 'bad'); return; }
    const box = input || $('join-code');
    const code = box ? box.value : '';
    const same = ($('same-device') && $('same-device').checked) || ($('same-device-menu') && $('same-device-menu').checked);
    const status = $('join-status'); if (status) status.textContent = 'Knocking…';
    if (!G.player) RES.GAME.newGame('Guest', 'blade', {}, '#2f5a4a');
    try {
      await RES.NET.join(code, { transport: same ? 'bc' : 'peer' });
      if (status) status.textContent = 'Through the gate.';
      toast('You are through the gate.', 'good');
      el.coop.classList.add('hidden'); startPlay();
    } catch (e) {
      if (status) status.textContent = 'No answer. ' + (e && e.message ? e.message : '');
      toast('Could not join: ' + (e && e.message ? e.message : 'transport'), 'bad');
    }
  }

  // ---------------------------------------------------------------- death / ending
  function death() {
    el.hud.classList.add('hidden');
    el.touch.classList.add('hidden');
    showOnly('death');
    el.deathTitle.textContent = 'You have been found.';
    el.deathText.textContent = 'The line breaks. The dark comes in like water. Somewhere a note is still sounding.';
    G.mode = 'dead';
  }
  function ending(end, key) {
    el.hud.classList.add('hidden'); el.touch.classList.add('hidden');
    showOnly('ending');
    G.mode = 'ending';
    el.endKicker.textContent = end.kicker || 'Chronicle I';
    el.endTitle.textContent = end.title || 'The Bore Is Broken';
    el.endText.innerHTML = (end.paras || []).map(p => '<p>' + p + '</p>').join('');
    const done = Object.keys(G.quests).filter(k => G.quests[k].done).length;
    el.endStats.innerHTML = `
      <div><b>${G.player.level}</b><span>Level</span></div>
      <div><b>${G.meta.kills || 0}</b><span>Cacophony ended</span></div>
      <div><b>${done}</b><span>Promises kept</span></div>
      <div><b>${playtime()}</b><span>In the Reach</span></div>`;
    document.body.classList.add('cinema');
    fade(false);
  }
  function cinema(on) { document.body.classList.toggle('cinema', !!on); }

  // The field boss bar. The game calls boss(enemy) while a boss is up and boss(null) when it is gone.
  function boss(en) {
    if (!el.bossbar) return;
    if (!en || en.dead) { el.bossbar.classList.add('hidden'); return; }
    el.bossbar.classList.remove('hidden');
    if (el.bossName) el.bossName.textContent = en.name || 'The Wearer';
    const w = pct(Math.max(0, en.hp), en.maxHp) + '%';
    if (el.bossFill) el.bossFill.style.width = w;
    if (el.bossDelay) el.bossDelay.style.width = w;
  }
  function closeSongs() { if (el.songWheel) el.songWheel.classList.add('hidden'); }

  // Rooke's List: the Pack's "Decide" button asks what to do with it.
  function sapChoice() {
    if (!G.player || !RES.GAME.hasItem('sap_list')) return;
    sel.item = 'sap_list'; sel.sap = true;
    if (G.mode === 'menu' && sel.tab === 'inventory') renderMenu(); else openMenu('inventory');
  }
  function closeSap() {
    sel.sap = false;
    if (G.mode === 'menu') renderMenu();
  }
  function endContinue() {
    el.ending.classList.add('hidden');
    document.body.classList.remove('cinema');
    G.mode = 'play';
    el.hud.classList.remove('hidden');
    if (isTouch()) el.touch.classList.remove('hidden');
    E.cameraTo(G.player.x, G.player.y - 30, 1.05);
    toast('The Reach goes on. Walk it.', 'voice');
    saveIfPossible();
  }

  // ---------------------------------------------------------------- battle UI
  function buildBattleUI() {
    battleUI = document.createElement('div');
    battleUI.id = 'battle-ui';
    battleUI.className = 'hidden';
    battleUI.innerHTML = `
      <div class="bt-top">
        <div class="bt-log" id="bt-log"></div>
        <div class="bt-centre"><div class="bt-round" id="bt-round">ROUND 1</div><div class="bt-order" id="bt-order"></div></div>
        <div class="bt-boss hidden" id="bt-boss"><span>The Wearer</span><div class="bt-boss-track"><i id="bt-boss-fill"></i></div><em id="bt-boss-note"></em></div>
      </div>
      <div class="bt-targets" id="bt-targets"></div>
      <div class="bt-bottom">
        <div class="bt-party" id="bt-party"></div>
        <div class="bt-cmd" id="bt-cmd"></div>
      </div>
      <div class="bt-banner hidden" id="bt-banner"><span id="bt-banner-k"></span><b id="bt-banner-t"></b></div>
      <div class="bt-result hidden" id="bt-result"></div>`;
    el.stage.appendChild(battleUI);
    battleEls = {
      root: battleUI, log: $('bt-log'), round: $('bt-round'), order: $('bt-order'), targets: $('bt-targets'),
      party: $('bt-party'), cmd: $('bt-cmd'), banner: $('bt-banner'), bannerK: $('bt-banner-k'), bannerT: $('bt-banner-t'),
      result: $('bt-result'), boss: $('bt-boss'), bossFill: $('bt-boss-fill'), bossNote: $('bt-boss-note'),
    };
    battleUI.addEventListener('click', e => {
      const b = e.target.closest('[data-b]'); if (!b) return;
      const v = b.dataset.b;
      if (v === 'back') { RES.GAME.battleBack(); return; }
      if (v.indexOf('cmd:') === 0) { RES.GAME.battleCommand(v.slice(4)); return; }
      if (v.indexOf('song:') === 0) { RES.GAME.battleSong(v.slice(5)); return; }
      if (v.indexOf('item:') === 0) { RES.GAME.battleItem(v.slice(5)); return; }
      if (v.indexOf('target:') === 0) { RES.GAME.battleTarget(v.slice(7)); return; }
      if (v.indexOf('boost:') === 0) { RES.GAME.battleBoost(parseInt(v.slice(6), 10)); return; }
    });
  }

  function battleStart(b) {
    if (!battleUI) return;
    showOnly(null);
    el.hud.classList.add('hidden');
    el.touch.classList.add('hidden');
    document.body.classList.add('in-battle');
    battleUI.classList.remove('hidden');
    battleEls.result.classList.add('hidden');
    battleEls.banner.classList.remove('hidden');
    battleEls.bannerK.textContent = b.boss ? 'The Root-vault' : 'Cacophony';
    // one line, not a roll-call: the turn strip already names every foe
    battleEls.bannerT.textContent = b.boss ? 'THE WEARER' : b.foes.length === 1 ? b.foes[0].name : b.foes[0].name + ' and ' + (b.foes.length - 1) + ' more';
    battleEls.banner.style.animation = 'none'; void battleEls.banner.offsetWidth; battleEls.banner.style.animation = '';
    setTimeout(() => battleEls.banner.classList.add('hidden'), 2200);
    battleEls.cmd.classList.remove('hidden');
    battleEls.cmd.innerHTML = '<div class="bt-wait">The line is drawn. Listen for the beat.</div>';
    renderBattle();
    E.audio.resume();
  }

  function battleRefresh() {
    if (!G.battle) return;
    renderBattle();
    const b = G.battle;
    if (b.phase === 'command' && b.active) {
      if (b.pending) renderBattlePending(b); else battleCommand(b.active);
    } else if (b.phase !== 'victory' && b.phase !== 'defeat') {
      if (battleEls.targets) battleEls.targets.innerHTML = '';
      if (battleEls.cmd) battleEls.cmd.innerHTML = '<div class="bt-wait">' + esc(b.notice || 'The line moves.') + '</div>';
    }
  }

  function battleTargeting() {
    const b = G.battle;
    if (b && b.pending && b.phase === 'command') renderBattlePending(b);
  }

  function renderBattle() {
    const b = G.battle; if (!b) return;
    if (battleEls.round) battleEls.round.textContent = 'ROUND ' + b.round;
    if (battleEls.order) {
      const q = b.queue || [], cur = b.active;
      battleEls.order.innerHTML = q.map((c, i) => `<span class="bt-o ${c === cur ? 'on' : ''} ${c.side === 'enemy' ? 'foe' : ''} ${!c.alive ? 'down' : ''}">${esc(orderName(c))}</span>`).join('<i>›</i>');
    }
    if (battleEls.log) battleEls.log.innerHTML = b.log.slice(-4).map(l => `<div>${esc(l)}</div>`).join('');
    if (battleEls.party) {
      battleEls.party.innerHTML = b.party.map(c => {
        const portrait = c.isPlayer ? playerPortrait : 'img/p_' + ((C.PARTY && C.PARTY[c.memberId] && C.PARTY[c.memberId].portrait) || c.memberId || 'kaelen') + '.jpg';
        return `<div class="bt-card ${c === b.active ? 'on' : ''} ${!c.alive ? 'down' : ''}" data-b-targetcard="${c.id}">
          <div class="bt-face" style="background-image:url(${portrait})"></div>
          <div class="bt-cardbody"><b>${esc(c.name)}</b><span>${c.alive ? Math.ceil(c.hp) + ' / ' + c.maxHp : 'Down'}</span>
            <div class="bt-hp"><i style="width:${pct(c.hp, c.maxHp)}%"></i></div>
            <div class="bt-vo"><i style="width:${pct(c.voice, c.maxVoice)}%"></i></div>
            <div class="bt-breath" title="Breath">${[0, 1, 2, 3, 4].map(i => `<i class="${i < (c.breath || 0) ? 'on' : ''}"></i>`).join('')}</div></div>
        </div>`;
      }).join('');
    }
    const boss = b.foes.find(f => f.boss);
    if (battleEls.boss) {
      battleEls.boss.classList.toggle('hidden', !boss);
      if (boss) {
        battleEls.bossFill.style.width = pct(boss.hp, boss.maxHp) + '%';
        battleEls.bossNote.textContent = boss.phase2 ? 'it has found its chorus' : 'it has been practising your voice';
      }
    }
  }

  function cmdButtons(items) {
    return `<div class="bt-actions">${items.map(x => `<button class="bt-btn ${x.cls || ''}" data-b="${x.b}" ${x.disabled ? 'disabled' : ''}><b>${esc(x.k)}</b><span>${esc(x.t)}</span></button>`).join('')}</div>`;
  }

  function battleCommand(active) {
    const b = G.battle; if (!b || !battleEls.cmd) return;
    const hasItems = Object.keys(G.inv).some(id => RES.GAME.battleUsable(id) && G.inv[id] > 0);
    let buttons = [{ b: 'cmd:attack', k: 'Attack', t: 'Strike one foe' }];
    if (active.songs && active.songs.length) buttons.push({ b: 'cmd:song', k: 'Song', t: 'Voice of the Narrow' });
    if (active.ability) buttons.push({ b: 'cmd:ability', k: 'Ability', t: active.abilityName || (active.ability === 'tending_chorus' ? 'Mend the line' : 'A heavier art') });
    if (hasItems) buttons.push({ b: 'cmd:item', k: 'Item', t: 'From the pack' });
    buttons.push({ b: 'cmd:guard', k: 'Guard', t: 'Take less; recover voice' });
    buttons.push({ b: 'cmd:flee', k: 'Flee', t: b.boss ? 'No way out' : 'Break away', disabled: !!b.boss });
    battleEls.cmd.innerHTML = `<div class="bt-who"><b>${esc(active.name)}</b><span>${active.isPlayer ? 'your command' : 'companion'}</span></div>${breathRow(active)}${cmdButtons(buttons)}<div class="bt-foot">${esc(b.notice || 'Choose an action.')} <em>1–6 · B breath</em></div>`;
  }

  // Breath: spend up to three on the next action (more blows, a deeper song, a stronger art)
  function breathRow(a) {
    const b = G.battle, boost = b.boost || 0, have = a.breath || 0;
    const pips = [0, 1, 2, 3, 4].map(i => `<i class="${i < boost ? 'spend' : i < have ? 'on' : ''}"></i>`).join('');
    return `<div class="bt-breath-row"><span>Breath</span><div class="bt-breath big">${pips}</div>
      <button class="bt-mini" data-b="boost:-1" ${boost <= 0 ? 'disabled' : ''} aria-label="Spend less Breath">−</button>
      <b>${boost ? 'spend ' + boost : 'hold'}</b>
      <button class="bt-mini" data-b="boost:1" ${boost >= Math.min(3, have) ? 'disabled' : ''} aria-label="Spend more Breath">+</button></div>`;
  }

  function battleSongMenu() {
    const b = G.battle, a = b.active;
    battleEls.cmd.innerHTML = `<div class="bt-who"><b>${esc(a.name)}</b><span>songs · ${Math.floor(a.voice)} voice</span></div>
      <div class="bt-list">${a.songs.map((id, i) => {
        const s = RES.GAME.SONGS[id]; const cost = RES.GAME.songCost(a, s);
        return `<button class="bt-row" data-b="song:${id}" ${a.voice < cost ? 'disabled' : ''}><b>${i + 1}</b><span>${esc(s.name)}<em>${esc(s.desc)}</em></span><i>${cost}</i></button>`;
      }).join('')}</div><div class="bt-foot"><button class="bt-back" data-b="back">← Back</button></div>`;
  }

  function battleItemMenu() {
    const b = G.battle;
    const ids = Object.keys(G.inv).filter(id => RES.GAME.battleUsable(id) && G.inv[id] > 0);
    battleEls.cmd.innerHTML = `<div class="bt-who"><b>${esc(b.active.name)}</b><span>the pack</span></div>
      <div class="bt-list">${ids.length ? ids.map((id, i) => { const it = RES.GAME.item(id); return `<button class="bt-row" data-b="item:${id}"><b>${i + 1}</b><span>${esc(it.name)}<em>${it.heal ? 'Heals ' + it.heal : it.voice ? 'Restores ' + it.voice + ' voice' : 'Glass at one foe; breaks hounds'}</em></span><i>${G.inv[id]}</i></button>`; }).join('') : '<div class="bt-wait">Nothing in the pack that will help here.</div>'}</div><div class="bt-foot"><button class="bt-back" data-b="back">← Back</button></div>`;
  }

  function renderBattlePending(b) {
    const kind = b.pending.kind;
    let list = [];
    if (kind === 'item' && b.pending.id !== 'pellets') {
      const it = RES.GAME.item(b.pending.id);
      list = b.party.filter(c => it.heal ? true : c.alive);
    } else list = b.foes.filter(f => f.alive);
    battleEls.cmd.innerHTML = `<div class="bt-who"><b>${esc(b.active.name)}</b><span>${esc(b.notice || 'Choose a target')}</span></div>
      <div class="bt-list">${list.map((c, i) => `<button class="bt-row" data-b="target:${c.id}"><b>${i + 1}</b><span>${esc(c.name)}<em>${c.side === 'enemy' ? 'foe' : 'ally'} · ${Math.ceil(c.hp)} / ${c.maxHp}</em></span><i>${c.side === 'enemy' ? '⌖' : '+'}</i></button>`).join('')}</div>
      <div class="bt-foot"><button class="bt-back" data-b="back">← Back</button></div>`;
    renderTargetMarkers(b, kind, list);
  }

  function renderTargetMarkers(b, kind, list) {
    if (!battleEls.targets) return;
    battleEls.targets.innerHTML = list.map(c => `<button class="bt-tgt" data-b="target:${c.id}" data-cid="${c.id}">
      <span>${esc(c.name)}</span><div class="bt-tgt-hp"><i data-hp="${c.id}" style="width:${pct(c.hp, c.maxHp)}%"></i></div><em>${c.side === 'enemy' ? 'target' : 'receive'}</em></button>`).join('');
    positionTargetMarkers();
  }

  function positionTargetMarkers() {
    const b = G.battle; if (!b || !battleEls.targets) return;
    const v = E.view, cam = E.cam, cv = el.canvas, r = cv.getBoundingClientRect();
    for (const node of battleEls.targets.querySelectorAll('[data-cid]')) {
      const c = b.all.find(x => x.id === node.dataset.cid); if (!c) continue;
      const sx = (c.pos.x - cam.x) * v.scale * cam.zoom + r.width / 2;
      const sy = (c.pos.y - (c.height || 90) * .92 - 20 - cam.y) * v.scale * cam.zoom + r.height / 2;
      node.style.left = clamp(sx, 80, r.width - 80) + 'px';
      node.style.top = clamp(sy, 110, r.height - 220) + 'px';
    }
  }

  function battleTick() {
    const b = G.battle;
    if (!b) { if (battleUI && !battleUI.classList.contains('hidden')) battleEnd(); return; }
    if (!battleUI || battleUI.classList.contains('hidden')) battleStart(b);
    if (b.pending) positionTargetMarkers();
    battleT += 1 / 60;
    if (battleT > .18) {
      battleT = 0;
      // keep bars/log/order live, but do not rebuild the command strip mid-click
      renderBattle();
    }
  }

  function battleVictory(result) {
    if (!battleEls.result) return;
    if (battleEls.cmd) battleEls.cmd.classList.add('hidden');
    if (battleEls.boss) battleEls.boss.classList.add('hidden');
    battleEls.result.classList.remove('hidden');
    const loot = Object.keys(result.loot || {}).map(id => esc(RES.GAME.item(id).name) + ' ×' + result.loot[id]).join(', ');
    battleEls.result.innerHTML = `<span class="eyebrow">The line holds</span><h2>Victory</h2>
      <div class="bt-rewards"><div><b>${result.xp}</b><span>experience</span></div><div><b>${result.gold}</b><span>sovereigns</span></div><div><b>${result.kill}</b><span>ended</span></div></div>
      ${loot ? `<p>${loot}</p>` : ''}<p class="map-hint">The Reach goes quiet around you.</p>`;
    battleEls.cmd.innerHTML = '<div class="bt-wait">The line is quiet.</div>';
  }
  function battleDefeat() {
    if (!battleEls.result) return;
    if (battleEls.cmd) battleEls.cmd.classList.add('hidden');
    if (battleEls.boss) battleEls.boss.classList.add('hidden');
    battleEls.result.classList.remove('hidden');
    battleEls.result.innerHTML = `<span class="eyebrow">The Narrow broke</span><h2>Fallen</h2><p>Somewhere a note is still sounding.</p>`;
    battleEls.cmd.innerHTML = '';
  }
  // A short name for the turn-order strip: first names for people, the creature for the bestiary
  // ("The Wearer" is "Wearer", not "The"; "Catalogue Proctor" is "Proctor").
  function orderName(c) {
    const name = String(c.name || '').replace(/^(the|a|an)\s+/i, '');
    const def = c.side === 'enemy' && RES.CONTENT.ENEMIES[c.type];
    const words = name.split(/\s+/);
    return def && c.name === def.name ? words[words.length - 1] : words[0];
  }
  function battleEnd() {
    if (battleUI) battleUI.classList.add('hidden');
    document.body.classList.remove('in-battle');
    if (battleEls.result) battleEls.result.classList.add('hidden');
    if (G.mode === 'play' && !G.battle) { el.hud.classList.remove('hidden'); if (isTouch()) el.touch.classList.remove('hidden'); }
    refreshHUD();
  }

  // ---------------------------------------------------------------- input
  const MOVE_KEYS = { w: 'up', a: 'left', s: 'down', d: 'right', arrowup: 'up', arrowleft: 'left', arrowdown: 'down', arrowright: 'right' };
  function onKeyDown(e) {
    const tag = (e.target && e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target && e.target.isContentEditable)) return;
    const k = (e.key || '').toLowerCase();
    try { E.audio.init(); E.audio.resume(); } catch (err) { /* no audio */ }
    if (G.mode === 'dialogue') {
      if (k === 'escape') { e.preventDefault(); RES.GAME.endDialogue(); return; }
      if (/^[1-9]$/.test(k) && dialogueNode && RES.GAME.availableChoices(dialogueNode).length) { e.preventDefault(); RES.GAME.choose(parseInt(k, 10) - 1); return; }
      if (k === ' ' || k === 'enter') {
        e.preventDefault();
        const n = dialogueNode;
        if (n && RES.GAME.availableChoices(n).length) RES.GAME.choose(0);
        else RES.GAME.advance();
        return;
      }
      return;
    }
    if (G.mode === 'battle') {
      if (k === 'escape') { e.preventDefault(); RES.GAME.battleBack(); return; }
      if (k === 'b') { e.preventDefault(); RES.GAME.battleBoost('cycle'); return; }
      if (/^[1-9]$/.test(k)) {
        e.preventDefault();
        const idx = parseInt(k, 10) - 1;
        const nodes = battleEls.cmd ? battleEls.cmd.querySelectorAll('[data-b]:not([data-b="back"])') : [];
        const targs = battleEls.targets ? battleEls.targets.querySelectorAll('[data-b]') : [];
        const all = Array.from(nodes).concat(Array.from(targs));
        if (all[idx]) all[idx].click();
      }
      return;
    }
    if (G.mode === 'menu') {
      if (k === 'escape') { e.preventDefault(); closeMenu(); return; }
      if (k === 'm' && !sel.titleView) { e.preventDefault(); sel.tab = 'map'; renderMenu(); return; }
      return;
    }
    if (G.mode === 'dead') { if (k === 'escape') { e.preventDefault(); toTitle(); } return; }
    if (G.mode === 'ending') { if (k === 'escape') { e.preventDefault(); endContinue(); } return; }
    if (G.mode !== 'play') return;
    const mv = MOVE_KEYS[k];
    if (mv) { G.input[mv] = true; e.preventDefault(); return; }
    if (k === 'e') { e.preventDefault(); RES.GAME.interact(); return; }
    if (k === 'm') { e.preventDefault(); openMenu('map'); return; }
    if (k === 'j') { e.preventDefault(); openMenu('journal'); return; }
    if (k === 'i') { e.preventDefault(); openMenu('inventory'); return; }
    if (k === 'g') { e.preventDefault(); openMenu('party'); return; }
    if (k === 'c') { e.preventDefault(); openMenu('character'); return; }
    if (k === 'k') { e.preventDefault(); openMenu('skills'); return; }
    if (k === 'r') { e.preventDefault(); openMenu('craft'); return; }
    if (k === 'l') { e.preventDefault(); openMenu('codex'); return; }
    if (k === 'p') { e.preventDefault(); openMenu('coop'); return; }
    if (k === 'o') { e.preventDefault(); openMenu('options'); return; }
    if (k === 'escape') { e.preventDefault(); openMenu(sel.tab || 'character'); return; }
    if (k === 'q') { e.preventDefault(); toast('Songs are sung in the turn-based line. A battle begins when the Cacophony reaches you.', 'voice'); return; }
    if (k === 'f') { RES.GAME.companionCommand('follow'); return; }
    if (k === 'x') { RES.GAME.companionCommand('ability'); return; }
    if (k === '1') { RES.GAME.useItem('tonic'); return; }
    if (k === '2') { RES.GAME.useItem('honey'); return; }
    if (k === 'tab') e.preventDefault();
  }
  function onKeyUp(e) {
    const mv = MOVE_KEYS[(e.key || '').toLowerCase()];
    if (mv) G.input[mv] = false;
  }
  function clearMove() { G.input.up = G.input.down = G.input.left = G.input.right = false; }

  function onMouseMove(e) {
    const v = E.view, cam = E.cam;
    if (!v || !cam) return;
    const r = el.canvas.getBoundingClientRect();
    G.input.aimX = cam.x + (e.clientX - r.left - r.width / 2) / (v.scale * v.zoom);
    G.input.aimY = cam.y + (e.clientY - r.top - r.height / 2) / (v.scale * v.zoom);
    G.mouseWorld.x = G.input.aimX; G.mouseWorld.y = G.input.aimY;
  }

  function onCanvasDown(e) {
    try { E.audio.init(); E.audio.resume(); } catch (err) { /* no audio */ }
    if (e.button === 2) e.preventDefault();
    if (G.mode === 'play' && e.pointerType === 'touch') {
      const t = RES.GAME.interactTarget();
      if (t) RES.GAME.interact();
    }
  }

  function setupTouchStick() {
    const base = $('stick-base'), knob = $('stick-knob');
    if (!base || !knob) return;
    let id = null, cx = 0, cy = 0;
    const set = (dx, dy) => {
      const l = Math.hypot(dx, dy) || 1, r = 38;
      const x = clamp(dx, -r, r), y = clamp(dy, -r, r);
      knob.style.transform = 'translate(calc(-50% + ' + x + 'px), calc(-50% + ' + y + 'px))';
      G.input.left = x < -10; G.input.right = x > 10; G.input.up = y < -10; G.input.down = y > 10;
    };
    base.addEventListener('pointerdown', e => { id = e.pointerId; const r = base.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; set(e.clientX - cx, e.clientY - cy); base.setPointerCapture(id); e.preventDefault(); });
    base.addEventListener('pointermove', e => { if (e.pointerId !== id) return; set(e.clientX - cx, e.clientY - cy); e.preventDefault(); });
    const end = e => { if (e.pointerId !== id) return; id = null; clearMove(); knob.style.transform = ''; };
    base.addEventListener('pointerup', end); base.addEventListener('pointercancel', end);
  }

  // ---------------------------------------------------------------- tick
  function tick(dt) {
    if (G.mode === 'battle') battleTick();
    hudT += dt; promptT += dt; miniT += dt;
    if (hudT > .14) {
      hudT = 0;
      if (G.mode === 'play' || G.mode === 'battle') refreshHUD();
      tickCoop();
      drawNarrow();
    }
    if (promptT > .1) { promptT = 0; tickPrompt(); }
    if (miniT > .22) {
      miniT = 0;
      if ((G.mode === 'play' || G.mode === 'menu') && el.mini) drawMini();
      if (G.mode === 'play') drawCompass();
    }
    // lock-on is not a thing in the command line
    if (el.lock) el.lock.classList.add('hidden');
  }

  // ---------------------------------------------------------------- test surface
  function debug() {
    return {
      mode: G.mode, tab: sel.tab, battle: G.battle ? { phase: G.battle.phase, round: G.battle.round, active: G.battle.active && G.battle.active.name, party: G.battle.party.length, foes: G.battle.foes.length } : null,
      player: G.player ? { x: G.player.x | 0, y: G.player.y | 0, hp: G.player.hp, level: G.player.level } : null,
    };
  }

  return {
    init, ready, progress, bootTitle, startPlay, newChronicle, continueChronicle, toTitle,
    refreshHUD, toast, ambient, area, openMenu, closeMenu, renderMenu, fade,
    openDialogue, closeDialogue, death, ending,
    boss, closeSongs, sapChoice, closeSap, openTrade,
    battleStart, battleRefresh, battleCommand, battleSongMenu, battleItemMenu, battleTargeting, battleVictory, battleDefeat, battleEnd,
    tick, debug, showCoop, doHost, doJoin, cinema,
    get options() { return opts; },
  };
})();
