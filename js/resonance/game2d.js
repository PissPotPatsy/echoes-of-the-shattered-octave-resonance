// ============================================================
//  game2d.js — the chronicle itself.
//
//  Real-time combat (light combo, heavy, guard/parry, dodge, songs),
//  companion AI, enemy wind-ups and telegraphs, the Narrow, quests,
//  branching dialogue, crafting, skill paths, saves and co-op hooks.
// ============================================================
'use strict';

RES.GAME = (function () {
  const C = RES.CONTENT, W = RES.WORLD, E = RES.ENGINE, S = RES.SPRITES, P = RES.PAINT;
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const rand = (a, b) => a + Math.random() * (b - a);
  const SAVE_KEY = 'octave.resonance.save.v1';
  const DAY = 720;                       // seconds for a whole day
  let idc = 0;

  const G = {
    mode: 'title', prevMode: 'title', zoneKey: 'oakhaven', zone: null,
    player: null, name: 'Wren', callingId: 'blade', look: {},
    world: { tod: .70, day: 1, night: .30, weather: 'clear', taken: {}, cleared: {} },
    npcs: [], crowd: [], enemies: [], companion: null, companionMode: 'follow',
    projectiles: [], telegraphs: [], decals: [], activeLights: [], floaters: [],
    flags: {}, quests: {}, affinity: {}, unlocked: [], inv: {}, equip: {},
    meta: { playtime: 0, kills: 0, deaths: 0 }, lastLamp: { zone: 'oakhaven', x: 1500, y: 1140 },
    dialogue: null, hitstop: 0, castLock: 0, fade: 0, boss: null, bossActive: false, bossBar: false,
    input: { up: false, down: false, left: false, right: false, aimX: 1500, aimY: 1200, attack: false, heavy: false, guard: false, dodge: false, lock: false },
    inputPrev: {}, aim: { x: 1, y: 0 }, mouseWorld: { x: 1500, y: 1200 },
    cameraFocus: null, titleTimer: 0, net: { role: null, connected: false, code: null, status: '', transport: null, guest: null, host: null, snap: null },
    tutorial: 0, shopOpen: false, pendingFinale: 0, paused: false, version: 1,
    battle: null, encounterCd: 2, battleVictoryT: 0, battleIntro: 0,
  };

  // ---------------------------------------------------------------- helpers
  function toast(t, cls) { if (RES.UI && RES.UI.toast) RES.UI.toast(t, cls); }
  function sfx(name, a, b) { try { if (E.audio[name]) E.audio[name](a, b); } catch (e) { /* audio is optional */ } }
  function xpNeed(lvl) { return 60 + (lvl - 1) * 42; }
  function item(id) { return C.ITEMS[id] || { name: id, kind: 'mat', icon: 'gear', desc: '' }; }
  function hasItem(id, n) { return (G.inv[id] || 0) >= (n || 1); }
  function giveItem(id, n) {
    n = n || 1;
    if (id === 'sovereigns') { G.player.gold += n; return; }
    G.inv[id] = (G.inv[id] || 0) + n;
    toast(item(id).name + (n > 1 ? ' ×' + n : ''), 'gold');
    sfx('pickup');
  }
  function takeItem(id, n) {
    n = n || 1; G.inv[id] = Math.max(0, (G.inv[id] || 0) - n);
    if (!G.inv[id]) delete G.inv[id];
  }
  function weaponDef() { return C.ITEMS[G.equip.weapon] || C.ITEMS.sword; }
  function armorDef() { return C.ITEMS[G.equip.armor] || C.ITEMS.jerkin; }
  // every armour slot counts: head, body, hands, feet and the off hand
  const ARMOUR_SLOTS = ['head', 'armor', 'hands', 'feet', 'off'];
  function gearDef() {
    let d = 0;
    for (const k of ARMOUR_SLOTS) { const it = G.equip[k] && C.ITEMS[G.equip[k]]; if (it) d += it.def || 0; }
    return d || (armorDef().def || 0);
  }
  function gearNoise() {
    let n = 0;
    for (const k of ARMOUR_SLOTS) { const it = G.equip[k] && C.ITEMS[G.equip[k]]; if (it) n += it.noise || 0; }
    return n;
  }
  function isEquipped(id) { return ['weapon', 'charm'].concat(ARMOUR_SLOTS).some(k => G.equip[k] === id); }

  // ---------------------------------------------------------------- creation
  function makePlayer(name, callingId, look, cloak) {
    const call = C.CALLINGS[callingId] || C.CALLINGS.blade;
    const baseLook = Object.assign({
      skin: '#c79a74', hair: '#3a2c22', hairStyle: 'short', coat: '#4a3a2c',
      trim: '#8a6a48', cloak: cloak || call.cloak, accent: '#d9a441',
      female: false, tall: 1,
    }, look || {});
    const p = {
      kind: 'player', x: 1500, y: 1980, fx: 0, fy: 1, speed: 0, phase: 0,
      action: '', actionT: 0, actionDur: 0, combo: 0, comboT: 0, run: false,
      hp: call.hp, maxHp: call.hp, voice: call.voice, maxVoice: call.voice,
      stamina: call.stamina, maxStamina: call.stamina, staminaDelay: 0,
      level: 1, xp: 0, points: 1, gold: 24, skillPointsUsed: 0,
      weapon: call.weapon, weaponOff: null, look: baseLook, callingId,
      hitDone: false, guarding: false, parryT: 0, riposteT: 0, dodging: 0,
      ward: 0, hurtT: 0, dead: false, radius: 13, height: 96,
      castSong: null, cooldowns: {}, tonic: 3, lureT: 0,
    };
    p.inv = {};
    for (const k in call.start) p.inv[k] = call.start[k];
    return p;
  }

  function applyCalling(callingId) {
    const call = C.CALLINGS[callingId];
    const look = Object.assign({}, G.player.look, { cloak: G.player.look.cloak || call.cloak });
    const old = G.player;
    const p = makePlayer(G.name, callingId, look, look.cloak);
    p.x = old ? old.x : 1500; p.y = old ? old.y : 1980;
    if (old) { p.gold = old.gold; p.inv = old.inv; p.level = old.level; p.xp = old.xp; p.points = old.points; }
    G.player = p;
    G.callingId = callingId;
    G.equip = { weapon: call.weapon, armor: call.armor, off: null };
    G.skills = {}; (call.skills || []).forEach(s => G.skills[s] = 1);
    G.look = p.look;
  }

  // Per-chronicle state that must not leak from one chronicle into the next
  // (a new game, or a save loaded after playing another in the same session).
  function resetRun() {
    G.enemies = []; G.projectiles = []; G.telegraphs = []; G.decals = []; G.activeLights = [];
    G.hitstop = 0; G.boss = null; G.bossActive = false; G.bossBar = false; G.companion = null; G.followers = []; G.party = null; G.companionMode = 'follow';
    G.battle = null; G.dialogue = null; G.lockTarget = null; G.pendingFinale = 0; G.stoneProgress = [];
    G.lure = null; G.ward = 0; G.encounterCd = 2; G.narrow = 50;
    if (RES.UI && RES.UI.boss) RES.UI.boss(null);
  }

  function newGame(name, callingId, look, cloak) {
    resetRun();
    G.name = (name || 'Wren').slice(0, 18);
    G.world = { tod: .70, day: 1, night: .30, weather: 'clear', taken: {}, cleared: {} };
    G.flags = {}; G.quests = {}; G.affinity = {}; G.unlocked = ['oakhaven', 'hedge', 'narrow'];
    G.enemies = []; G.projectiles = []; G.telegraphs = []; G.decals = []; G.activeLights = [];
    G.hitstop = 0; G.boss = null; G.bossActive = false; G.companion = null; G.followers = []; G.party = null; G.companionMode = 'follow';
    G.meta = { playtime: 0, kills: 0, deaths: 0 };
    G.lastLamp = { zone: 'oakhaven', x: 1500, y: 1140 };
    G.skills = {};
    G.player = makePlayer(G.name, callingId, look, cloak);
    G.inv = G.player.inv;
    G.callingId = callingId;
    const call = C.CALLINGS[callingId];
    G.equip = { weapon: call.weapon, armor: call.armor, off: null };
    (call.skills || []).forEach(s => G.skills[s] = 1);
    G.look = G.player.look;
    G.mode = 'play';
    loadZone('oakhaven', 1500, 1940);
    G.player.x = 1500; G.player.y = 1940;
    E.cameraTo(1500, 1800, 1.05, true);
    E.setCinematic(null);
    startQuest('mq', 0);
    if (RES.STORY && RES.SCENES) RES.STORY.onNewGame();
    else setTimeout(() => { if (RES.UI) { RES.UI.area('Oakhaven', 'inside the Hedge', 'The Resonant Reach'); toast('The Cantor has sent for you. Her house is south of the square.', 'voice'); } }, 600);
    save();
  }

  // ---------------------------------------------------------------- zone
  function spawnNPCs() {
    G.npcs = [];
    for (const id in C.NPCS) {
      const n = C.NPCS[id];
      // the story moves people: at(g) gives where they are now ({ zone, pos, tree }), or null if they are nowhere to be met
      const here = typeof n.at === 'function' ? n.at(g) : { zone: n.zone, pos: n.pos };
      if (!here || here.zone !== G.zoneKey) continue;
      if (n.when && !n.when(g)) continue;
      // a party member walking with you is not also standing at home
      if (G.party && G.party.active.includes(id) && !n.stayInPlace) continue;
      const pos = here.pos || n.pos;
      const look = Object.assign({}, here.look || n.look);
      const a = {
        kind: 'npc', npcId: id, x: pos[0], y: pos[1], home: pos.slice(),
        fx: 0, fy: 1, speed: 0, phase: Math.random() * 6.3, look, name: n.name, role: n.role,
        tree: here.tree || n.tree, wander: n.wander || 0, yaw: n.yaw || 0, radius: 11, height: 96,
        showName: false, questMark: null, state: {}, timer: 0, dir: [0, 0],
      };
      G.npcs.push(a);
    }
    G.crowd = [];
    for (const c of C.CROWD) {
      if (c.zone !== G.zoneKey) continue;
      if (c.when && !c.when(g)) continue;
      G.crowd.push({
        kind: 'crowd', x: c.pos[0], y: c.pos[1], home: c.pos.slice(), fx: 0, fy: 1,
        speed: 0, phase: Math.random() * 6.3, look: c.look, name: c.name, lines: c.lines,
        wander: c.wander || 0, radius: 11, height: 92, timer: Math.random() * 3, dir: [0, 0],
        state: {},
      });
    }
  }

  function spawnEnemies() {
    G.enemies = [];
    let i = 0;
    for (const sp of C.SPAWNS) {
      if (sp.zone !== G.zoneKey) continue;
      if (sp.boss) continue;
      if (sp.when && !sp.when(g)) continue;
      if (sp.once && G.flags['cleared_' + sp.once]) continue;
      const pack = sp.pack || 1;
      for (let n = 0; n < pack; n++) {
        const x = sp.pos[0] + (n ? rand(-46, 46) : 0), y = sp.pos[1] + (n ? rand(-34, 34) : 0);
        const en = makeEnemy(sp.type, x, y, { patrol: sp.patrol, elite: sp.elite, name: sp.name, seed: i++ });
        if (sp.once) en.once = sp.once;
        if (sp.tag) en.tag = sp.tag;
        G.enemies.push(en);
      }
    }
  }

  function makeEnemy(type, x, y, opts) {
    const d = C.ENEMIES[type] || C.ENEMIES.hound;
    const scale = opts && opts.elite ? 1.18 : 1;
    return {
      kind: 'enemy', type, x, y, home: [x, y], fx: 0, fy: 1, speed: 0, phase: Math.random() * 6.3,
      hp: d.hp * scale * (1 + Math.max(0, G.player ? (G.player.level - 1) * .06 : 0)),
      maxHp: d.hp * scale * (1 + Math.max(0, G.player ? (G.player.level - 1) * .06 : 0)),
      poise: d.poise, maxPoise: d.poise, state: 'idle', t: 0, cd: rand(.3, 1.2),
      staggerT: 0, atk: null, dead: false, fade: 0, radius: d.radius, height: d.height,
      scale, elite: !!(opts && opts.elite), name: (opts && opts.name) || null, seed: (opts && opts.seed) || 0,
      patrol: (opts && opts.patrol) || 0, hitFlash: 0, boss: type === 'wearer', phase2: false,
      summonCd: 6, alive: true,
    };
  }

  function loadZone(key, x, y, opts) {
    const o = opts || {};
    G.zoneKey = key;
    G.zone = W.build(key);
    // pickups remember the day they were taken
    for (const it of G.zone.interact) {
      if (it.kind !== 'pickup') continue;
      const k = key + ':' + it.data.pos.join(',');
      it.taken = !!(G.world.taken[k] && G.world.day < G.world.taken[k]);
    }
    // icons for anything lying in the grass
    for (const id in C.ITEMS) if (!E_icons[id]) E_icons[id] = P.itemIcon(C.ITEMS[id].icon, 34);
    // the roots part for a traveller carrying the coil
    if (key === 'deepgrove' && G.zone.roots && (G.flags.coil_done || G.flags.boss_down)) {
      G.zone.roots.alpha = 0; G.zone.roots.disabled = true;
      G.zone.colliders = G.zone.colliders.filter(c => c.kind !== 'roots');
    }
    G.battle = null;
    E.setZone(G.zone);
    E.audio.setZone(key);
    spawnNPCs();
    spawnEnemies();
    (G.followers || []).forEach((f, i) => { f.x = x - 50 - i * 30; f.y = y + 30 + i * 14; });
    if (G.companion) {
      G.companion.x = x - 40; G.companion.y = y + 10;
    }
    const p = G.player;
    if (p) { p.x = x; p.y = y; p.action = ''; p.dead = false; }
    G.projectiles = []; G.telegraphs = []; G.activeLights = []; G.decals = [];
    E.cameraTo(x, y - 40, o.zoom || 1, !!o.snap);
    if (RES.UI) { if (!o.quiet) RES.UI.area(G.zone.def.name, G.zone.def.sub, G.zone.def.kicker); RES.UI.refreshHUD(); }
    G.world.weather = G.zone.def.weather;
    if (RES.STORY && RES.STORY.onZone) RES.STORY.onZone(key, o);
    if (key === 'grove') G.flags.grove_open = 1;
    if (key === 'deepgrove') G.flags.deepgrove_open = 1;
  }

  function travel(zoneKey, tx, ty) {
    if (G.mode === 'dead' || G.mode === 'ending') return;
    G.travelTarget = { zoneKey, tx, ty };
    G.fade = 1;
    if (RES.UI) RES.UI.fade(true);
    setTimeout(() => {
      loadZone(zoneKey, tx, ty, { snap: true });
      G.fade = 0;
      if (RES.UI) RES.UI.fade(false);
      save();
      if (G.net.role === 'host') { /* sync zone to guest */ }
    }, 420);
  }

  // ---------------------------------------------------------------- quests
  function startQuest(id, stage) {
    if (!C.QUESTS[id]) return;
    if (G.quests[id] && !G.quests[id].done) {
      if (stage != null && stage > G.quests[id].stage) {
        G.quests[id].stage = stage;
        if (id === 'mq') G.flags.mq_stage = Math.max(G.flags.mq_stage || 0, stage);
        if (RES.UI) RES.UI.refreshHUD();
      }
      return;
    }
    G.quests[id] = { stage: stage || 0, done: false };
    if (id === 'mq') G.flags.mq_stage = Math.max(G.flags.mq_stage || 0, stage || 0);
    const q = C.QUESTS[id];
    toast('New ' + (q.kind === 'Chronicle' ? 'chronicle' : 'task') + ': ' + q.title, 'gold');
    sfx('banner');
    if (RES.UI) RES.UI.refreshHUD();
  }
  function stageQuest(id, n) {
    if (!G.quests[id]) startQuest(id, n);
    else G.quests[id].stage = n;
    if (id === 'mq') G.flags.mq_stage = n;
    const q = C.QUESTS[id];
    if (q && q.stages[n]) toast(q.stages[n].obj, 'voice');
    if (RES.UI) RES.UI.refreshHUD();
    save();
  }
  function finishQuest(id) {
    if (!C.QUESTS[id]) return;
    if (G.quests[id]) G.quests[id].done = true;
    const q = C.QUESTS[id];
    toast(q.title + ' — complete', 'good'); sfx('banner');
    if (RES.UI) RES.UI.refreshHUD();
    save();
  }
  function questTitle() {
    const q = G.quests.mq;
    if (!q || q.done) return { title: 'The Reach is quiet', kind: 'Chronicle', obj: [] };
    const def = C.QUESTS.mq;
    return { title: def.title, kind: def.kind, obj: [def.stages[Math.min(q.stage, def.stages.length - 1)].obj] };
  }

  function addXp(n) {
    if (!G.player) return;
    n = Math.round(n * (G.skills.h_trophy ? 1.25 : 1));
    G.player.xp += n;
    let need = xpNeed(G.player.level);
    while (G.player.xp >= need && G.player.level < 30) {
      G.player.xp -= need; G.player.level++; G.player.points++;
      G.player.maxHp += 7; G.player.maxVoice += 4; G.player.maxStamina += 4;
      G.player.hp = G.player.maxHp; G.player.voice = G.player.maxVoice; G.player.stamina = G.player.maxStamina;
      toast('Level ' + G.player.level + '. The Narrow widens.', 'gold');
      sfx('heal'); E.screenFlash(255, 210, 140, .25, .5);
      E.shockwave(G.player.x, G.player.y, 10, 120, '#e0a84e', .8, 3);
      need = xpNeed(G.player.level);
    }
    if (RES.UI) RES.UI.refreshHUD();
  }

  // ---------------------------------------------------------------- dialogue facade
  const g = {
    flag(n, v) { if (v === undefined) return G.flags[n]; G.flags[n] = v; return v; },
    has(id) { return hasItem(id); }, count(id) { return G.inv[id] || 0; },
    give(id, n) { giveItem(id, n || 1); }, take(id, n) { takeItem(id, n || 1); },
    item(id, n) { giveItem(id, n || 1); },
    gold(n) { G.player.gold += n; toast('+' + n + ' sovereigns', 'gold'); },
    xp(n) { addXp(n); },
    startQuest, stage(id, n) { if (C.QUESTS[id]) stageQuest(id, n || 0); },
    finishQuest(id) { if (C.QUESTS[id]) finishQuest(id); },
    quest(id) { return G.quests[id] ? G.quests[id].stage : 0; },
    companion(id) { setCompanion(id); },
    affinity(id, n) { G.affinity[id] = (G.affinity[id] || 0) + n; },
    unlock(id) { if (id && !G.unlocked.includes(id)) { G.unlocked.push(id); toast('Codex: ' + (C.CODEX[id] ? C.CODEX[id].title : id), 'voice'); } },
    heal(n) { if (!G.player) return; G.player.hp = Math.min(G.player.maxHp, G.player.hp + n); E.floatText(G.player.x, G.player.y - 60, '+' + n, '#b6e59a', 'heal'); E.burst(G.player.x, G.player.y - 40, 10, { col: '#b6e59a', glow: true, life: .8, speed: 40 }); },
    buy(id, price, n) {
      n = n || 1;
      if (G.player.gold < price * n) { toast('Not enough sovereigns.', 'bad'); return false; }
      G.player.gold -= price * n; giveItem(id, n); return true;
    },
    teleportHint(z) { toast('The way is open. Look to your map (M).', 'voice'); },
    trade(who) { if (RES.UI && RES.UI.openTrade) setTimeout(() => RES.UI.openTrade(who), 0); },
    say(t) { toast(t, 'voice'); },
    setFlag(n, v) { G.flags[n] = v; },
    set(name, v) { G[name] = v; },
  };

  // ---------------------------------------------------------------- companion
  // ---- the party: everyone who has joined (roster), and the three who walk and fight with you (active)
  const PARTY_MAX = 3;
  function partyDef(id) { return (C.PARTY && C.PARTY[id]) || null; }
  function ensureParty() {
    if (!G.party) G.party = { roster: [], active: [], hp: {}, voice: {} };
    return G.party;
  }
  function memberStats(id) {
    const d = partyDef(id); const lvl = G.player ? G.player.level : 1;
    if (!d) return null;
    return { maxHp: Math.round(d.hp + (lvl - 1) * (d.hpLv || 8)), maxVoice: Math.round((d.voice || 40) + (lvl - 1) * 3) };
  }
  function fieldMember(id) {
    const d = partyDef(id); const P = ensureParty(); const st = memberStats(id);
    if (!d || !st) return null;
    const hp = P.hp[id] == null ? st.maxHp : clamp(P.hp[id], 0, st.maxHp);
    const voice = P.voice[id] == null ? st.maxVoice : clamp(P.voice[id], 0, st.maxVoice);
    const pl = G.player || { x: 0, y: 0 };
    return {
      kind: 'companion', id, name: d.name, x: pl.x - 40, y: pl.y + 12, fx: 0, fy: 1, speed: 0, phase: Math.random() * 6,
      look: Object.assign({}, d.look || (C.NPCS[id] && C.NPCS[id].look) || {}), hp, maxHp: st.maxHp, voice, maxVoice: st.maxVoice,
      state: {}, cooldown: 1, radius: 12, height: 96, weapon: d.weapon || 'sword', mode: 'follow', down: 0, cds: {},
      ability: d.ability, portrait: d.portrait || id,
    };
  }
  function refreshFollowers() {
    const P = ensureParty();
    const keep = {};
    if (G.companion) keep[G.companion.id] = G.companion;
    for (const f of (G.followers || [])) keep[f.id] = f;
    const act = P.active.filter(id => partyDef(id));
    const lead = act[0] || null;
    if (!lead) G.companion = null;
    else if (!G.companion || G.companion.id !== lead) G.companion = keep[lead] || fieldMember(lead);
    G.followers = act.slice(1).map(id => keep[id] || fieldMember(id)).filter(Boolean);
    if (RES.UI) RES.UI.refreshHUD();
  }
  function storePartyVitals() {
    const P = ensureParty();
    for (const m of [G.companion].concat(G.followers || [])) if (m) { P.hp[m.id] = m.hp; P.voice[m.id] = m.voice; }
  }
  function joinParty(id, quiet) {
    const d = partyDef(id); if (!d) return;
    const P = ensureParty();
    if (!P.roster.includes(id)) {
      P.roster.push(id);
      if (!quiet) { toast(d.name + ' joins the party.', 'gold'); sfx('banner'); }
    }
    if (!P.active.includes(id) && P.active.length < PARTY_MAX) P.active.push(id);
    else if (!P.active.includes(id) && !quiet) toast(d.name + ' waits at the lamps. Change the line in the Party page (P).', 'voice');
    storePartyVitals(); refreshFollowers();
  }
  function leaveParty(id, quiet) {
    const P = ensureParty();
    storePartyVitals();
    P.roster = P.roster.filter(x => x !== id); P.active = P.active.filter(x => x !== id);
    if (!quiet && partyDef(id)) toast(partyDef(id).name + ' leaves the party.', 'voice');
    refreshFollowers();
  }
  // step aside without leaving: they wait at the lamps
  function benchMember(id) { const P = ensureParty(); storePartyVitals(); P.active = P.active.filter(x => x !== id); refreshFollowers(); }
  function setActive(list) {
    const P = ensureParty(); storePartyVitals();
    P.active = list.filter(id => P.roster.includes(id) && !(partyDef(id).away && partyDef(id).away(g))).slice(0, PARTY_MAX);
    refreshFollowers(); save();
  }
  function toggleActive(id) {
    const P = ensureParty();
    if (P.active.includes(id)) setActive(P.active.filter(x => x !== id));
    else if (P.active.length >= PARTY_MAX) toast('Three walk with you at most. Rest one first.', 'bad');
    else {
      const d = partyDef(id);
      if (d && d.away && d.away(g)) { toast(d.awayText || (d.name + ' cannot come now.'), 'bad'); return; }
      setActive(P.active.concat([id]));
    }
  }
  // the old one-companion call, kept for the dialogue trees: it now means "join the party"
  function setCompanion(id) {
    if (!id) { G.companion = null; return; }
    joinParty(id);
  }

  // ---------------------------------------------------------------- combat
  function playerAttack(heavy) {
    const p = G.player;
    if (!p || p.dead || G.mode !== 'play' || p.action || p.dodging) return;
    const cost = heavy ? 26 : 11;
    if (p.stamina < cost) { toast('You are winded.', 'bad'); return; }
    p.stamina -= cost; p.staminaDelay = .7;
    p.action = heavy ? 'heavy' : (p.combo % 3 === 2 ? 'light3' : p.combo % 3 === 1 ? 'light2' : 'light1');
    p.actionDur = heavy ? .82 : .42;
    p.actionT = 0; p.hitDone = false; p.combo = heavy ? 0 : (p.combo + 1) % 3; p.comboT = 1.2;
    p.guarding = false;
    sfx('swing');
    E.dust(p.x, p.y, 3);
    if (heavy) { p.stamina -= 8; E.shake(.15, .2); }
  }

  function playerHeavy() { playerAttack(true); }

  function aimAngle() {
    const p = G.player;
    if (G.lockTarget && !G.lockTarget.dead) return Math.atan2(G.lockTarget.y - p.y, G.lockTarget.x - p.x);
    return Math.atan2(G.input.aimY - p.y + 40, G.input.aimX - p.x);
  }

  function doHit(heavy) {
    const p = G.player;
    const w = weaponDef();
    const ang = aimAngle();
    const arc = heavy ? (G.skills.b_whirl ? TAU : 2.1) : 1.65;
    const reach = (w.reach || 60) + 18;
    const comboMul = heavy ? 2.2 : [1, 1.12, 1.42][p.combo === 0 ? 2 : p.combo - 1] || 1;
    const base = (w.dmg || 14) * comboMul * (1 + (p.level - 1) * .035);
    const sx = p.x + Math.cos(ang) * (reach * .55), sy = p.y - 40 + Math.sin(ang) * (reach * .4);
    E.slash(sx, sy, ang, reach * .8, arc, heavy ? '#ffd2a0' : '#fff0cc', heavy ? .32 : .2, heavy ? 15 : 10);
    if (heavy) { E.shockwave(p.x, p.y, 30, reach * 1.1, '#e0a84e', .4, 3); E.shake(.22, .22); }
    sfx('swing');
    let hits = 0;
    for (const en of G.enemies) {
      if (en.dead) continue;
      const d = dist(p, en);
      if (d > reach + en.radius) continue;
      const a = Math.atan2(en.y - p.y, en.x - p.x);
      let da = Math.abs(((a - ang + Math.PI) % TAU + TAU) % TAU - Math.PI);
      if (da > arc / 2 + .25) continue;
      hits++;
      let dmg = base * rand(.92, 1.08);
      let crit = Math.random() < .12 + (p.look.luck || 0) * .002;
      if (G.skills.b_edge && !heavy) dmg *= 1.15;
      if (G.skills.b_riposte && p.riposteT > 0) dmg *= 2.2;
      if (G.skills.b_execute && en.staggerT > 0) dmg *= 1.45;
      if (crit) dmg *= 1.7;
      dmg = Math.round(dmg);
      damageEnemy(en, dmg, { crit, heavy, angle: a, combo: p.combo });
      if (G.skills.b_momentum && p.combo === 2 && !heavy) en.poise -= 12;
      if (G.skills.b_glass) {
        for (let i = 0; i < 3; i++) E.addParticle({ x: en.x, y: en.y - 40, vx: rand(-60, 60), vy: rand(-90, -20), life: .7, max: .7, size: 2.5, col: '#8ee6d2', type: 'streak', grav: 300, glow: true });
        if (!en.shardT || en.shardT <= 0) { en.shardT = 2; en.shardDmg = (en.shardDmg || 0) + 4; }
      }
      if (G.skills.b_blooded && en.hp <= 0) g.heal(Math.round(p.maxHp * .1));
      p.riposteT = 0;
      E.hitstop = Math.max(E.hitstop || 0, 0);
      G.hitstop = Math.max(G.hitstop, heavy ? .085 : .055);
      E.shake(heavy ? .3 : .16, .22);
      E.hurtFlash ? null : null;
    }
    if (hits) { E.screenFlash(255, 220, 160, .05, .12); }
    if (heavy) G.hitstop = Math.max(G.hitstop, .1);
  }

  function damageEnemy(en, dmg, opts) {
    opts = opts || {};
    // A connected guest sees the host's enemies as mirrors; the host owns their health.
    if (G.net.role === 'guest' && G.net.connected) return;
    en.hp -= dmg;
    en.hitFlash = .12;
    en.poise -= dmg * (opts.heavy ? .9 : .42);
    E.floatText(en.x + rand(-8, 8), en.y - (en.height || 60), dmg, opts.crit ? '#fff3cf' : '#ffe9c0', opts.crit ? 'crit' : '');
    E.spark(en.x, en.y - (en.height || 60) * .6, en.type === 'quiet' ? '#c0a6ff' : '#ffd9a0', opts.crit ? 14 : 8, 220);
    if (en.poise <= 0) { en.poise = en.maxPoise; en.staggerT = en.boss ? 1.1 : 1.9; en.state = 'stagger'; en.atk = null; }
    if (G.lockTarget !== en && !G.lockTarget) { /* no automatic lock */ }
    if (en.hp <= 0) killEnemy(en);
  }

  function killEnemy(en) {
    if (en.dead) return;
    en.dead = true; en.fade = 0; en.state = 'dead';
    G.meta.kills++;
    const d = C.ENEMIES[en.type];
    addXp(d.xp || 20);
    sfx('death');
    E.burst(en.x, en.y - (en.height || 60) * .5, 26, { col: en.type === 'quiet' ? '#c0a6ff' : en.type === 'golem' ? '#ffb060' : '#ffd9a0', speed: 90, life: 1.1, glow: true, grav: 80 });
    E.shockwave(en.x, en.y, 8, 70, en.type === 'quiet' ? '#c0a6ff' : '#e0a84e', .5, 2);
    if (en.boss) {
      G.bossActive = false; G.bossBar = false; G.flags.boss_down = 1; stageQuest('mq', 6);
      E.screenFlash(180, 255, 230, .5, 1.2); E.shake(.6, 1.2); sfx('boss');
      if (RES.UI) RES.UI.boss(null);
      G.pendingFinale = 2.2;
      toast('The Wearer is silent. The bore is quiet.', 'good');
      save();
      return;
    }
    // loot
    const drops = ['herb', 'tallow', 'flint', 'thread', 'hide', 'brass', 'reed', 'hushwool'];
    if (Math.random() < .7) giveItem(drops[(Math.random() * drops.length) | 0], 1);
    if (Math.random() < .5) G.player.gold += 2 + Math.floor(Math.random() * 5);
    if (en.elite) { giveItem('glass', 1); addXp(80); }
    if (G.net.role === 'host' && G.net.connected && RES.NET) RES.NET.sendEvent({ kind: 'death', x: en.x, y: en.y, xp: d.xp || 20 });
    if (RES.UI) RES.UI.refreshHUD();
  }

  function damagePlayer(amount, opts) {
    const p = G.player;
    if (!p || p.dead) return;
    opts = opts || {};
    if (p.dodging > 0) return;
    if (p.guarding && p.parryT > 0) {
      // perfect parry
      p.parryT = 0; p.guarding = false; p.riposteT = 2.2;
      p.stamina = Math.min(p.maxStamina, p.stamina + 20);
      const en = opts.source;
      if (en) { en.staggerT = en.boss ? 1.2 : 2.2; en.state = 'stagger'; en.atk = null; en.poise = en.maxPoise; }
      E.spark(p.x + Math.cos(opts.angle || 0) * 24, p.y - 42, '#bfe8ff', 22, 260);
      E.shockwave(p.x, p.y, 10, 80, '#bfe8ff', .5, 3);
      E.floatText(p.x, p.y - 70, 'PARRY', '#bfe8ff', 'crit');
      sfx('parry'); E.shake(.28, .25); G.hitstop = .12;
      toast('Perfect parry — riposte (heavy) while they are open.', 'good');
      return;
    }
    if (p.guarding) {
      if (G.skills.b_guard || p.stamina > 0) {
        p.stamina -= amount * 1.6;
        amount *= G.skills.b_guard ? .18 : .28;
        E.spark(p.x + Math.cos(opts.angle || 0) * 20, p.y - 42, '#ffd9a0', 8, 140);
      }
      if (p.stamina <= 0) { p.stamina = 0; p.guarding = false; toast('Guard broken.', 'bad'); }
    }
    if (p.ward > 0) amount *= .6;
    amount = Math.max(1, Math.round(amount * (1 - Math.min(.6, gearDef() * .012))));
    p.hp -= amount; p.hurtT = .25; G.hitstop = Math.max(G.hitstop, .06);
    E.floatText(p.x + rand(-6, 6), p.y - 74, '-' + amount, '#ff9a86');
    E.hurtFlash(.45); E.shake(.2, .2); sfx('hurt');
    if (p.hp <= 0) playerDeath();
    if (RES.UI) RES.UI.refreshHUD();
  }

  function playerDeath() {
    const p = G.player;
    if (p.dead) return;
    if (G.skills.b_unbroken && !p.usedUnbroken) {
      p.usedUnbroken = 1; p.hp = Math.round(p.maxHp * .35);
      toast('Unbroken. You stay on your feet.', 'gold');
      E.screenFlash(255, 220, 160, .35, .7); return;
    }
    p.dead = true; p.hp = 0; G.mode = 'dead'; G.meta.deaths++;
    sfx('death'); E.screenFlash(90, 8, 6, .55, 1.2);
    if (RES.UI) RES.UI.death();
    save();
  }

  function wake() {
    const p = G.player;
    p.dead = false; p.hp = p.maxHp; p.voice = p.maxVoice; p.stamina = p.maxStamina;
    p.action = ''; p.guarding = false; p.dodging = 0;
    const lamp = G.lastLamp || { zone: 'oakhaven', x: 1500, y: 1140 };
    const loss = Math.floor(p.gold * .1); p.gold -= loss;
    G.mode = 'play';
    loadZone(lamp.zone, lamp.x, lamp.y + 40, { snap: true });
    G.enemies.forEach(e => { if (!e.boss) { e.dead = false; e.hp = e.maxHp; e.state = 'idle'; e.fade = 0; e.poise = e.maxPoise; } });
    if (RES.UI) RES.UI.startPlay();
    toast(loss ? 'You wake at a lamp. ' + loss + ' sovereigns lighter.' : 'You wake at the last lamp.', 'voice');
    save();
  }

  // ---------------------------------------------------------------- songs
  const SONGS = {
    tending: { name: 'Tending Note', cost: 14, cd: 2.4, skill: 's_tending', desc: 'Mend 34 health.' },
    fifth: { name: 'Falling Fifth', cost: 22, cd: 5, skill: 's_fifth', desc: 'Stun every Cacophony near.' },
    root: { name: 'Root Note', cost: 26, cd: 8, skill: 's_root', desc: 'A ward for 12 seconds.' },
    name: { name: 'Read the Name', cost: 18, cd: 6, skill: 's_name', desc: 'Rend one enemy and stop it.' },
  };
  function songUnlocked(id) { return !SONGS[id].skill || !!G.skills[SONGS[id].skill]; }
  function castSong(id) {
    const p = G.player;
    if (!p || p.dead || G.mode !== 'play') return;
    const s = SONGS[id];
    if (!songUnlocked(id)) { toast('You have not learned that song.', 'bad'); return; }
    if ((p.cooldowns[id] || 0) > 0) { toast('The note is still sounding.', 'bad'); return; }
    const cost = Math.round(s.cost * (G.skills.s_breath ? .8 : 1) * (G.equip.charm === 'fork_charm' ? .9 : 1));
    if (p.voice < cost) { toast('Your voice is spent.', 'bad'); return; }
    const quiet = G.enemies.find(e => e.type === 'quiet' && !e.dead && dist(e, p) < 170);
    if (quiet) { toast('The Quiet has taken your voice. Fight it with iron.', 'bad'); return; }
    p.voice -= cost; p.cooldowns[id] = s.cd;
    p.action = 'cast'; p.actionT = 0; p.actionDur = 1.1; p.castSong = id; p.hitDone = false;
    sfx('song', id);
    E.shockwave(p.x, p.y, 10, 60, id === 'fifth' ? '#ffd9a0' : '#8ee6d2', .5, 2);
    for (let i = 0; i < 12; i++) E.noteFx(p.x + rand(-16, 16), p.y - rand(20, 70), id === 'fifth' ? '#ffd9a0' : '#8ee6d2');
    if (G.skills.s_grace) { p.shield = (p.shield || 0) + 40; E.floatText(p.x, p.y - 80, '+40 ward', '#8ee6d2', 'heal'); }
    if (RES.UI) RES.UI.closeSongs();
  }

  function resolveSong(id) {
    const p = G.player;
    const healing = 34 + (p.level * 2) + (G.skills.s_breath ? 10 : 0);
    const power = (G.equip.charm === 'fork_charm' ? 1.25 : 1) * (1 + (p.level - 1) * .04);
    if (id === 'tending') {
      g.heal(Math.round(healing * power));
      if (G.companion && G.skills.s_unison) { G.companion.hp = Math.min(G.companion.maxHp, G.companion.hp + healing); }
      sfx('heal');
      E.shockwave(p.x, p.y, 10, 160, '#8ee6d2', .8, 2);
      for (let i = 0; i < 26; i++) E.addParticle({ x: p.x + rand(-40, 40), y: p.y - rand(0, 50), vx: 0, vy: -rand(20, 60), life: 1.2, max: 1.2, size: rand(1.5, 3), col: '#b6e59a', type: 'dot', glow: true });
    } else if (id === 'fifth') {
      let hit = 0;
      for (const en of G.enemies) {
        if (en.dead) continue;
        if (dist(en, p) < 190) {
          hit++; en.staggerT = 2.6; en.state = 'stagger'; en.atk = null; en.poise = en.maxPoise;
          E.floatText(en.x, en.y - (en.height || 60), 'STOPPED', '#ffd9a0', 'crit');
          E.burst(en.x, en.y - 40, 12, { col: '#ffd9a0', speed: 60, glow: true });
        }
      }
      E.shockwave(p.x, p.y, 20, 220, '#ffd9a0', .9, 5);
      E.shake(.22, .3); sfx('song', 'fifth');
      if (!hit) toast('The fifth falls on nothing.', 'voice');
    } else if (id === 'root') {
      p.ward = 12; E.shockwave(p.x, p.y, 10, 170, '#8ee6d2', 1, 3);
      for (let i = 0; i < 18; i++) E.addParticle({ x: p.x + rand(-34, 34), y: p.y - rand(0, 40), vx: 0, vy: -rand(10, 40), life: 1.4, max: 1.4, size: rand(1.5, 3), col: '#8ee6d2', type: 'dot', glow: true });
    } else if (id === 'name') {
      const t = G.lockTarget && !G.lockTarget.dead ? G.lockTarget : G.enemies.filter(e => !e.dead).sort((a, b) => dist(a, p) - dist(b, p))[0];
      if (t && dist(t, p) < 280) {
        const dmg = Math.round(46 * power);
        damageEnemy(t, dmg, { crit: true });
        t.staggerT = 3.4; t.state = 'stagger'; t.atk = null;
        E.shockwave(t.x, t.y, 8, 100, '#c0a6ff', .8, 3);
        E.floatText(t.x, t.y - 90, 'NAMED', '#c0a6ff', 'crit');
      } else toast('There is no name within hearing.', 'bad');
    }
  }

  // ---------------------------------------------------------------- enemies
  function enemyTarget(en) {
    const candidates = [G.player];
    if (G.companion && G.companion.hp > 0) candidates.push(G.companion);
    let best = G.player, bd = 1e9;
    for (const c of candidates) { const d = dist(en, c); if (d < bd) { bd = d; best = c; } }
    return best;
  }

  // Enemies in the field are roamers: they hunt, but contact opens the
  // command battle rather than trading blows in the open world.
  function updateRoamer(en, dt) {
    if (en.dead) { en.fade += dt; return; }
    en.t += dt; en.hitFlash = Math.max(0, en.hitFlash - dt);
    if (G.encounterCd > 0 || G.mode !== 'play') return;
    const p = G.player; if (!p || p.dead) return;
    const dd = dist(en, p);
    const d = C.ENEMIES[en.type] || C.ENEMIES.hound;
    // The hush-whistle keeps the Hush off: a Quiet does not hear you while it sounds.
    const hushed = en.type === 'quiet' && G.ward > 0;
    const notice = (d.aggro || 240) * 1.4 * narrowAggro(en.type) * (G.skills.h_step ? .8 : 1);
    if (hushed && en.state !== 'idle') { en.state = 'idle'; en.speed = 0; }
    // A lure reed draws idle listeners to it; they only turn on you if you walk right up to them.
    const lured = G.lure && en.state === 'idle' && dist(en, G.lure) < 520;
    if (en.state === 'idle') {
      en.speed = 0;
      if (lured) {
        if (dd < 70 && !hushed) { en.state = 'chase'; sfx('tell'); return; }
        const ld = dist(en, G.lure);
        if (ld > 26) {
          const a = Math.atan2(G.lure.y - en.y, G.lure.x - en.x), sp = (d.speed || 100) * .35;
          const c = W.collide(G.zone, en.x + Math.cos(a) * sp * dt, en.y + Math.sin(a) * sp * dt, en.radius);
          en.x = c.x; en.y = c.y; en.fx = Math.cos(a); en.fy = Math.sin(a); en.phase += dt * 5; en.speed = sp;
        }
        return;
      }
      if (!hushed && dd < notice) { en.state = 'chase'; sfx('tell'); }
      else {
        en.wanderT = (en.wanderT || 0) - dt;
        if (en.wanderT <= 0) { en.dir = [rand(-1, 1), rand(-1, 1)]; en.wanderT = rand(1.6, 4); }
        if (en.dir) { en.x += en.dir[0] * 10 * dt; en.y += en.dir[1] * 8 * dt; en.phase += dt * 4; en.fx = en.dir[0]; en.fy = en.dir[1]; }
      }
      return;
    }
    const ang = Math.atan2(p.y - en.y, p.x - en.x);
    en.fx = Math.cos(ang); en.fy = Math.sin(ang);
    const sp = (d.speed || 100) * .62;
    if (dd > 54) {
      const nx = en.x + Math.cos(ang) * sp * dt, ny = en.y + Math.sin(ang) * sp * dt;
      const c = W.collide(G.zone, nx, ny, en.radius);
      en.x = c.x; en.y = c.y; en.phase += dt * 7; en.speed = sp;
    } else en.speed = 0;
    if (dd < 62) {
      const group = G.enemies.filter(e => !e.dead && !e.boss && (e === en || (dist(e, en) < 230 && dist(e, p) < 320))).slice(0, 4);
      if (group.length) startBattle(group);
    }
  }

  // Too loud wakes the hounds and the swarms; too quiet invites the Quiet.
  function narrowAggro(type) {
    const n = G.narrow == null ? 50 : G.narrow, gn = G.equip ? gearNoise() : 0;
    // loud armour carries; hush-wool hides you from the hounds and makes you a gift to the Quiet
    const kit = type === 'quiet' ? 1 + Math.max(0, -gn) * .3 : 1 + Math.max(0, gn) * .1 - Math.max(0, -gn) * .12;
    // Synod clerk's robes: Office and Legion eyes slide past you at a distance
    if ((type === 'proctor' || type === 'legionnaire' || type === 'marine') && G.equip && G.equip.armor === 'synodrobe') return .45;
    if ((type === 'hound' || type === 'mite') && n > 65) return kit * (1 + (n - 65) / 35 * .6);
    if (type === 'quiet' && n < 35) return kit * (1 + (35 - n) / 35 * .6);
    return kit;
  }
  function narrowState() { const n = G.narrow == null ? 50 : G.narrow; return n > 65 ? 'loud' : n < 35 ? 'quiet' : 'narrow'; }

  function updateEnemy(en, dt) {
    if (en.dead) { en.fade += dt; return; }
    en.t += dt; en.cd = (en.cd || 0) - dt; en.hitFlash = Math.max(0, en.hitFlash - dt);
    if (en.shardT > 0) { en.shardT -= dt; if (en.shardT <= 0) { en.hp -= en.shardDmg || 4; E.floatText(en.x, en.y - 50, en.shardDmg || 4, '#8ee6d2'); en.shardDmg = 0; if (en.hp <= 0) killEnemy(en); } }
    const d = C.ENEMIES[en.type];
    if (en.staggerT > 0) { en.staggerT -= dt; en.speed = 0; en.state = 'stagger'; if (en.staggerT <= 0) { en.state = 'chase'; en.cd = .4; } return; }
    const target = enemyTarget(en);
    const dd = dist(en, target);
    const aggro = d.aggro * (G.skills.h_step ? .8 : 1);
    if (en.state === 'idle') {
      en.speed = 0;
      if (dd < aggro) { en.state = 'chase'; en.alertT = .3; sfx('tell'); }
      else {
        en.wanderT = (en.wanderT || 0) - dt;
        if (en.wanderT <= 0) { en.dir = [rand(-1, 1), rand(-1, 1)]; en.wanderT = rand(1.5, 4); }
        if (en.dir) {
          const dx = en.dir[0], dy = en.dir[1];
          en.x += dx * 12 * dt; en.y += dy * 12 * dt; en.phase += dt * 4;
          en.fx = dx; en.fy = dy;
        }
      }
      return;
    }
    if (en.state === 'chase') {
      const ang = Math.atan2(target.y - en.y, target.x - en.x);
      en.fx = Math.cos(ang); en.fy = Math.sin(ang);
      if (dd > (d.reach || 60) * .85) {
        const sp = d.speed * (en.elite ? 1.12 : 1);
        const nx = en.x + Math.cos(ang) * sp * dt, ny = en.y + Math.sin(ang) * sp * dt;
        const c = W.collide(G.zone, nx, ny, en.radius);
        en.x = c.x; en.y = c.y; en.phase += dt * 7; en.speed = sp;
      } else en.speed = 0;
      if (en.cd <= 0 && dd < (d.reach || 60) + 26) beginWindup(en, d, target);
      return;
    }
    if (en.state === 'windup') {
      en.speed = 0; en.wind += dt;
      const t = en.wind / en.windDur;
      if (t >= 1) { enemyStrike(en, d, target); }
      return;
    }
    if (en.state === 'recover') {
      en.speed = 0; en.rec -= dt;
      if (en.rec <= 0) { en.state = 'chase'; en.cd = d.kind === 'boss' ? rand(.8, 1.6) : rand(.7, 1.6); }
      return;
    }
  }

  function beginWindup(en, d, target) {
    const kind = d.kind;
    en.state = 'windup'; en.wind = 0;
    en.windDur = kind === 'hound' ? .5 : kind === 'golem' ? 1.1 : kind === 'boss' ? .9 : .72;
    if (G.skills.h_ear) en.windDur = Math.max(.3, en.windDur - .25);
    en.atk = { type: kind === 'caster' ? 'bolt' : kind === 'hound' ? 'lunge' : kind === 'golem' ? 'slam' : kind === 'boss' ? 'slam' : 'sweep', angle: Math.atan2(target.y - en.y, target.x - en.x) };
    en.fx = Math.cos(en.atk.angle); en.fy = Math.sin(en.atk.angle);
    sfx('tell');
    const reach = kind === 'boss' ? 180 : kind === 'golem' ? 130 : kind === 'caster' ? 320 : 110;
    const t = { type: kind === 'caster' ? 'line' : 'cone', x: en.x, y: en.y, angle: en.atk.angle, arc: kind === 'hound' ? .7 : 1.5, r: reach, len: reach, w: kind === 'caster' ? 26 : 80, t: 0, life: en.windDur, src: en, col: kind === 'quiet' ? '#c0a6ff' : '#e0a84e' };
    G.telegraphs.push(t); en.tel = t;
  }

  function enemyStrike(en, d, target) {
    en.state = 'recover'; en.rec = d.kind === 'boss' ? .8 : .55;
    if (en.tel) { en.tel.life = 0; en.tel = null; }
    const atk = en.atk || {};
    const ang = atk.angle || 0;
    if (atk.type === 'bolt') {
      G.projectiles.push({ x: en.x + Math.cos(ang) * 20, y: en.y - 36, vx: Math.cos(ang) * 300, vy: Math.sin(ang) * 300, life: 2, dmg: d.dmg, col: '#a6e6ff', kind: 'bolt', angle: ang, friendly: false });
      sfx('swing');
    } else if (atk.type === 'lunge') {
      const nx = en.x + Math.cos(ang) * 90, ny = en.y + Math.sin(ang) * 90;
      const c = W.collide(G.zone, nx, ny, en.radius); en.x = c.x; en.y = c.y;
      E.slash(en.x, en.y - 20, ang, 52, 1.1, '#ff9a5a', .22, 8);
      if (dist(en, target) < 60) damagePlayer(d.dmg, { source: en, angle: ang });
      E.dust(en.x, en.y, 6, 'rgba(160,140,110,.4)');
    } else if (atk.type === 'slam') {
      const reach = en.boss ? 190 : 130;
      E.shockwave(en.x, en.y, 20, reach, '#ffb060', .7, 6);
      E.shake(.35, .35); E.dust(en.x, en.y, 16, 'rgba(180,160,120,.5)');
      G.decals.push({ type: 'crack', x: en.x, y: en.y, r: 26, rot: Math.random() * 3, alpha: .5 });
      if (dist(en, target) < reach * .8) damagePlayer(d.dmg, { source: en, angle: ang });
      if (en.boss) { bossVoices(en); }
    } else if (atk.type === 'sweep') {
      E.slash(en.x + Math.cos(ang) * 32, en.y - 40 + Math.sin(ang) * 24, ang, 56, 1.8, '#ffd9a0', .3, 12);
      if (dist(en, target) < (d.reach || 70) + 20) {
        const da = Math.abs(((Math.atan2(target.y - en.y, target.x - en.x) - ang + Math.PI) % TAU + TAU) % TAU - Math.PI);
        if (da < 1.2) damagePlayer(d.dmg, { source: en, angle: ang });
      }
      sfx('swing');
    }
    if (en.boss) {
      en.summonCd -= 1;
      const hpFrac = en.hp / en.maxHp;
      if (!en.phase2 && hpFrac < .55) {
        en.phase2 = true; E.screenFlash(160, 120, 220, .35, .9); E.shake(.5, .8);
        toast('The Wearer has found its chorus.', 'bad'); sfx('boss');
        for (let i = 0; i < 3; i++) {
          const a = Math.random() * TAU;
          const h = makeEnemy('hound', en.x + Math.cos(a) * 120, en.y + Math.sin(a) * 120);
          h.hp = h.maxHp = 90; G.enemies.push(h);
        }
      }
      if (en.summonCd <= 0) { en.summonCd = 8; bossVoices(en); }
    }
  }

  function bossVoices(en) {
    E.shockwave(en.x, en.y, 20, 300, '#c0a6ff', 1.1, 6);
    for (let i = 0; i < 30; i++) E.noteFx(en.x + rand(-60, 60), en.y - rand(20, 100), '#c0a6ff');
    if (dist(en, G.player) < 190) damagePlayer(12, { source: en, angle: 0 });
    E.shake(.4, .5); sfx('boss');
  }

  function updateCompanion(dt) {
    const c = G.companion;
    if (!c) return;
    if (c.hp <= 0) {
      c.down -= dt;
      if (c.down <= 0) { c.hp = Math.ceil(c.maxHp * .4); toast(c.name + ' is on their feet.', 'good'); }
      return;
    }
    c.cds = c.cds || {};
    for (const k in c.cds) c.cds[k] = Math.max(0, c.cds[k] - dt);
    const target = G.enemies.filter(e => !e.dead).sort((a, b) => dist(a, c) - dist(b, c))[0];
    const wantDist = c.mode === 'wait' ? 0 : 86;
    if (c.mode === 'wait') {
      if (target && dist(target, c) < 120) { /* will not leave its post */ }
    } else {
      const dToPlayer = dist(c, G.player);
      if (dToPlayer > wantDist + 20) {
        const a = Math.atan2(G.player.y - c.y + 8, G.player.x - c.x);
        const sp = 130;
        const nx = c.x + Math.cos(a) * sp * dt, ny = c.y + Math.sin(a) * sp * dt;
        const cc = W.collide(G.zone, nx, ny, c.radius); c.x = cc.x; c.y = cc.y;
        c.fx = Math.cos(a); c.fy = Math.sin(a); c.phase += dt * 8; c.speed = sp;
      } else c.speed = 0;
    }
    // The companion fights only in the turn-based line, not on the road.
    if (c.action === 'cast') { c.actionT = (c.actionT || 0) + dt; if (c.actionT > 1) { c.action = ''; c.actionT = 0; } }
  }

  // the rest of the line walks behind the first companion, each one a few steps behind the last
  function updateFollowers(dt) {
    let lead = G.companion || G.player;
    for (const f of (G.followers || [])) {
      if (!lead) break;
      if (f.hp <= 0) { f.down = (f.down || 6) - dt; if (f.down <= 0) { f.hp = Math.ceil(f.maxHp * .4); f.down = 6; } }
      const d = dist(f, lead);
      if (d > 300) { f.x = lead.x - 30; f.y = lead.y + 10; }
      if (d > 70) {
        const a = Math.atan2(lead.y - f.y + 6, lead.x - f.x), sp = Math.min(170, 90 + d);
        const cc = W.collide(G.zone, f.x + Math.cos(a) * sp * dt, f.y + Math.sin(a) * sp * dt, f.radius);
        f.x = cc.x; f.y = cc.y; f.fx = Math.cos(a); f.fy = Math.sin(a); f.phase += dt * 8; f.speed = sp;
      } else f.speed = 0;
      lead = f;
    }
  }

  // ---------------------------------------------------------------- projectiles
  function updateProjectiles(dt) {
    for (let i = G.projectiles.length - 1; i >= 0; i--) {
      const p = G.projectiles[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      if (!p.friendly && dist(p, G.player) < 22) {
        damagePlayer(p.dmg, { angle: Math.atan2(p.vy, p.vx) });
        E.burst(p.x, p.y, 10, { col: '#a6e6ff', speed: 80, glow: true }); G.projectiles.splice(i, 1); continue;
      }
      if (p.friendly) {
        for (const en of G.enemies) if (!en.dead && dist(p, en) < en.radius + 10) { damageEnemy(en, p.dmg, {}); G.projectiles.splice(i, 1); break; }
      }
      if (p.life <= 0) G.projectiles.splice(i, 1);
    }
  }

  // ---------------------------------------------------------------- npc ambient
  function updateNPCs(dt) {
    for (const n of G.npcs.concat(G.crowd)) {
      n.timer -= dt;
      if (n.wander && n.timer <= 0 && !n.talking) {
        n.timer = rand(2.4, 6);
        const a = Math.random() * TAU, r = Math.random() * n.wander * 26;
        n.target = [n.home[0] + Math.cos(a) * r, n.home[1] + Math.sin(a) * r];
      }
      if (n.target) {
        const dx = n.target[0] - n.x, dy = n.target[1] - n.y, d = Math.hypot(dx, dy);
        if (d < 4) { n.target = null; n.speed = 0; }
        else { const sp = 42; n.x += dx / d * sp * dt; n.y += dy / d * sp * dt; n.fx = dx / d; n.fy = dy / d; n.phase += dt * 7; n.speed = sp; }
      } else n.speed = 0;
      const p = G.player;
      if (p && dist(n, p) < 110) { n.showName = true; } else n.showName = false;
      n.interactGlow = p && dist(n, p) < 78 && G.mode === 'play';
    }
    // quest markers
    for (const n of G.npcs) {
      n.questMark = null;
      if (n.npcId === 'lyra' && (!G.quests.mq || G.quests.mq.stage <= 1 || (G.quests.mq && G.quests.mq.stage === 4))) n.questMark = 'main';
      if (n.npcId === 'harrow' && G.flags.need_gate && !G.flags.gate_open) n.questMark = 'main';
      if (n.npcId === 'kaelen' && G.flags.mq_stage >= 2 && G.flags.mq_stage < 5) n.questMark = 'main';
      if (n.npcId === 'rooke' && (!G.flags.rooke_boots || (G.flags.boots_delivered && !G.flags.boots_returned))) n.questMark = 'side';
      if (n.npcId === 'hetty' && (!G.flags.hetty_crates || G.flags.crates_heard && !G.flags.hetty_paid)) n.questMark = 'side';
      if (n.npcId === 'sable' && (!G.flags.studio_met || G.flags.stones_done && !G.flags.stones_rewarded)) n.questMark = 'side';
      if (n.npcId === 'orla' && G.inv.boots) n.questMark = 'side';
      if (n.npcId === 'vane' && G.flags.crates_heard && !G.flags.vane_told) n.questMark = 'main';
    }
  }

  // ---------------------------------------------------------------- interaction
  function npcNear() {
    let best = null, bd = 78;
    for (const n of G.npcs.concat(G.crowd)) {
      const d = dist(n, G.player);
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }
  function interactTarget() {
    if (!G.zone) return null;
    const npc = npcNear();
    const it = W.nearest(G.zone, G.player.x, G.player.y, 84);
    if (npc && (!it || dist(npc, G.player) < 78)) return { kind: 'npc', npc };
    return it;
  }

  function interact() {
    if (G.mode !== 'play') return;
    if (G.net.role === 'guest' && G.net.connected) { toast('Your friend speaks for this Reach. Stay close; you share the road and the fight.', 'voice'); return; }
    const t = interactTarget();
    if (!t) { toast('Nothing within reach.', 'voice'); return; }
    if (t.kind === 'npc') { openNPC(t.npc); return; }
    if (G.net.role === 'guest') { toast('In your friend\'s world, only they can speak for the Reach.', 'voice'); }
    switch (t.kind) {
      case 'pickup': if (t.data.hidden && !G.player.lamp) { toast('Nothing within reach.', 'voice'); break; } takePickup(t); break;
      case 'lamp': restAt(t); break;
      case 'gate': useGate(t); break;
      case 'bench': if (RES.UI) RES.UI.openMenu('craft'); break;
      case 'notice': if (RES.UI) RES.UI.openMenu('codex'); break;
      case 'sign': toast(t.data.text || 'A weathered sign.', 'voice'); break;
      case 'stone': knockStone(t); break;
      case 'crates': listenCrates(t); break;
      case 'coil': takeCoil(t); break;
      case 'bossgate': tryBoss(t); break;
      case 'shade': toast('A cold spot in the grass. The Hush is thin here.', 'voice'); E.screenFlash(140, 160, 190, .18, .5); break;
      default:
        if (RES.STORY && RES.STORY.interact && RES.STORY.interact(t, g)) break;
        toast('Nothing happens.', 'voice');
    }
  }

  function openNPC(npc) {
    if (!npc) return;
    if (!Number.isFinite(npc.x) && Array.isArray(npc.pos)) { npc.x = npc.pos[0]; npc.y = npc.pos[1]; }
    if (npc.kind === 'crowd') {
      toast(npc.lines[(Math.random() * npc.lines.length) | 0], 'voice');
      delete npc.target;
      return;
    }
    const tree = C.DIALOGUES[npc.tree];
    if (!tree) { toast(npc.name + ' has nothing to say.', 'voice'); return; }
    if (npc.tree === 'rooke' && G.flags.boots_delivered) G.flags.boots_returned = 1;
    const start = typeof tree.start === 'function' ? tree.start(g) : 'first';
    G.dialogue = { tree: npc.tree, node: start, npc, typed: 0, history: [] };
    G.prevMode = G.mode; G.mode = 'dialogue';
    npc.talking = true;
    const node = tree.nodes[start];
    enterNode(node, start);
    E.cameraTo((npc.x + G.player.x) / 2, (npc.y + G.player.y) / 2 - 30, 1.32);
    if (RES.UI) RES.UI.openDialogue(npc, node);
    save();
  }

  function enterNode(node, id) {
    if (!node) return;
    // small authored rewards attached to nodes
    if (G.dialogue && G.dialogue.tree === 'rooke' && id === 'boots_done' && !G.flags.rooke_thanks) {
      G.flags.rooke_thanks = 1; giveItem('tonic', 2);
    }
    if (G.dialogue && G.dialogue.tree === 'finale' && id === 'save') G.flags.finale_choice = 'save';
    if (node.effect) node.effect(g);
  }

  function nodeText(node) { return typeof node.text === 'function' ? node.text(g) : node.text; }

  function availableChoices(node) {
    if (!node || !node.choices) return [];
    return node.choices.filter(c => !c.if || c.if(g));
  }

  function choose(i) {
    if (!G.dialogue) return;
    const tree = C.DIALOGUES[G.dialogue.tree], node = tree.nodes[G.dialogue.node];
    const choices = availableChoices(node);
    const c = choices[i];
    if (!c) return;
    if (c.do) c.do(g);
    sfx('ui');
    if (c.to === null || c.to === undefined) { endDialogue(); return; }
    const next = tree.nodes[c.to];
    if (!next) { endDialogue(); return; }
    G.dialogue.node = c.to;
    enterNode(next, c.to);
    if (RES.UI) RES.UI.openDialogue(G.dialogue.npc, next);
    save();
  }

  function advance() {
    if (!G.dialogue) return;
    const tree = C.DIALOGUES[G.dialogue.tree], node = tree.nodes[G.dialogue.node];
    if (node.choices && availableChoices(node).length) return;
    if (node.next === null) { endDialogue(); return; }
    let nid = typeof node.next === 'function' ? node.next(g) : node.next;
    if (!nid) { endDialogue(); return; }
    const next = tree.nodes[nid];
    if (!next) { endDialogue(); return; }
    G.dialogue.node = nid;
    enterNode(next, nid);
    if (RES.UI) RES.UI.openDialogue(G.dialogue.npc, next);
  }

  function endDialogue() {
    const wasFinale = G.dialogue && G.dialogue.tree === 'finale';
    G.mode = 'play';
    if (G.dialogue && G.dialogue.npc) G.dialogue.npc.talking = false;
    G.dialogue = null;
    E.cameraTo(G.player.x, G.player.y - 30, 1.05);
    if (RES.UI) RES.UI.closeDialogue();
    if (wasFinale) {
      let key = 'save';
      if (G.flags.ending_consortium) key = 'consortium';
      else if (G.flags.ending_rite) key = 'rite';
      else if (G.flags.finale_choice === 'save') key = 'save';
      endGame(key);
    }
    save();
  }

  // ---------------------------------------------------------------- world actions
  function restAt(t) {
    const p = G.player;
    p.hp = p.maxHp; p.voice = p.maxVoice; p.stamina = p.maxStamina;
    p.usedUnbroken = 0;
    if (G.skills.h_watch) { G.inv.tonic = (G.inv.tonic || 0) + 1; }
    // a night's rest mends the companion: fully with Long Watch, most of the way without
    for (const m of [G.companion].concat(G.followers || [])) if (m) { m.hp = G.skills.h_watch ? m.maxHp : Math.max(m.hp, Math.round(m.maxHp * .6)); m.voice = m.maxVoice; }
    { const P = ensureParty(); for (const id of P.roster) { const st = memberStats(id); if (st && !P.active.includes(id)) { P.hp[id] = st.maxHp; P.voice[id] = st.maxVoice; } } }
    storePartyVitals();
    G.narrow = 50;
    G.lastLamp = { zone: G.zoneKey, x: t.x, y: t.y + 26 };
    G.world.tod = .3; G.world.day++;
    for (const en of G.enemies) { if (!en.boss && !en.dead) { en.hp = en.maxHp; en.state = 'idle'; en.poise = en.maxPoise; } }
    for (const it of G.zone.interact) { if (it.kind === 'pickup') { it.taken = false; delete G.world.taken[G.zoneKey + ':' + it.data.pos.join(',')]; } }
    E.screenFlash(255, 240, 200, .3, .9); E.shake(.1, .3);
    sfx('heal');
    toast('You rest until dawn. The lamp is warm.', 'good');
    if (RES.STORY && RES.STORY.emit) RES.STORY.emit('rest', t, g);
    if (RES.UI) RES.UI.fade(false);
    save();
  }

  function useGate(t) {
    const gd = t.data;
    if (gd.to === 'grove' && !G.flags.grove_open && G.flags.stones_done && G.flags.stones_rewarded) {
      G.flags.grove_open = 1;
      if (!G.unlocked.includes('grove')) G.unlocked.push('grove');
    }
    const needOk = typeof gd.need === 'function' ? gd.need(g) : (!gd.need || G.flags[gd.need]);
    if (!needOk) { toast(typeof gd.lockedText === 'function' ? gd.lockedText(g) : (gd.lockedText || 'Locked.'), 'bad'); sfx('ui'); return; }
    if (gd.onUse && gd.onUse(g) === false) return;
    if (gd.to === 'deepgrove' && !G.flags.deepgrove_open) { G.flags.deepgrove_open = 1; }
    travel(gd.to, gd.tx, gd.ty);
  }

  function takePickup(t) {
    if (t.taken) return;
    t.taken = true;
    const id = t.data.item, n = (t.data.n || 1) * (G.skills.h_forager ? 2 : 1);
    const key = G.zoneKey + ':' + t.data.pos.join(',');
    G.world.taken[key] = G.world.day + (t.data.respawn || 3);
    giveItem(id, n);
    E.burst(t.x, t.y - 20, 12, { col: '#ffd98a', speed: 70, glow: true, up: 30 });
    sfx('pickup');
    save();
  }

  function knockStone(t) {
    if (!G.quests.stones || G.quests.stones.done) { toast('The stone gives a low note and is silent.', 'voice'); return; }
    const order = C.STONES.order;
    G.stoneProgress = G.stoneProgress || [];
    const n = t.data.n;
    const expected = order[G.stoneProgress.length];
    sfx('song', 'root');
    E.shockwave(t.x, t.y, 6, 80, '#c0a6ff', .7, 3);
    E.noteFx(t.x, t.y - 30, '#c0a6ff');
    if (n === expected) {
      G.stoneProgress.push(n);
      toast('The stone answers: ' + n + '.', 'good');
      if (G.stoneProgress.length === order.length) {
        G.flags.stones_done = 1;
        stageQuest('stones', 1);
        toast('The whole flock sounds at once, and the grass lies flat.', 'gold');
        E.shake(.35, .8); E.screenFlash(200, 180, 255, .3, 1);
        for (const st of C.STONES.list) E.shockwave(st.pos[0], st.pos[1], 8, 150, '#c0a6ff', 1.2, 3);
        addXp(100); save();
      }
    } else {
      G.stoneProgress = [];
      toast('The flock goes quiet. Start again: three, one, five, two, four.', 'bad');
      E.shake(.15, .2);
    }
  }

  function listenCrates(t) {
    if (!G.quests.crates || G.flags.crates_heard) { toast('The crates are silent. Whatever was in them is somewhere else now.', 'voice'); return; }
    G.flags.crates_heard = 1;
    stageQuest('crates', 1);
    toast('Through the wood, very small: "...Annet Sowerby. Six years old."', 'voice');
    E.screenFlash(150, 180, 200, .2, .8);
    sfx('tell');
    save();
  }

  function takeCoil(t) {
    if (G.flags.coil_taken) { toast('The bench is empty.', 'voice'); return; }
    G.flags.coil_taken = 1;
    giveItem('coil', 1);
    stageQuest('mq', 4);
    t.disabled = true;
    toast('The reverse-phase coil. It sings against the lamp.', 'gold');
    E.burst(t.x, t.y - 30, 30, { col: '#8ee6d2', speed: 100, glow: true, life: 1.2 });
    E.shockwave(t.x, t.y, 10, 140, '#8ee6d2', .8, 3);
    save();
  }

  function tryBoss(t) {
    if (G.flags.boss_down) { toast('The Casing is quiet. Only the wind through the brass.', 'voice'); return; }
    if (!G.flags.coil_done) { toast(t.data.lockedText || 'The roots hold the way shut.', 'bad'); return; }
    startBoss();
  }

  function startBoss() {
    if (G.bossActive || G.battle) return;
    G.bossActive = true; G.bossBar = true;
    const z = G.zone;
    if (z.roots) { z.roots.disabled = true; z.roots.alpha = 0; }
    z.colliders = z.colliders.filter(c => c.kind !== 'roots');
    const en = makeEnemy('wearer', 1100, 700);
    en.boss = true; en.hp = en.maxHp = 620 + (G.player.level - 1) * 48;
    en.name = 'The Wearer';
    G.enemies.push(en); G.boss = en;
    E.shake(.6, 1); E.screenFlash(160, 220, 200, .35, 1); sfx('boss');
    if (RES.UI) { RES.UI.cinema(true); }
    toast('The Wearer is here. It has been practising your voice.', 'bad');
    startBattle([en], { boss: true });
  }

  function endGame(key) {
    const end = C.ENDINGS[key] || C.ENDINGS.save;
    G.mode = 'ending'; G.flags.ended = key;
    if (G.quests.mq) G.quests.mq.done = true;
    save();
    if (RES.UI) RES.UI.ending(end, key);
  }

  // ---------------------------------------------------------------- crafting & skills
  function craft(recipeId) {
    const r = C.RECIPES.find(x => x.id === recipeId);
    if (!r) return false;
    if (G.net.role === 'guest') { toast('Only the host can work the bench.', 'voice'); return false; }
    const nearBench = G.zoneKey === C.BENCH.zone && Math.hypot(G.player.x - C.BENCH.pos[0], G.player.y - C.BENCH.pos[1]) < 200;
    const field = !!G.skills.h_field && r.kind === 'use';
    if (!nearBench && !field) { toast('You need the tannery bench — or the Fieldcraft skill for salves.', 'bad'); return false; }
    for (const [id, n] of r.mats) if (!hasItem(id, n)) { toast('You lack ' + item(id).name + '.', 'bad'); return false; }
    for (const [id, n] of r.mats) takeItem(id, n);
    giveItem(r.out[0], r.out[1]);
    sfx('banner'); E.screenFlash(255, 220, 160, .12, .4);
    toast('Made: ' + item(r.out[0]).name + ' ×' + r.out[1], 'gold');
    save(); return true;
  }

  function learnSkill(id) {
    const s = C.SKILLS[id];
    if (!s || G.skills[id]) return false;
    if (G.player.points <= 0) { toast('No skill points. Level up, or find a teacher.', 'bad'); return false; }
    for (const req of s.req) if (!G.skills[req]) { toast('That path is not open yet.', 'bad'); return false; }
    const branchTaken = Object.keys(C.SKILLS).filter(k => C.SKILLS[k].branch === s.branch && G.skills[k]);
    if (branchTaken.length && s.tier > Math.max(...branchTaken.map(k => C.SKILLS[k].tier)) + 1 && !s.req.every(r => G.skills[r])) { toast('Take the path in order.', 'bad'); return false; }
    G.skills[id] = 1; G.player.points--;
    toast('Learned: ' + s.name, 'gold'); sfx('banner');
    E.screenFlash(255, 220, 160, .15, .5);
    if (id === 's_breath') { G.player.maxVoice += 30; G.player.voice += 30; }
    if (id === 'h_lamp') G.player.lamp = true;
    if (RES.UI) RES.UI.refreshHUD();
    save(); return true;
  }

  function equipItem(id) {
    const it = item(id);
    if (it.kind === 'weapon') {
      G.equip.weapon = id; G.player.weapon = id; toast('Equipped ' + it.name, 'good');
      if (/spear|maul|crossbow/.test(id) && G.equip.off) { G.equip.off = null; G.player.weaponOff = null; toast('Two hands: the shield goes on your back.', 'voice'); }
    }
    else if (it.kind === 'armor') {
      const slot = it.slot === 'off' ? 'off' : it.slot === 'head' || it.slot === 'hands' || it.slot === 'feet' ? it.slot : 'armor';
      if (slot === 'off' && C.ITEMS[G.equip.weapon] && /spear|maul|crossbow/.test(G.equip.weapon)) { toast('Two hands on that weapon. No room for a shield.', 'bad'); return; }
      G.equip[slot] = G.equip[slot] === id && slot !== 'armor' ? null : id;
      G.player.weaponOff = G.equip.off === 'kite' ? 'kite' : G.equip.off ? 'buckler' : null;
      toast('Wearing ' + it.name, 'good');
    } else if (it.kind === 'ward') { G.equip.charm = id; toast('Wearing ' + it.name, 'good'); }
    sfx('ui'); save();
  }

  // what a trader pays: half the item's worth, rounded up; quest goods and what you wear are not for sale
  function sellPrice(id) {
    const it = item(id);
    if (!it.value || it.kind === 'quest' || it.kind === 'gold') return 0;
    if (isEquipped(id)) return 0;
    return Math.max(1, Math.ceil(it.value / 2));
  }
  function buyItem(id, price) {
    if (!G.player || !(price > 0)) return false;
    if (G.player.gold < price) { toast('Not enough sovereigns.', 'bad'); return false; }
    G.player.gold -= price; giveItem(id, item(id).kind === 'use' && id === 'pellets' ? 3 : 1);
    toast('Bought ' + item(id).name + '.', 'gold'); sfx('pickup'); save(); return true;
  }
  function sellItem(id) {
    const price = sellPrice(id);
    if (!price || !hasItem(id)) return false;
    takeItem(id, 1); G.player.gold += price;
    toast('Sold ' + item(id).name + ' for ' + price + ' sovereigns.', 'gold'); sfx('pickup');
    save(); return true;
  }

  function useItem(id) {
    const it = item(id);
    if (!it || !hasItem(id)) return;
    if (it.heal) { G.player.hp = Math.min(G.player.maxHp, G.player.hp + it.heal); E.floatText(G.player.x, G.player.y - 80, '+' + it.heal, '#b6e59a', 'heal'); takeItem(id, 1); sfx('heal'); }
    else if (it.voice) { G.player.voice = Math.min(G.player.maxVoice, G.player.voice + it.voice); E.floatText(G.player.x, G.player.y - 80, '+' + it.voice + ' voice', '#8ee6d2', 'heal'); takeItem(id, 1); sfx('heal'); }
    else if (id === 'lure') {
      // thrown a little way ahead, so the listeners gather there and not on you
      const pl = G.player, throwTo = W.collide(G.zone, pl.x + (pl.fx || 0) * 190, pl.y + (pl.fy || 1) * 150, 8);
      G.lure = { x: throwTo.x, y: throwTo.y, t: 14 }; pushNarrow(8);
      takeItem(id, 1); toast('The reed lies where it lands and begins to sing.', 'voice');
      for (const en of G.enemies) if (!en.dead && !en.boss && dist(en, G.player) < 500) { en.state = 'idle'; }
      G.encounterCd = Math.max(G.encounterCd, 1.5);
      sfx('song', 'root');
    } else if (id === 'whistle') {
      G.ward = 30; pushNarrow(-15); takeItem(id, 1); toast('The whistle keeps the Hush off for half a minute. The Quiet will not hear you.', 'good'); sfx('song', 'root');
      for (const en of G.enemies) if (en.type === 'quiet' && !en.dead) en.state = 'idle';
    } else if (id === 'sap_list') {
      if (RES.UI) RES.UI.sapChoice();
    } else toast(it.desc || 'Nothing happens.', 'voice');
    if (RES.UI) RES.UI.refreshHUD();
    save();
  }

  function resolveSap(choice) {
    if (!hasItem('sap_list')) return;
    takeItem('sap_list', 1);
    G.flags.sap_done = 1; finishQuest('sap');
    if (choice === 'burn') {
      G.flags.sap_burned = 1; G.player.points += 1;
      toast('You burn the list in the tannery fire. One more choice of your own.', 'good');
      E.screenFlash(255, 170, 90, .2, .8); sfx('heal');
    } else {
      G.player.gold += 80; G.affinity.vosk = (G.affinity.vosk || 0) + 2;
      G.flags.sap_given = 1;
      toast('The Inquisitor pays you 80 sovereigns and does not write your name down.', 'bad');
      sfx('ui');
    }
    if (RES.UI) { RES.UI.closeSap(); RES.UI.refreshHUD(); }
    save();
  }

  // ---------------------------------------------------------------- camera & actors
  function cameraUpdate(dt) {
    if (G.mode === 'battle' && G.battle) {
      const b = G.battle;
      let cx = 0, cy = 0, n = 0;
      for (const c of b.all) { cx += c.pos.x; cy += c.pos.y; n++; }
      const narrow = E.view && E.view.cssW < 720;
      E.cameraTo(cx / Math.max(1, n) + (narrow ? 0 : 40), cy / Math.max(1, n) - 50, narrow ? 1.08 : 1.58);
      return;
    }
    if (G.mode === 'title') {
      G.titleTimer += dt;
      const t = G.titleTimer * .06;
      const cx = 1500 + Math.sin(t) * 260, cy = 980 + Math.cos(t * .7) * 120;
      E.cameraTo(cx, cy, 1.12 + Math.sin(t * .4) * .04);
      return;
    }
    if (!G.player) return;
    if (G.mode === 'dialogue' || G.mode === 'menu') return;
    const p = G.player;
    const aimLead = 0;
    let tx = p.x + G.aim.x * 18, ty = p.y - 30 + G.aim.y * 12;
    if (G.lockTarget && !G.lockTarget.dead) { tx = lerp(p.x, G.lockTarget.x, .35); ty = lerp(p.y, G.lockTarget.y, .35) - 40; }
    if (G.boss && !G.boss.dead) { tx = lerp(p.x, G.boss.x, .22); ty = lerp(p.y, G.boss.y, .2) - 30; }
    E.cameraTo(tx, ty, G.lockTarget ? 1.08 : 1.02);
  }

  function updatePlayer(dt) {
    const p = G.player;
    if (!p || p.dead) return;
    p.hurtT = Math.max(0, p.hurtT - dt);
    p.parryT = Math.max(0, p.parryT - dt);
    p.riposteT = Math.max(0, p.riposteT - dt);
    p.ward = Math.max(0, p.ward - dt);
    p.comboT = Math.max(0, p.comboT - dt); if (p.comboT <= 0) p.combo = 0;
    for (const k in p.cooldowns) p.cooldowns[k] = Math.max(0, p.cooldowns[k] - dt);
    // stamina
    if (!p.guarding) p.staminaDelay = Math.max(0, p.staminaDelay - dt);
    if (p.staminaDelay <= 0) p.stamina = Math.min(p.maxStamina, p.stamina + (G.skills.h_second ? 34 : 20) * dt);
    p.voice = Math.min(p.maxVoice, p.voice + 1.1 * dt);
    if (p.shield > 0) p.shield = Math.max(0, p.shield - dt);
    // action
    if (p.action) {
      p.actionT += dt / p.actionDur;
      if (p.action === 'cast' && !p.hitDone && p.actionT > .46) { p.hitDone = true; resolveSong(p.castSong); }
      if ((p.action.startsWith('light') || p.action === 'heavy') && !p.hitDone && p.actionT > (p.action === 'heavy' ? .5 : .4)) { p.hitDone = true; doHit(p.action === 'heavy'); }
      if (p.actionT >= 1) { p.action = ''; p.actionT = 0; p.castSong = null; }
    }
    if (p.hitstun > 0) { p.hitstun -= dt; return; }
    // dodge
    if (p.dodging > 0) {
      p.dodging -= dt;
      const sp = 430 * (G.skills.h_nine ? 1.1 : 1);
      const nx = p.x + p.dodgeDir[0] * sp * dt, ny = p.y + p.dodgeDir[1] * sp * dt;
      const c = W.collide(G.zone, nx, ny, p.radius); p.x = c.x; p.y = c.y;
      if (Math.random() < .4) E.dust(p.x, p.y, 1);
      return;
    }
    // input movement
    const inp = G.input;
    let mx = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    let my = (inp.down ? 1 : 0) - (inp.up ? 1 : 0);
    const len = Math.hypot(mx, my);
    const moving = len > 0;
    let sp = 172 * (C.CALLINGS[p.callingId] ? C.CALLINGS[p.callingId].speed : 1) * (G.skills.h_step ? 1.15 : 1);
    if (p.guarding) sp *= .45;
    if (p.action) sp *= p.action === 'cast' ? .18 : .5;
    const water = W.waterAt(G.zone, p.x, p.y);
    sp *= water;
    if (moving) {
      mx /= len; my /= len;
      const nx = p.x + mx * sp * dt, ny = p.y + my * sp * dt;
      const c = W.collide(G.zone, nx, ny, p.radius);
      if (Math.abs(c.x - nx) > .1 || Math.abs(c.y - ny) > .1) { /* bumped */ }
      p.x = c.x; p.y = c.y;
      p.phase += dt * (sp / 18);
      p.speed = sp;
      if (water < 1 && Math.random() < dt * 8) E.addParticle({ x: p.x + rand(-8, 8), y: p.y - 2, vx: rand(-30, 30), vy: rand(-30, -5), life: .5, max: .5, size: 2, col: 'rgba(180,230,220,.6)', type: 'dot', grav: 60 });
    } else p.speed = 0;
    if (moving !== !!p.wasMoving) p.lurchT = moving ? .22 : -.22;
    p.wasMoving = moving;
    if (p.lurchT) p.lurchT = p.lurchT > 0 ? Math.max(0, p.lurchT - dt) : Math.min(0, p.lurchT + dt);
    // facing: the way you walk. The cursor only turns you toward a locked target.
    if (moving) { p.fx = mx; p.fy = my; }
    else if (G.lockTarget && !G.lockTarget.dead) { const ang = aimAngle(); p.fx = Math.cos(ang); p.fy = Math.sin(ang); }
    G.aim.x = p.fx; G.aim.y = p.fy;
    // guard held
    p.guarding = !!inp.guard && p.stamina > 0 && !p.action;
    if (p.guarding) { p.stamina -= 6 * dt; p.staminaDelay = .4; }
    // footsteps
    if (p.speed > 20) {
      p.stepT = (p.stepT || 0) + dt;
      const interval = p.speed > 240 ? .24 : .36;
      if (p.stepT > interval) { p.stepT = 0; sfx('step', water < 1 ? 'water' : G.zoneKey === 'oakhaven' ? 'stone' : 'grass'); E.dust(p.x, p.y, 1, water < 1 ? 'rgba(170,220,210,.4)' : 'rgba(180,165,130,.3)'); }
    }
    // interact
    if (inp.interact) { interact(); inp.interact = false; }
  }

  function startDodge() {
    const p = G.player;
    if (!p || p.dead || p.action || p.dodging > 0) return;
    const cost = G.skills.h_nine ? 16 : 23;
    if (p.stamina < cost) { toast('Not enough breath to roll.', 'bad'); return; }
    p.stamina -= cost; p.staminaDelay = .7;
    let mx = (G.input.right ? 1 : 0) - (G.input.left ? 1 : 0);
    let my = (G.input.down ? 1 : 0) - (G.input.up ? 1 : 0);
    if (!mx && !my) { mx = G.aim.x; my = G.aim.y; }
    const l = Math.hypot(mx, my) || 1;
    p.dodgeDir = [mx / l, my / l]; p.dodging = .30; p.parryT = 0;
    p.fx = p.dodgeDir[0]; p.fy = p.dodgeDir[1];
    sfx('swing'); E.dust(p.x, p.y, 6);
  }

  function setGuard(v) {
    const p = G.player;
    if (!p || p.dead) return;
    if (v && !p.guarding) { p.parryT = .2; p.guarding = true; sfx('ui'); }
    if (!v) p.guarding = false;
  }

  function toggleLock() {
    const p = G.player;
    const targets = G.enemies.filter(e => !e.dead && dist(e, p) < 340);
    if (!targets.length) { G.lockTarget = null; toast('Nothing to lock onto.', 'voice'); return; }
    targets.sort((a, b) => dist(a, p) - dist(b, p));
    if (!G.lockTarget) { G.lockTarget = targets[0]; }
    else { const i = targets.indexOf(G.lockTarget); G.lockTarget = targets[(i + 1) % targets.length]; }
    sfx('ui');
    if (RES.UI) RES.UI.refreshHUD();
  }

  function companionCommand(which) {
    if (!G.companion) { toast('You travel alone.', 'voice'); return; }
    if (G.companion.hp <= 0) { toast(G.companion.name + ' is down.', 'bad'); return; }
    if (which === 'ability') {
      if (G.companion.id === 'lyra') {
        if (G.companion.cds.ability > 0) { toast('She is still holding the note.', 'voice'); return; }
        G.companion.cds.ability = 12;
        G.player.hp = Math.min(G.player.maxHp, G.player.hp + 45);
        G.companion.action = 'cast'; G.companion.actionT = 0;
        E.shockwave(G.player.x, G.player.y, 10, 120, '#8ee6d2', .8, 3);
        E.floatText(G.player.x, G.player.y - 80, '+45', '#b6e59a', 'heal');
        sfx('heal'); toast('Lyra holds the tending note.', 'voice');
      } else {
        if (G.net.role === 'guest' && G.net.connected) { toast('Your friend keeps the fight in this Reach.', 'voice'); return; }
        const t = G.lockTarget && !G.lockTarget.dead ? G.lockTarget : G.enemies.filter(e => !e.dead).sort((a, b) => dist(a, G.player) - dist(b, G.player))[0];
        if (!t) { toast('Nothing within reach.', 'voice'); return; }
        if (G.companion.cds.ability > 0) { toast('Kaelen is still drawing.', 'voice'); return; }
        G.companion.cds.ability = 9;
        const a = Math.atan2(t.y - G.companion.y, t.x - G.companion.x);
        G.companion.x = t.x - Math.cos(a) * 36; G.companion.y = t.y - Math.sin(a) * 36;
        damageEnemy(t, 46 + G.player.level * 3, { heavy: true });
        t.staggerT = 2.4; t.state = 'stagger'; t.atk = null;
        E.slash(t.x, t.y - 40, a, 60, 1.6, '#9ff5e4', .3, 12);
        E.shockwave(t.x, t.y, 10, 110, '#9ff5e4', .6, 3);
        sfx('parry'); toast('Kaelen uses the Dissonant Blade.', 'voice');
      }
    } else {
      G.companion.mode = G.companion.mode === 'follow' ? 'wait' : 'follow';
      toast(G.companion.name + (G.companion.mode === 'wait' ? ' will wait here.' : ' follows.'), 'voice');
    }
    if (RES.UI) RES.UI.refreshHUD();
  }

  // ================================================================
  //  TURN-BASED BATTLE — Final Fantasy bones, painted in the Reach.
  //  Exploration stays live; contact opens a command battle on a
  //  close, y-sorted stage. Party, songs, items, guard, flee, boss.
  // ================================================================
  const BATTLE_LAYOUT = {
    party: [[100, 24], [168, -46], [176, 96], [244, 22]],
    enemy: [[-104, 20], [-184, -44], [-96, -104], [-196, 88]],
  };
  // Battles are staged on open ground, not wherever a doorway happens to be.
  const BATTLE_STAGE = {
    oakhaven: [1180, 1310], reach: [1620, 1750], depot: [920, 640], grove: [1640, 1120], deepgrove: [1640, 1540],
  };
  const ABILITY = {
    blade: ['glass_cut', 'Glass Cut'], cantor: ['tending_chorus', 'Tending Chorus'], corsair: ['glass_shot', 'Glass Shot'],
    archivist: ['read_name', 'Read the Name'], penitent: ['glass_fire', 'Glass-Fire'], quarry: ['quarry_blow', 'Quarry Blow'],
  };
  // What each art strikes with, how hard, how many break notes it cracks, and whether it is thrown from where you stand.
  const ARTS = {
    glass_cut: { type: 'glass', mult: 1.6, cracks: 2, desc: 'A glass edge: cracks two notes' },
    glass_shot: { type: 'glass', mult: 1.6, cracks: 1, ranged: true, desc: 'Spends a pellet; breaks hounds' },
    read_name: { type: 'name', mult: 1.4, cracks: 1, ranged: true, desc: 'Names a foe; no voice' },
    glass_fire: { type: 'fire', mult: 1.5, cracks: 1, burn: true, desc: 'Burns for three rounds' },
    quarry_blow: { type: 'heavy', mult: 2.0, cracks: 1, armour: true, desc: 'Heavy; cracks armour twice' },
    dissonant_slash: { type: 'heavy', mult: 2.2, cracks: 1, desc: 'A heavier art' },
    release_valve: { type: 'heavy', mult: 1.7, cracks: 2, armour: true, desc: 'Scalding steam: cracks armour' },
    broadside: { type: 'glass', mult: .85, cracks: 1, ranged: true, all: true, desc: 'Every pistol at once: the whole line' },
    boarding_hook: { type: 'heavy', mult: 1.3, cracks: 1, stun: true, desc: 'Hooks a foe off its feet: it loses a turn' },
    toll: { type: 'heavy', mult: 1.5, cracks: 2, desc: 'A bell-bronze toll' },
  };
  // the healing arts, and how strongly each mends the whole line
  const HEAL_ARTS = { tending_chorus: 1, breathed_root: .6, ruined_chorus: 1.35 };
  const RANGED_ARTS = { glass_shot: 1, read_name: 1, broadside: 1 };
  const RANGED_FOES = { proctor: 1, quiet: 1 };
  // Break notes: every foe has a row of notes, each a way to hurt it; crack them all and it is Shattered.
  const NOTES = {
    hound: { n: 3, weak: ['glass', 'song'] },
    legionnaire: { n: 4, weak: ['name', 'heavy'] },
    proctor: { n: 3, weak: ['song', 'blade'] },
    golem: { n: 5, weak: ['heavy', 'fire'] },
    quiet: { n: 3, weak: ['blade', 'heavy'], immune: ['song', 'glass'] },
    mite: { n: 2, weak: ['song', 'fire'] },
    wearer: { n: 6, weak: ['name', 'glass', 'heavy'] },
  };
  const ARMOURED = { legionnaire: 1, golem: 1, wearer: 1, aegis: 1, marine: 1 };
  const BREATH_MAX = 5, BOOST_MAX = 3;
  // regular foes are leaner in the line than on the road, so a field fight runs three to six rounds
  const FOE_HP = { regular: .9 };
  const WEAPON_TYPE = { maul: 'heavy', mace: 'heavy', tollhammer: 'heavy', axe: 'heavy', pistol: 'glass', glassblade: 'glass' };

  function songCost(a, s) {
    return Math.round(s.cost * (G.skills.s_breath ? .8 : 1) * (G.equip.charm === 'fork_charm' ? .9 : 1) * (a.isPlayer && G.callingId === 'cantor' ? .8 : 1));
  }
  function inNarrowBand() { return G.narrow >= 35 && G.narrow <= 65; }
  function pushNarrow(n) { G.narrow = clamp((G.narrow == null ? 50 : G.narrow) + n, 0, 100); }

  function makePartyMember() {
    const p = G.player;
    const call = C.CALLINGS[p.callingId] || C.CALLINGS.blade;
    const ab = ABILITY[p.callingId] || ABILITY.blade;
    return {
      side: 'party', id: 'p_player', role: 'player', isPlayer: true, name: G.name,
      look: p.look, weapon: p.weapon, level: p.level,
      hp: Math.max(0, p.hp), maxHp: p.maxHp, voice: p.voice, maxVoice: p.maxVoice,
      atk: Math.round(weaponDef().dmg * 1.35 + p.level * 2.4), strikeType: WEAPON_TYPE[G.equip.weapon] || 'blade',
      def: gearDef(), spd: Math.round(86 + (call.speed || 1) * 24),
      alive: p.hp > 0, guard: 0, ward: 0, hurtT: 0, breath: 1, shield: 0, attacks: 0,
      songs: Object.keys(SONGS).filter(songUnlocked), ability: ab[0], abilityName: ab[1],
      pos: { x: p.x + BATTLE_LAYOUT.party[0][0], y: p.y + BATTLE_LAYOUT.party[0][1], bx: p.x + BATTLE_LAYOUT.party[0][0], by: p.y + BATTLE_LAYOUT.party[0][1] },
      height: 96, seed: 1,
    };
  }

  function makeAlly(m, slot) {
    const d = partyDef(m.id); const p = G.player;
    if (!d) return null;
    const lay = BATTLE_LAYOUT.party[Math.min(slot, BATTLE_LAYOUT.party.length - 1)];
    const ab = typeof d.battleAbility === 'function' ? d.battleAbility(g) : [d.ability, d.abilityName];
    const songs = (d.songs ? (typeof d.songs === 'function' ? d.songs(g) : d.songs) : []).filter(id => SONGS[id]);
    if (G.skills.s_unison && d.sings !== false) for (const id of Object.keys(SONGS).filter(songUnlocked)) if (!songs.includes(id)) songs.push(id);
    return {
      side: 'party', id: 'p_' + m.id, memberId: m.id, role: 'companion', name: d.short || d.name, look: m.look, weapon: m.weapon,
      level: p.level, hp: m.hp, maxHp: m.maxHp, voice: m.voice, maxVoice: m.maxVoice,
      atk: Math.round(d.atk + p.level * (d.atkLv || 2.2)), def: d.def || 5, strikeType: d.strike || 'blade',
      spd: d.spd || 96, alive: m.hp > 0, guard: 0, ward: 0, hurtT: 0, breath: 1, shield: 0, attacks: 0,
      songs, ability: ab[0], abilityName: ab[1], deaf: !!d.deaf, drawAs: d.drawAs || null, reader: !!d.reader,
      pos: { x: p.x + lay[0], y: p.y + lay[1], bx: p.x + lay[0], by: p.y + lay[1] }, height: 96, seed: 3 + slot * 2,
    };
  }

  function startBattle(worldEnemies, opts) {
    if (!G.player || G.player.dead || G.battle) return false;
    const o = opts || {};
    const group = (worldEnemies || []).filter(e => e && !e.dead).slice(0, 4);
    if (!group.length) return false;
    const p = G.player;
    const boss = !!group.find(e => e.boss);
    const party = [makePartyMember()];
    for (const m of [G.companion].concat(G.followers || [])) {
      if (!m || m.hp <= 0) continue;
      const ally = makeAlly(m, party.length);
      if (ally) party.push(ally);
    }
    const ledger = G.callingId === 'archivist' || party.some(c => c.memberId === 'sable');
    const foes = group.map((en, i) => {
      const d = C.ENEMIES[en.type] || C.ENEMIES.hound;
      const lay = BATTLE_LAYOUT.enemy[i % BATTLE_LAYOUT.enemy.length];
      const hp = Math.round(en.boss ? 1000 + p.level * 90 : en.hp * FOE_HP.regular);
      const nd = NOTES[en.type] || (C.ENEMIES[en.type] && C.ENEMIES[en.type].notes) || { n: 3, weak: ['blade'] };
      return {
        side: 'enemy', id: 'f' + i, name: en.name || d.name, type: en.type, look: d.look, scale: en.scale || 1,
        hp, maxHp: hp, atk: Math.round(d.dmg * (en.boss ? 1.25 : 1)), def: Math.round(d.poise * .16),
        spd: Math.round(46 + d.speed * .4), alive: true, guard: 0, ward: 0, hurtT: 0, seed: en.seed + 17,
        boss: !!en.boss, worldRef: en, pos: { x: p.x + lay[0], y: p.y + lay[1], bx: p.x + lay[0], by: p.y + lay[1] }, height: d.height,
        phase2: false, intent: null, plan: [],
        notes: nd.n, shield: nd.n, weak: nd.weak.slice(), immune: (nd.immune || []).slice(),
        known: ledger ? nd.weak.slice() : [], shattered: false, burn: null,
      };
    });
    const stage = BATTLE_STAGE[G.zoneKey] || (C.BATTLE_STAGE_EXTRA || {})[G.zoneKey] || [p.x, p.y];
    party.forEach((c, i) => {
      const lay = BATTLE_LAYOUT.party[Math.min(i, BATTLE_LAYOUT.party.length - 1)];
      c.pos = { x: stage[0] + lay[0], y: stage[1] + lay[1], bx: stage[0] + lay[0], by: stage[1] + lay[1] };
    });
    foes.forEach((c, i) => {
      const lay = BATTLE_LAYOUT.enemy[i % BATTLE_LAYOUT.enemy.length];
      c.pos = { x: stage[0] + lay[0], y: stage[1] + lay[1], bx: stage[0] + lay[0], by: stage[1] + lay[1] };
    });
    G.battle = {
      tag: o.tag || (group.find(e => e.tag) || {}).tag || null, story: !!o.story, noFlee: !!o.noFlee, holdRounds: o.holdRounds || 0,
      party, foes, all: party.concat(foes), round: 1, queue: [], turn: 0, phase: 'intro', t: 0,
      active: null, anim: null, log: [], pending: null, boss, encounter: group, result: null,
      saved: { x: p.x, y: p.y, zone: G.zoneKey }, stage, started: Date.now(), notice: '', boost: 0, quickUsed: false,
    };
    G.mode = 'battle'; G.lockTarget = null; G.encounterCd = 2;
    pushNarrow(3);   // a fight is loud
    p.action = ''; p.guarding = false; p.speed = 0;
    if (G.companion) { G.companion.action = ''; G.companion.speed = 0; }
    rollBattleQueue(G.battle);
    E.audio.init();
    E.screenFlash(255, 236, 196, .18, .7);
    E.shake(boss ? .45 : .18, boss ? .8 : .35);
    E.cameraTo(stage[0] + 8, stage[1] - 42, (E.view && E.view.cssW < 720) ? 1.08 : 1.58, true);
    sfx(boss ? 'boss' : 'tell');
    G.battle.log.push(boss ? 'The Wearer turns toward you. It has been practising.' : 'Cacophony. The air goes tight and bright.');
    G.battle.log.push(ledger ? 'Round 1. You read their weak notes before they move.' : 'Round 1. Find the notes that break them.');
    if (ledger) {
      for (const f of foes) {
        const d = C.ENEMIES[f.type], key = 'ledger_' + f.type;
        if (!d || G.flags[key]) continue;
        G.flags[key] = 1;
        const words = { blade: 'the blade', heavy: 'heavy blows', glass: 'glass', song: 'song', name: 'its name', fire: 'glass-fire' };
        G.battle.log.push('Ledger, ' + d.name + ': ' + d.desc + ' It breaks to ' + f.weak.map(w => words[w] || w).join(' and ') + '.');
      }
    }
    if (RES.UI) { RES.UI.battleStart(G.battle); RES.UI.refreshHUD(); }
    return true;
  }

  function rollBattleQueue(b) {
    const alive = b.all.filter(c => c.alive);
    alive.sort((a, c) => (c.spd + Math.random() * 12) - (a.spd + Math.random() * 12));
    b.queue = alive; b.turn = 0;
  }

  function logLine(b, text) { b.log.push(text); if (b.log.length > 8) b.log.splice(0, b.log.length - 8); }

  // things that happen to an actor as its turn opens: burns, echoes, Breath, a Shattered foe losing its turn
  function openTurn(b, a) {
    if (a.burn && a.burn.t > 0) {
      a.burn.t--; battleDamage(a, a.burn.dmg, false, { type: 'fire', noCrack: true });
      logLine(b, a.name + ' burns.');
      if (!a.alive) return false;
    }
    if (a.side === 'party') {
      a.breath = Math.min(BREATH_MAX, (a.breath || 0) + 1 + (a.isPlayer && G.skills.h_second ? 1 : 0));
      if (a.echo) { const e = a.echo; a.echo = null; songEffect(b, a, e.id, e.power, null, true); }
    }
    if (a.side === 'enemy' && a.stunned) {
      a.stunned = 0; logLine(b, a.name + ' is still getting up.');
      return false;
    }
    if (a.side === 'enemy' && a.shattered) {
      a.shattered = false; a.shield = a.notes;
      logLine(b, a.name + ' is still ringing and cannot act. Its notes close again.');
      return false;
    }
    return true;
  }

  function beginBattleTurn(b) {
    if (!b || b.phase === 'victory' || b.phase === 'defeat' || b.phase === 'fled') return;
    if (!b.all.some(c => c.alive)) return;
    for (let tries = 0; tries < 24; tries++) {
      if (b.turn >= b.queue.length) {
        b.round++;
        b.queue = b.all.filter(c => c.alive);
        b.queue.sort((a, c) => c.spd - a.spd);
        b.turn = 0;
        // a held fight ends when the line has lasted long enough: the book's fights that are won by holding, not killing
        if (b.holdRounds && b.round > b.holdRounds) { b.held = true; battleVictory(b); return; }
        logLine(b, 'Round ' + b.round + '.' + (b.holdRounds ? ' Hold: ' + (b.holdRounds - b.round + 1) + ' more.' : ''));
      }
      const a = b.queue[b.turn];
      if (!a || !a.alive) { b.turn++; continue; }
      b.active = a; a.ward = Math.max(0, (a.ward || 0) - 1);
      if (!openTurn(b, a)) {
        if (!b.foes.some(c => c.alive)) { battleVictory(b); return; }
        if (!b.party.some(c => c.alive)) { battleDefeat(b); return; }
        b.turn++; continue;
      }
      break;
    }
    const act = b.active;
    if (!act || !act.alive) return;
    act.guard = 0;
    if (act.side === 'party') {
      b.phase = 'command'; b.t = 0; b.pending = null; b.boost = 0;
      b.autoT = (!act.isPlayer && G.party && G.party.auto) ? .5 : 0;
      b.notice = act.isPlayer ? 'Your turn.' : act.name + '\'s turn.';
      if (RES.UI) RES.UI.battleCommand(act);
    } else {
      b.phase = 'think'; b.t = 0;
      if (!act.plan || !act.plan.length) act.plan = [enemyActionFor(act, b)];
      act.action = act.plan.shift();
      if (G.skills.h_ear) act.plan = [enemyActionFor(act, b)];
      b.notice = act.name + ' is ' + act.action.foretell + '.' + foretellExtra(act, b);
      if (RES.UI) RES.UI.battleRefresh();
    }
  }

  // The Ledger shows how hard the foretold blow will land; Hollow Ear shows what comes after it.
  function foretellExtra(c, b) {
    let s = '';
    if (G.callingId === 'archivist' && c.action) {
      const tg = c.action.aoe ? b.party.find(p => p.alive) : c.action.target;
      if (tg) s += ' About ' + Math.max(1, Math.round(c.atk * (c.action.mult || 1) - tg.def * .55)) + (c.action.aoe ? ' to each of you.' : ' to ' + tg.name + '.');
    }
    if (G.skills.h_ear && c.plan && c.plan[0]) s += ' Then: ' + c.plan[0].foretell + '.';
    return s;
  }

  function enemyActionFor(c, b) {
    const alive = b.party.filter(p => p.alive);
    let target = alive[(Math.random() * alive.length) | 0] || b.party[0];
    if (b.taunt && b.taunt.alive && b.round <= (b.tauntRound || 0)) target = b.taunt;
    const act = { kind: 'enemy', target, aoe: false, mult: 1, drain: 0, label: 'strikes', foretell: 'gathering itself' };
    if (c.type === 'golem') { act.label = 'vents a wall of steam'; act.foretell = 'building pressure'; act.aoe = true; act.mult = .78; }
    else if (c.type === 'proctor') { act.label = 'reads a name aloud'; act.foretell = 'reading from the mask'; act.mult = 1.15; }
    else if (c.type === 'quiet') { act.label = 'takes the air out of the room'; act.foretell = 'swallowing sound'; act.mult = .7; act.drain = 12; }
    else if (c.type === 'mite') { act.label = 'strips the sound away'; act.foretell = 'gathering in a cloud'; act.aoe = true; act.mult = .5; }
    else if (c.type === 'legionnaire') { act.label = 'brings the bell down'; act.foretell = 'raising the bell'; act.mult = 1.25; }
    else if (c.type === 'hound') { act.label = 'lunges low'; act.foretell = 'gathering to leap'; act.mult = 1.2; }
    else if (C.ENEMIES[c.type] && C.ENEMIES[c.type].act) {
      // foes from the later chapters carry their own blows: an array is a rotation by round
      const A = C.ENEMIES[c.type].act, pick = Array.isArray(A) ? A[(b.round - 1) % A.length] : A;
      Object.assign(act, pick);
    }
    else if (c.type === 'wearer') {
      act.label = 'speaks in your voice'; act.foretell = 'listening for an answer';
      if (!c.phase2 && c.hp / c.maxHp < .55) { c.phase2 = true; act.aoe = true; act.mult = 1.1; act.label = 'sheds its borrowed chorus'; }
      else if (b.round % 3 === 0) { act.aoe = true; act.mult = .95; act.label = 'sings the whole octave at once'; }
      else act.mult = 1.15;
    }
    return act;
  }

  function battleAction(actor, action) {
    const b = G.battle; if (!b) return;
    // Breath spent on this action
    if (actor.side === 'party' && action.kind !== 'guard' && action.kind !== 'flee') {
      const boost = Math.min(b.boost || 0, actor.breath || 0, BOOST_MAX);
      action.boost = boost; actor.breath = (actor.breath || 0) - boost;
    }
    b.boost = 0;
    const hits = action.kind === 'attack' ? 1 + (action.boost || 0) : 1;
    b.anim = { actor, action, t: 0, dur: action.kind === 'guard' ? .6 : action.kind === 'flee' ? .65 : hits > 1 ? 1.0 + .22 * (hits - 1) : 1.0, hit: .38, hitDone: false, hits, hitsDone: 0 };
    b.phase = 'anim'; b.t = 0; b.pending = null; b.notice = '';
    const target = action.target ? action.target.name : (action.aoe ? 'the party' : '');
    const boosted = action.boost ? ' (Breath ' + action.boost + ')' : '';
    if (action.kind === 'guard') logLine(b, actor.name + ' sets their guard.');
    else if (action.kind === 'flee') logLine(b, actor.name + ' breaks for the open ground.');
    else if (action.kind === 'song') {
      logLine(b, actor.name + ' sings ' + (SONGS[action.id] ? SONGS[action.id].name : action.id) + boosted + '.');
      const col = action.id === 'fifth' ? '#ffd9a0' : action.id === 'name' ? '#c0a6ff' : '#8ee6d2';
      for (let i = 0; i < 10 + 4 * (action.boost || 0); i++) E.noteFx(actor.pos.x + rand(-26, 26), actor.pos.y - rand(30, 110), col);
    }
    else if (action.kind === 'item') logLine(b, actor.name + ' uses ' + item(action.id).name + (action.target && action.target.side === 'enemy' ? ' on ' + target : '') + boosted + '.');
    else if (action.kind === 'ability') logLine(b, actor.name + ' uses ' + (actor.abilityName || 'their art') + boosted + '.');
    else if (action.kind === 'enemy') logLine(b, actor.name + ' ' + action.label + (action.aoe ? '.' : ' at ' + target + '.'));
    else logLine(b, actor.name + ' strikes' + (target ? ' ' + target : '') + boosted + '.');
    if (RES.UI) RES.UI.battleRefresh();
  }

  function battleCommand(kind) {
    const b = G.battle; if (!b || b.phase !== 'command' || !b.active) return;
    const a = b.active;
    if (kind === 'attack') { b.pending = { kind: 'attack' }; b.notice = 'Choose a target.'; if (RES.UI) RES.UI.battleTargeting(); return; }
    if (kind === 'guard') { battleAction(a, { kind: 'guard' }); return; }
    if (kind === 'flee') { battleAction(a, { kind: 'flee' }); return; }
    if (kind === 'song') { b.pending = { kind: 'songMenu' }; if (RES.UI) RES.UI.battleSongMenu(); return; }
    if (kind === 'item') { b.pending = { kind: 'itemMenu' }; if (RES.UI) RES.UI.battleItemMenu(); return; }
    if (kind === 'ability') {
      if (!a.ability) return;
      // every art but the party-wide chorus strikes one foe
      if (!HEAL_ARTS[a.ability] && !(ARTS[a.ability] && ARTS[a.ability].all) && a.ability !== 'whistled_fifth' && a.ability !== 'defend_singers') { b.pending = { kind: 'ability' }; b.notice = 'Choose a target.'; if (RES.UI) RES.UI.battleTargeting(); }
      else battleAction(a, { kind: 'ability' });
    }
  }

  // Breath: how much of it the next action spends (0 to 3, never more than the actor holds)
  function battleBoost(delta) {
    const b = G.battle; if (!b || b.phase !== 'command' || !b.active) return 0;
    const cap = Math.min(BOOST_MAX, b.active.breath || 0);
    b.boost = delta === 'cycle' ? ((b.boost || 0) + 1) % (cap + 1) : clamp((b.boost || 0) + delta, 0, cap);
    if (RES.UI) RES.UI.battleRefresh();
    return b.boost;
  }

  function battleSong(id) {
    const b = G.battle; if (!b || b.phase !== 'command' || !b.active) return;
    const a = b.active, s = SONGS[id];
    if (!s || !a.songs.includes(id)) return;
    const cost = songCost(a, s);
    if (a.voice < cost) { b.notice = 'Not enough voice.'; if (RES.UI) RES.UI.battleRefresh(); return; }
    if (id === 'name') { b.pending = { kind: 'song', id, cost }; b.notice = 'Choose a name to read.'; if (RES.UI) RES.UI.battleTargeting(); return; }
    a.voice -= cost;
    battleAction(a, { kind: 'song', id });
  }

  function battleUsable(id) {
    const it = item(id);
    return !!(it.heal || it.voice || id === 'pellets');
  }
  function battleItem(id) {
    const b = G.battle; if (!b || b.phase !== 'command' || !b.active) return;
    if (!hasItem(id)) return;
    if (!battleUsable(id)) { b.notice = 'That has no use here.'; if (RES.UI) RES.UI.battleRefresh(); return; }
    b.pending = { kind: 'item', id };
    b.notice = id === 'pellets' ? 'Choose a foe to shoot.' : 'Choose who receives it.';
    if (RES.UI) RES.UI.battleTargeting();
  }

  function battleTarget(id) {
    const b = G.battle; if (!b || !b.pending || b.phase !== 'command') return;
    const target = b.all.find(c => c.id === id);
    if (!target) return;
    const pend = b.pending;
    if (pend.kind === 'item') {
      if (pend.id === 'pellets') { if (target.side !== 'enemy' || !target.alive) return; }
      else if (target.side !== 'party') return;
    } else if (target.side !== 'enemy' || !target.alive) return;
    if (pend.kind === 'song' && pend.cost) {
      if (b.active.voice < pend.cost) { b.pending = null; b.notice = 'Not enough voice.'; if (RES.UI) RES.UI.battleRefresh(); return; }
      b.active.voice -= pend.cost;
    }
    b.pending = null;
    battleAction(b.active, Object.assign({}, pend, { target }));
  }

  function battleBack() {
    const b = G.battle; if (!b) return;
    b.pending = null; b.notice = 'Choose an action.';
    if (RES.UI) { RES.UI.battleCommand(b.active); RES.UI.battleRefresh(); }
  }

  // ---- striking: types, break notes, shattering
  function strike(b, a, t, amount, opts) {
    const o = opts || {};
    if (!t || !t.alive) return 0;
    let dmg = amount, cracks = o.cracks == null ? 1 : o.cracks;
    if (t.side === 'enemy') {
      const type = o.type || 'blade';
      if (t.immune && t.immune.includes(type)) {
        dmg *= .25; cracks = 0;
        if (!o.quiet) logLine(b, (type === 'song' ? 'The song' : 'The glass') + ' does not ring inside ' + t.name + '.');
      } else if (t.weak && t.weak.includes(type) && !t.shattered) {
        if (!t.known.includes(type)) t.known.push(type);
        if (ARMOURED[t.type] && o.armour) cracks++;
        crackNotes(b, t, cracks);
      }
    }
    return battleDamage(t, dmg, !!o.crit, o);
  }
  function crackNotes(b, t, n) {
    if (n <= 0 || t.shattered) return;
    t.shield = Math.max(0, t.shield - n);
    E.spark(t.pos.x, t.pos.y - (t.height || 80) - 14, '#bff3e6', 6 + n * 3, 160);
    if (t.shield <= 0) {
      t.shattered = true;
      logLine(b, t.name + ' is Shattered. It loses its next turn and takes more until then.');
      E.shockwave(t.pos.x, t.pos.y - 40, 8, 120, '#bff3e6', .7, 4);
      E.floatText(t.pos.x, t.pos.y - (t.height || 80) - 30, 'SHATTERED', '#bff3e6', 'crit');
      E.shake(.3, .3); sfx('parry');
    }
  }

  function songEffect(b, a, id, power, target, echo) {
    const tag = echo ? ' echoes' : '';
    if (id === 'tending') {
      b.party.filter(c => c.alive).forEach(c => battleHeal(c, Math.round(32 * power), '#b6e59a'));
      if (echo) logLine(b, 'The Tending Note' + tag + '.');
      E.shockwave(a.pos.x, a.pos.y, 10, 200, '#8ee6d2', .9, 3);
      sfx('heal');
    } else if (id === 'fifth') {
      b.foes.filter(c => c.alive).forEach(t => strike(b, a, t, Math.round(21 * power), { type: 'song', quiet: echo }));
      E.shockwave(a.pos.x, a.pos.y, 20, 300, '#ffd9a0', 1, 5); E.shake(.25, .35); sfx('song', 'fifth');
      logLine(b, 'The fifth' + (echo ? ' echoes' : ' falls') + ' across the whole line.');
    } else if (id === 'root') {
      b.party.filter(c => c.alive).forEach(c => { c.ward = 3; c.guard = 1; });
      E.shockwave(a.pos.x, a.pos.y, 10, 200, '#8ee6d2', 1, 3); sfx('song', 'root');
      logLine(b, 'The Root Note' + (echo ? ' echoes' : ' closes') + ' over the party.');
    } else if (id === 'name') {
      const t = target && target.alive ? target : b.foes.find(f => f.alive);
      if (!t) return;
      strike(b, a, t, Math.round(52 * power), { type: 'name', crit: true });
      E.floatText(t.pos.x, t.pos.y - 92, 'NAMED', '#c0a6ff', 'crit');
      E.shockwave(t.pos.x, t.pos.y, 8, 110, '#c0a6ff', .8, 3); sfx('song', 'name');
      logLine(b, t.name + ' hears its own name' + (echo ? ' again.' : ' and stops.'));
    }
  }

  // one landed blow of an action (an attack boosted with Breath lands several)
  function resolveBattleAction(b) {
    const anim = b.anim; if (!anim) return;
    const a = anim.actor, act = anim.action;
    const p = G.player;
    const boost = act.boost || 0;
    if (act.kind === 'attack') {
      const t = act.target && act.target.alive ? act.target : b.foes.find(f => f.alive);
      if (!t) return;
      a.attacks = (a.attacks || 0) + 1;
      const third = a.attacks % 3 === 0;
      const crit = Math.random() < (.1 + (inNarrowBand() ? .04 : 0));
      let dmg = (a.atk * rand(.9, 1.1) - t.def * .5) * (crit ? 1.65 : 1) * (anim.hits > 1 ? .85 : 1);
      if (G.skills.b_edge && a.isPlayer) dmg *= 1.15;
      if (G.skills.b_execute && a.isPlayer && (t.shattered || t.hp / t.maxHp < .35)) dmg *= 1.45;
      let cracks = 1;
      if (G.skills.b_momentum && a.isPlayer && third) { dmg *= 1.4; cracks++; }
      strike(b, a, t, dmg, { type: a.strikeType || 'blade', crit, cracks });
      E.slash(t.pos.x, t.pos.y - 40, 0, 64, 1.7, '#fff0cc', .26, 10);
      if (t.side === 'enemy' && G.skills.b_glass && a.isPlayer && t.alive) strike(b, a, t, 4, { type: 'glass', cracks: 0, quiet: true });
      // Glass Tideline: every third attack leaves glass on the whole line
      if (a.isPlayer && G.callingId === 'blade' && third) {
        b.foes.filter(f => f.alive).forEach(f => strike(b, a, f, 6, { type: 'glass', quiet: true }));
        logLine(b, 'Glass Tideline: shards cut the whole line.');
      }
      E.shake(crit ? .3 : .16, .2); sfx('hit', !!crit);
    } else if (act.kind === 'ability') {
      const mult = 1 + .4 * boost;
      if (a.ability === 'whistled_fifth') {
        // she cannot sing; she whistles the falling fifth, and the Cacophony stops for a breath
        const cac = { hound: 1, mite: 1, quiet: 1 };
        let n = 0;
        for (const f of b.foes.filter(f => f.alive)) {
          strike(b, a, f, 4 + p.level, { type: 'song', cracks: cac[f.type] ? 1 + boost : 0, quiet: true });
          if (cac[f.type] && f.alive && !f.boss) { f.stunned = 1; n++; }
        }
        pushNarrow(3);
        logLine(b, n ? a.name + ' whistles the falling fifth. The Cacophony stops for a breath.' : a.name + ' whistles the falling fifth. Nothing here is listening for it.');
        for (let i = 0; i < 8; i++) E.noteFx(a.pos.x + rand(-20, 20), a.pos.y - rand(40, 100), '#ffd9a0');
        sfx('song', 'fifth');
      } else if (a.ability === 'defend_singers') {
        // DEFEND THE SINGERS: it stands in front of all of them, and everything comes at it
        b.party.filter(c => c.alive).forEach(c => { c.guard = 1; });
        b.taunt = a; b.tauntRound = b.round + 1;
        logLine(b, a.name + ' steps in front of the line. Everything turns to it.');
        E.shockwave(a.pos.x, a.pos.y, 12, 150, '#7ce8d0', .8, 3); sfx('parry');
      } else if (HEAL_ARTS[a.ability]) {
        b.party.filter(c => c.alive).forEach(c => battleHeal(c, (26 + p.level * 2) * mult * HEAL_ARTS[a.ability], '#b6e59a'));
        logLine(b, a.ability === 'breathed_root' ? a.name + ' breathes the Root note, a thread of it. It is enough to close a cut.' : a.ability === 'ruined_chorus' ? a.name + ' sings with what is left of her voice, and it is lower, and it holds.' : 'The Tending Chorus closes the worst of it.');
        E.shockwave(a.pos.x, a.pos.y, 10, 180, '#8ee6d2', .8, 3); sfx('heal');
      } else {
        const art = ARTS[a.ability] || ARTS.dissonant_slash;
        const t = act.target && act.target.alive ? act.target : b.foes.find(f => f.alive);
        if (!t) return;
        let m = art.mult;
        if (a.ability === 'glass_shot') {
          if (hasItem('pellets')) { takeItem('pellets', 1); pushNarrow(6); }
          else { m = .8; logLine(b, 'No shot left: the pistol butt will have to do.'); }
        }
        const opts = { type: a.ability === 'glass_shot' && m < 1 ? 'blade' : art.type, crit: true, cracks: art.cracks + boost, armour: !!art.armour };
        if (art.all) {
          b.foes.filter(f => f.alive).forEach(f => strike(b, a, f, a.atk * m * mult, Object.assign({}, opts, { crit: false })));
          pushNarrow(8); logLine(b, a.name + ': every barrel at once.');
        } else strike(b, a, t, a.atk * m * mult, opts);
        if (art.stun && t.alive && !t.boss) { t.stunned = 1; logLine(b, t.name + ' is hooked off its feet.'); }
        if (art.burn && t.alive) { t.burn = { t: 3, dmg: Math.max(4, Math.round(t.maxHp * .08)) }; logLine(b, t.name + ' catches the glass-fire.'); }
        // Whirl: the art carries on into every other foe
        if (G.skills.b_whirl && a.isPlayer) b.foes.filter(f => f.alive && f !== t).forEach(f => strike(b, a, f, a.atk * m * mult * .6, Object.assign({}, opts, { crit: false, quiet: true })));
        if (!art.ranged) E.slash(t.pos.x, t.pos.y - 40, 0, 78, 1.9, '#9ff5e4', .3, 14);
        else E.shockwave(t.pos.x, t.pos.y - 40, 6, 70, a.ability === 'read_name' ? '#c0a6ff' : '#bff3e6', .5, 3);
        E.shake(.25, .3); sfx(art.ranged ? 'swing' : 'parry');
      }
    } else if (act.kind === 'song') {
      const s = SONGS[act.id]; if (!s) return;
      const power = (G.equip.charm === 'fork_charm' ? 1.25 : 1) * (1 + (p.level - 1) * .035) * (1 + .5 * boost);
      songEffect(b, a, act.id, power, act.target, false);
      if (!G.skills.s_narrow) pushNarrow(4);
      if (G.skills.s_chord) a.echo = { id: act.id, power: power * .4 };
      if (G.skills.s_grace) { a.shield = (a.shield || 0) + 40; E.floatText(a.pos.x, a.pos.y - 96, '+40 ward', '#8ee6d2', 'heal'); }
    } else if (act.kind === 'item') {
      const t = act.target || a; const it = item(act.id);
      takeItem(act.id, 1);
      if (act.id === 'pellets') {
        strike(b, a, t, (18 + p.level * 1.5) * (1 + .5 * boost), { type: 'glass', cracks: 1 + boost });
        pushNarrow(6); sfx('swing');
      } else {
        if (it.heal) { battleHeal(t, it.heal * (1 + .5 * boost), '#b6e59a'); if (!t.alive && t.hp > 0) { t.alive = true; logLine(b, t.name + ' comes back to their feet.'); } }
        if (it.voice) battleVoice(t, it.voice * (1 + .5 * boost));
        sfx('heal');
      }
    } else if (act.kind === 'guard') {
      a.guard = 1; battleVoice(a, 9); logLine(b, a.name + ' will take less from the next blow.');
      // Iron Guard: your guard covers the companion too
      if (a.isPlayer && G.skills.b_guard) b.party.filter(c => c !== a && c.alive).forEach(c => { c.guard = 1; });
      E.shockwave(a.pos.x, a.pos.y, 8, 70, '#ffd9a0', .5, 2);
    } else if (act.kind === 'flee') {
      if (b.boss || b.noFlee) { logLine(b, 'There is nowhere to run from this.'); }
      else {
        const partySpd = b.party.filter(c => c.alive).reduce((s, c) => s + c.spd, 0) / Math.max(1, b.party.filter(c => c.alive).length);
        const foeSpd = b.foes.filter(c => c.alive).reduce((s, c) => s + c.spd, 0) / Math.max(1, b.foes.filter(c => c.alive).length);
        if (Math.random() < .55 + (partySpd - foeSpd) * .004) { b.phase = 'fled'; b.t = 0; b.notice = 'You break away.'; logLine(b, 'You get clear of the line.'); }
        else logLine(b, 'The way is closed. You stand your ground.');
      }
      sfx('swing');
    } else if (act.kind === 'enemy') {
      const targets = act.aoe ? b.party.filter(c => c.alive) : [act.target].filter(c => c && c.alive);
      for (const t of targets) {
        // Nine Lives: a single blow aimed at you can miss
        if (act.chord && t.deaf) { E.floatText(t.pos.x, t.pos.y - 70, 'DEAF', '#ffe9c0', 'small'); logLine(b, t.name + ' hears nothing, and keeps her feet.'); continue; }
        if (!act.aoe && t.isPlayer && G.skills.h_nine && Math.random() < .15) { E.floatText(t.pos.x, t.pos.y - 70, 'MISS', '#ffe9c0', 'small'); logLine(b, t.name + ' is not where the blow lands.'); continue; }
        let dmg = a.atk * (act.mult || 1) * rand(.9, 1.1) - t.def * .55;
        if (t.ward > 0) dmg *= .75;
        battleDamage(t, dmg, false, { aoe: act.aoe, source: a });
        if (act.drain) battleVoice(t, -(t.isPlayer && G.callingId === 'penitent' ? act.drain / 2 : act.drain));
        E.spark(t.pos.x, t.pos.y - 46, a.type === 'quiet' ? '#c0a6ff' : '#ff9a86', 10, 160);
        foeBlowFx(a, t);
      }
      E.shake(act.aoe ? .38 : .22, act.aoe ? .5 : .25);
      E.screenFlash(act.aoe ? 180 : 120, 60, 40, .12, .3);
      sfx('hit', act.aoe);
      if (act.aoe) { E.shockwave(a.pos.x, a.pos.y, 20, 260, a.type === 'quiet' ? '#c0a6ff' : '#ff9a86', .8, 4); }
    }
  }

  function foeBlowFx(a, t) {
    const sx = a.pos.x, sy = a.pos.y - (a.height || 80) * .55, tx = t.pos.x, ty = t.pos.y - 50;
    if (a.type === 'proctor') {
      // a bolt from the press
      for (let i = 0; i < 14; i++) { const k = i / 13; E.addParticle({ x: lerp(sx, tx, k), y: lerp(sy, ty, k), vx: rand(-10, 10), vy: rand(-10, 10), life: .35 + k * .2, max: .55, size: 2.4, col: '#a6e6ff', type: 'dot', glow: true }); }
    } else if (a.type === 'quiet') {
      E.screenFlash(20, 18, 30, .28, .6); E.shockwave(tx, ty + 40, 6, 90, '#c0a6ff', .6, 3);
    } else if (a.type === 'golem') {
      for (let i = 0; i < 16; i++) E.addParticle({ x: sx + rand(-20, 20), y: sy - 30, vx: rand(-60, 60), vy: rand(-90, -30), life: 1.1, max: 1.1, size: rand(6, 12), col: 'rgba(220,215,200,.45)', type: 'dot', drag: .04 });
    } else if (a.type === 'mite') {
      for (let i = 0; i < 18; i++) { const k = Math.random(); E.addParticle({ x: lerp(sx, tx, k), y: lerp(sy, ty, k) + rand(-14, 14), vx: (tx - sx) * .6, vy: rand(-20, 20), life: .5, max: .5, size: 2, col: i % 3 ? '#2a211e' : '#ff9a5a', type: 'dot' }); }
    } else if (a.type === 'legionnaire') {
      E.slash(tx, ty, Math.PI, 90, 2.4, '#ffd9a0', .32, 14);
    } else {
      E.slash(tx, ty, Math.PI, 56, 1.4, '#ff9a5a', .22, 9);
    }
  }

  function battleDamage(target, amount, crit, opts) {
    const o = opts || {};
    if (!target || !target.alive) return 0;
    const b = G.battle;
    let guardMul = .42;
    if (target.isPlayer && G.skills.b_guard) guardMul = .25;
    if (target.isPlayer && G.callingId === 'quarry' && o.aoe) guardMul = .25;   // Load-Bearing
    let mul = (target.guard ? guardMul : 1) * (target.ward ? .8 : 1);
    if (target.side === 'enemy' && target.shattered) mul *= inNarrowBand() ? 1.65 : 1.5;
    let dmg = Math.max(1, Math.round(amount * mul));
    if (target.shield > 0 && target.side === 'party') { const s = Math.min(target.shield, dmg); target.shield -= s; dmg -= s; if (s) E.floatText(target.pos.x, target.pos.y - 84, '-' + s + ' ward', '#8ee6d2', 'small'); }
    // Unbroken: once between rests, a killing blow leaves you standing
    if (target.isPlayer && G.skills.b_unbroken && dmg >= target.hp && !G.player.usedUnbroken) {
      G.player.usedUnbroken = 1; dmg = Math.max(0, target.hp - 1);
      if (b) logLine(b, 'Unbroken. ' + target.name + ' stays on their feet.');
      E.screenFlash(255, 220, 160, .3, .6);
    }
    const guarded = !!target.guard;
    target.hp = Math.max(0, target.hp - dmg); target.hurtT = .4; target.guard = 0;
    target.flashT = .1; target.knock = 8 + 26 * Math.min(1, dmg / Math.max(1, target.maxHp) * 3);
    if (b) b.stop = Math.max(b.stop || 0, crit ? .1 : .055);
    if (dmg > 0) E.floatText(target.pos.x + rand(-6, 6), target.pos.y - 66, dmg, crit ? '#fff3cf' : '#ffe9c0', crit ? 'crit' : '');
    if (target.hp <= 0) {
      target.alive = false; target.deadT = 0;
      if (b) {
        b.log.push(target.name + (target.side === 'enemy' ? ' breaks apart.' : ' goes down.'));
        if (b.log.length > 8) b.log.splice(0, b.log.length - 8);
      }
      if (target.side === 'enemy') E.burst(target.pos.x, target.pos.y - 30, 26, { col: target.type === 'quiet' ? '#c0a6ff' : '#ffd9a0', speed: 110, life: 1, glow: true });
      // Blooded: a kill of yours closes your own wounds a little
      const party = b && b.party.find(c => c.isPlayer);
      if (target.side === 'enemy' && G.skills.b_blooded && b && b.anim && b.anim.actor && b.anim.actor.isPlayer && party && party.alive) battleHeal(party, party.maxHp * .1, '#b6e59a');
    } else if (guarded && target.isPlayer && G.skills.b_riposte && o.source && o.source.alive && b) {
      // Riposte: a guarded blow is answered at once
      const src = o.source;
      E.floatText(target.pos.x, target.pos.y - 96, 'RIPOSTE', '#bfe8ff', 'crit');
      logLine(b, target.name + ' answers the blow.');
      strike(b, target, src, target.atk * .8, { type: target.strikeType || 'blade', quiet: true });
    }
    battleSync();
    return dmg;
  }

  function battleHeal(target, amount, col) {
    if (!target) return;
    const before = target.hp;
    target.hp = Math.min(target.maxHp, target.hp + Math.round(amount));
    if (target.hp > 0) target.alive = true;
    const gained = target.hp - before;
    if (gained > 0) { E.floatText(target.pos.x, target.pos.y - 74, '+' + gained, col || '#b6e59a', 'heal'); E.burst(target.pos.x, target.pos.y - 40, 10, { col: col || '#b6e59a', glow: true, speed: 50, life: .8 }); }
    battleSync();
  }

  function battleVoice(target, n) {
    if (!target) return;
    target.voice = clamp(target.voice + n, 0, target.maxVoice);
    if (n < 0) E.floatText(target.pos.x, target.pos.y - 80, Math.round(n), '#c0a6ff', 'small');
    battleSync();
  }

  function battleSync() {
    const b = G.battle; if (!b || !G.player) return;
    const pl = b.party.find(c => c.isPlayer);
    if (pl) { G.player.hp = pl.hp; G.player.voice = pl.voice; }
    for (const co of b.party.filter(c => c.role === 'companion')) {
      const m = [G.companion].concat(G.followers || []).find(x => x && x.id === co.memberId);
      if (m) { m.hp = co.hp; m.voice = co.voice; }
    }
    storePartyVitals();
    if (RES.UI) RES.UI.refreshHUD();
  }

  const DROPS = {
    legionnaire: [['scrap', .7], ['brass', .3]],
    proctor: [['v_mesh', .4], ['silver', .25]],
    golem: [['v_gear', .5], ['brass', .5]],
    quiet: [['glass', .3]],
    hound: [['hide', .25]],
    mite: [['reed', .2]],
  };
  function battleVictory(b) {
    if (!b || b.phase === 'victory') return;
    b.phase = 'victory'; b.t = 0;
    let xp = 0, gold = 0; const loot = {};
    G.meta.kills = (G.meta.kills || 0) + b.foes.length;
    for (const f of b.foes) {
      const d = C.ENEMIES[f.type] || { xp: 20 };
      xp += d.xp || 20;
      gold += 2 + Math.floor(Math.random() * 5);
      if (Math.random() < .72) { const ds = ['herb', 'tallow', 'flint', 'thread', 'hide', 'brass', 'reed', 'hushwool']; const id = ds[(Math.random() * ds.length) | 0]; loot[id] = (loot[id] || 0) + 1; }
      if (f.type === 'wearer') { loot.glass = (loot.glass || 0) + 2; loot.silver = (loot.silver || 0) + 2; loot.v_fork = (loot.v_fork || 0) + 1; }
      // what each kind of foe leaves behind: the materials the bench and the traders ask for
      const drop = DROPS[f.type];
      if (drop) for (const [id, chance] of drop) if (Math.random() < chance) loot[id] = (loot[id] || 0) + 1;
      // the elite Legionnaire in Depot Three carries a Synod blade, once
      if (f.type === 'legionnaire' && f.worldRef && f.worldRef.elite && !G.flags.longsword_found) { G.flags.longsword_found = 1; loot.longsword = 1; }
      if (f.worldRef && (!b.held || !f.alive)) { f.worldRef.dead = true; f.worldRef.fade = 1; f.worldRef.state = 'dead'; }
    }
    for (const id in loot) { G.inv[id] = (G.inv[id] || 0) + loot[id]; }
    G.player.gold += gold;
    addXp(xp);
    // no one stays dead after a victory
    b.party.forEach(c => { if (c.hp <= 0) { c.hp = 1; c.alive = true; } });
    battleSync();
    b.result = { xp, gold, loot, kill: b.foes.length };
    logLine(b, 'Victory. ' + xp + ' experience; ' + gold + ' sovereigns.');
    for (const f of b.foes) if (f.worldRef && f.worldRef.once) G.flags['cleared_' + f.worldRef.once] = 1;
    if (b.boss && (b.tag === 'wearer' || (!b.tag && b.foes.some(f => f.type === 'wearer')))) {
      G.bossActive = false; G.bossBar = false; G.flags.boss_down = 1;
      if (RES.STORY && RES.STORY.onWearerDown) RES.STORY.onWearerDown(g); else { stageQuest('mq', 6); G.pendingFinale = 2.6; }
      E.screenFlash(180, 255, 230, .55, 1.3); E.shake(.6, 1.1); sfx('boss');
      if (RES.UI) RES.UI.cinema(false);
    }
    else if (b.boss) { G.bossActive = false; G.bossBar = false; if (RES.UI) RES.UI.cinema(false); }
    if (RES.STORY && RES.STORY.onVictory) RES.STORY.onVictory(b, g);
    sfx('banner');
    if (RES.UI) { RES.UI.battleVictory(b.result); RES.UI.refreshHUD(); }
  }

  function battleDefeat(b) {
    if (!b || b.phase === 'defeat') return;
    if (RES.STORY && RES.STORY.emit) RES.STORY.emit('defeat', b, g);
    b.phase = 'defeat'; b.t = 0;
    logLine(b, 'The line breaks.');
    sfx('death'); E.screenFlash(90, 8, 6, .5, 1.2);
    if (RES.UI) RES.UI.battleDefeat();
  }

  function finishBattleAnim(b) {
    const foesDown = !b.foes.some(c => c.alive);
    const partyDown = !b.party.some(c => c.alive);
    if (foesDown) { battleVictory(b); return; }
    if (partyDown) { battleDefeat(b); return; }
    const actor = b.active;
    if (actor && actor.isPlayer && actor.alive && G.callingId === 'corsair' && !b.quickUsed) {
      b.quickUsed = true; logLine(b, 'Quick Hands: ' + actor.name + ' moves again.');
      b.phase = 'between'; b.t = 0; return;
    }
    b.turn++;
    b.phase = 'between'; b.t = 0;
  }

  function endBattle() {
    if (!G.battle) return;
    const b = G.battle;
    G.battle = null;
    G.mode = 'play';
    G.encounterCd = 3.2;
    G.player.action = ''; G.player.speed = 0; G.player.guarding = false; G.player.dodging = 0;
    if (G.companion) { G.companion.action = ''; G.companion.speed = 0; }
    for (const f of (G.followers || [])) { f.action = ''; f.speed = 0; }
    G.enemies = G.enemies.filter(e => !e.dead);
    if (RES.UI) { RES.UI.battleEnd(); RES.UI.refreshHUD(); }
    E.cameraTo(G.player.x, G.player.y - 30, 1.04);
    save();
  }

  // when the line fights on its own: mend if anyone is low, otherwise the art on the weakest foe, otherwise strike
  function allyChoice(a, b) {
    const hurt = b.party.filter(c => c.alive && c.hp / c.maxHp < .5).length;
    const foes = b.foes.filter(f => f.alive).sort((x, y) => x.hp - y.hp);
    if (HEAL_ARTS[a.ability] && hurt) return { kind: 'ability' };
    if (a.ability === 'defend_singers') return hurt || Math.random() < .35 ? { kind: 'ability' } : { kind: 'attack', target: foes[0] };
    if (a.ability === 'whistled_fifth' && foes.some(f => f.type === 'hound' || f.type === 'mite' || f.type === 'quiet') && Math.random() < .5) return { kind: 'ability' };
    if (a.ability && !HEAL_ARTS[a.ability] && (a.breath || 0) >= 2 && Math.random() < .6) return { kind: 'ability', target: foes[0] };
    return { kind: 'attack', target: foes[0] };
  }

  function updateBattle(dt) {
    const b = G.battle; if (!b) return;
    if (b.phase === 'command' && b.autoT > 0 && b.active && !b.active.isPlayer) {
      b.autoT -= dt;
      if (b.autoT <= 0) { b.autoT = 0; battleAction(b.active, allyChoice(b.active, b)); }
    }
    for (const c of b.all) {
      if (c.hurtT > 0) c.hurtT = Math.max(0, c.hurtT - dt);
      if (c.flashT > 0) c.flashT = Math.max(0, c.flashT - dt);
      if (!c.alive) {
        const before = c.deadT || 0; c.deadT = before + dt;
        // the body breaks into glass and ash, then is gone
        if (c.side === 'enemy' && before < .35 && c.deadT >= .35) {
          E.burst(c.pos.x, c.pos.y - (c.height || 80) * .45, 34, { col: c.type === 'quiet' ? '#c0a6ff' : '#bff3e6', speed: 140, life: .9, glow: true, grav: 160 });
          E.burst(c.pos.x, c.pos.y - 20, 16, { col: 'rgba(60,52,46,.8)', speed: 60, life: 1.2, grav: -20 });
        }
      } else c.deadT = 0;
    }
    // hit-stop: the world holds its breath for a moment when a blow lands
    if (b.stop > 0) { b.stop -= dt; return; }
    b.t += dt;
    if (b.phase === 'intro') {
      if (b.t > 1.0) { b.phase = 'start'; b.t = 0; beginBattleTurn(b); }
      return;
    }
    if (b.phase === 'think') {
      if (b.t > .72) battleAction(b.active, b.active.action || enemyActionFor(b.active, b));
      return;
    }
    if (b.phase === 'anim') {
      if (!b.anim) { b.phase = 'between'; b.t = 0; return; }
      b.anim.t += dt;
      const due = b.anim.hit + .22 * b.anim.hitsDone;
      if (b.anim.hitsDone < b.anim.hits && b.anim.t >= due) {
        b.anim.hitsDone++;
        if (b.anim.hitsDone === 1 || b.foes.some(f => f.alive)) resolveBattleAction(b);
      }
      if (b.anim.t >= b.anim.dur && b.anim.hitsDone >= b.anim.hits) { b.anim = null; finishBattleAnim(b); }
      return;
    }
    if (b.phase === 'between') {
      if (b.t > .4) beginBattleTurn(b);
      return;
    }
    if (b.phase === 'victory') {
      if (b.t > 2.8) endBattle();
      return;
    }
    if (b.phase === 'defeat') {
      if (b.t > 1.7) {
        b.t = 0; G.battle = null; G.mode = 'play';
        if (b.boss) {
          G.bossActive = false; G.bossBar = false;
          G.enemies = G.enemies.filter(e => !e.boss); G.boss = null;
          if (RES.UI) { RES.UI.boss(null); RES.UI.cinema(false); }
        }
        if (RES.UI) RES.UI.battleEnd();
        playerDeath();
      }
      return;
    }
    if (b.phase === 'fled') {
      if (b.t > .9) {
        const s = b.saved;
        G.player.x = clamp(G.player.x - 70, 40, G.zone.w - 40);
        G.player.y = clamp(G.player.y + 50, 40, G.zone.h - 40);
        endBattle();
        toast('You get clear of them.', 'good');
      }
    }
  }

  function battleLog() { return G.battle ? G.battle.log : []; }

  // ---------------------------------------------------------------- update
  function update(dtRaw) {
    let dt = Math.min(dtRaw, 1 / 20);
    if (G.mode === 'title') {
      if (!G.zone) { loadZone('oakhaven', 1500, 1200); E.setCinematic({ x: 1500, y: 1000, zoom: 1.1 }); }
      G.world.tod = .70;
      updateNPCs(dt);
      updateAmbient(dt);
      cameraUpdate(dt);
      E.update(dt, G);
      return;
    }
    if (G.mode === 'battle') { updateBattle(dt); if (G.net.role === 'host') netHostTick(dt); cameraUpdate(dt); E.update(dt, G); return; }
    if (G.mode === 'creation' || G.mode === 'coop' || G.mode === 'dead' || G.mode === 'ending') { E.update(dt, G); return; }
    if (G.mode === 'menu') { E.update(dt, G); return; }
    if (G.mode === 'scene') { updateStage(dt); updateNPCs(dt); updateAmbient(dt); if (G.player) G.player.speed = 0; E.update(dt, G); return; }
    if (G.mode === 'dialogue') {
      updateNPCs(dt);
      updateAmbient(dt);
      G.player.speed = 0;
      E.update(dt, G);
      return;
    }
    // play
    G.meta.playtime += dt;
    G.encounterCd = Math.max(0, G.encounterCd - dt);
    if (G.net.role === 'guest' && G.net.connected) {
      G.world.tod = (G.world.tod + dt / DAY) % 1;
      G.world.night = 1 - E.sunAmount(G.world.tod);
      if (G.player) updatePlayer(dt);
      updateNPCs(dt); updateAmbient(dt);
      netGuestTick(dt);
      cameraUpdate(dt); E.update(dt, G);
      return;
    }
    G.world.tod = (G.world.tod + dt / DAY) % 1;
    G.world.night = 1 - E.sunAmount(G.world.tod);
    if (G.hitstop > 0) { G.hitstop -= dt; dt = dt * .08; }
    G.input.attack = false; G.input.heavy = false; G.input.dodge = false; G.input.lock = false;
    if (G.player) updatePlayer(dt);
    for (const en of G.enemies) updateRoamer(en, dt);
    for (let i = G.enemies.length - 1; i >= 0; i--) if (G.enemies[i].dead && G.enemies[i].fade > 1.4) G.enemies.splice(i, 1);
    updateCompanion(dt); updateFollowers(dt);
    updateProjectiles(dt);
    updateNPCs(dt);
    updateAmbient(dt);
    // telegraphs expire
    for (let i = G.telegraphs.length - 1; i >= 0; i--) { const t = G.telegraphs[i]; t.t += dt; if (t.t > t.life || !t.src || t.src.dead) G.telegraphs.splice(i, 1); }
    if (G.decals.length > 40) G.decals.splice(0, G.decals.length - 40);
    if (G.lure) {
      G.lure.t -= dt;
      G.lure.noteT = (G.lure.noteT || 0) - dt;
      if (G.lure.noteT <= 0) { G.lure.noteT = .45; E.noteFx(G.lure.x + rand(-6, 6), G.lure.y - rand(8, 24), '#8ee6d2'); }
      if (G.lure.t <= 0) { G.lure = null; toast('The lure reed falls silent.', 'voice'); }
    }
    // weather that comes and goes: showers roll over the open zones and pass
    const W_ = G.world;
    W_.rainT = (W_.rainT == null ? 40 + Math.random() * 60 : W_.rainT) - dt;
    if (W_.rainT <= 0) {
      const open = G.zoneKey === 'oakhaven' || G.zoneKey === 'reach' || G.zoneKey === 'grove';
      W_.rainTarget = open && Math.random() < .35 ? .6 + Math.random() * .4 : 0;
      W_.rainT = W_.rainTarget ? 45 + Math.random() * 60 : 70 + Math.random() * 110;
    }
    W_.rain = (W_.rain || 0) + ((W_.rainTarget || 0) - (W_.rain || 0)) * Math.min(1, dt * .2);
    // the Narrow settles back toward the middle as you walk
    if (G.narrow != null) G.narrow += (50 - G.narrow) * Math.min(1, dt * .025);
    if (G.ward > 0) { G.ward -= dt; if (G.ward <= 0) { G.ward = 0; toast('The whistle\'s note has worn off. The Hush can hear you again.', 'voice'); } }
    if (G.lockTarget && (G.lockTarget.dead || dist(G.lockTarget, G.player) > 480)) G.lockTarget = null;
    if (G.pendingFinale > 0) { G.pendingFinale -= dt; if (G.pendingFinale <= 0) { G.pendingFinale = 0; G.dialogue = { tree: 'finale', node: 'wake', npc: null }; G.prevMode = 'play'; G.mode = 'dialogue'; if (RES.UI) RES.UI.openDialogue(null, C.DIALOGUES.finale.nodes.wake); } }
    if (G.boss && G.bossBar && RES.UI) RES.UI.boss(G.boss);
    // autosave
    G.saveT = (G.saveT || 0) + dt;
    if (G.saveT > 20) { G.saveT = 0; save(); }
    // coop
    if (G.net.role === 'host') netHostTick(dt);
    if (G.net.role === 'guest') netGuestTick(dt);
    cameraUpdate(dt);
    E.update(dt, G);
  }

  function updateAmbient(dt) {
    G.ambientT = (G.ambientT || 18) - dt;
    if (G.ambientT <= 0) {
      G.ambientT = rand(26, 44);
      if (G.zone && C.AMBIENT[G.zoneKey] && G.mode === 'play') {
        const line = C.AMBIENT[G.zoneKey][(Math.random() * C.AMBIENT[G.zoneKey].length) | 0];
        if (RES.UI && RES.UI.ambient) RES.UI.ambient(line);
      }
    }
    // idle companion chatter
    if (G.companion && G.mode === 'play' && Math.random() < dt * .02) {
      const lines = G.companion.id === 'lyra' ? ['The lamp is still lit.', 'Keep to the road stones.', 'Do not answer it if it sounds like me.'] : ['The glass is loud tonight.', 'Do not look at the roots too long.', 'I know how it breaks. That is all I know.'];
      if (RES.UI && RES.UI.ambient) RES.UI.ambient(G.companion.id === 'lyra' ? 'Lyra: ' + lines[(Math.random() * lines.length) | 0] : 'Kaelen: ' + lines[(Math.random() * lines.length) | 0]);
    }
  }

  // ---------------------------------------------------------------- render contract
  // ---------------------------------------------------------------- staged scenes
  // A scene beat can stage the cast in the live world: who stands where, who walks where, what the camera sees.
  //   stage = { zone, at: [x, y] (where you stand), cam: [x, y, zoom], hide: [npc ids], actors: { key: {...} }, keep }
  //   an actor: { who: npc/party id | 'player' | an enemy type, at: [x, y], to: [x, y], t: secs, pose, face: -1|1, name }
  function actorLook(who) {
    if (who === 'player') return G.player ? G.player.look : {};
    if (C.PARTY && C.PARTY[who] && C.PARTY[who].look) return C.PARTY[who].look;
    if (C.NPCS[who]) return C.NPCS[who].look;
    if (C.STAGE_LOOKS && C.STAGE_LOOKS[who]) return C.STAGE_LOOKS[who];
    return null;
  }
  function stageScene(st) {
    if (!st) return;
    if (st.zone && st.zone !== G.zoneKey) loadZone(st.zone, st.at ? st.at[0] : C.ZONES[st.zone].entry[0], st.at ? st.at[1] : C.ZONES[st.zone].entry[1], { snap: true, quiet: true });
    else if (st.at && G.player) { G.player.x = st.at[0]; G.player.y = st.at[1]; }
    const prev = (st.keep && G.stage) ? G.stage.actors : {};
    const actors = Object.assign({}, prev);
    for (const k in (st.actors || {})) {
      const a = st.actors[k];
      if (a === null) { delete actors[k]; continue; }
      const old = actors[k];
      const from = a.at || (old ? [old.x, old.y] : [G.player.x, G.player.y]);
      const ene = C.ENEMIES[a.who] ? a.who : null;
      actors[k] = {
        who: a.who || k, enemy: ene, x: from[0], y: from[1], sx: from[0], sy: from[1], to: a.to || null, t: 0, dur: a.t || 2.4,
        fx: a.face != null ? a.face : old ? old.fx : 1, fy: 0, pose: a.pose || '', name: a.name || null,
        look: a.look || actorLook(a.who || k) || {}, weapon: a.weapon || (C.PARTY && C.PARTY[a.who || k] ? C.PARTY[a.who || k].weapon : null),
        scale: a.scale || 1, alpha: a.alpha == null ? 1 : a.alpha, grey: !!a.grey, phase: Math.random() * 6,
      };
    }
    G.stage = { actors, hide: st.hide || (st.keep && G.stage ? G.stage.hide : []), hidePlayer: st.hidePlayer != null ? !!st.hidePlayer : !!(st.keep && G.stage && G.stage.hidePlayer), hideParty: st.hideParty != null ? !!st.hideParty : (st.keep && G.stage ? G.stage.hideParty : true) };
    // the narration card covers the lower part of the screen, so the camera looks a little below the action
    if (st.cam) E.cameraTo(st.cam[0], st.cam[1] + 120 / (st.cam[2] || 1.3), st.cam[2] || 1.3, !!st.snap);
    if (st.tod != null) G.world.tod = st.tod;
    if (st.flash) E.screenFlash(st.flash[0], st.flash[1], st.flash[2], st.flash[3] || .3, st.flash[4] || .8);
    if (st.shake) E.shake(st.shake, .6);
  }
  function clearStage() { G.stage = null; if (G.player) E.cameraTo(G.player.x, G.player.y - 30, 1.05); }
  function updateStage(dt) {
    if (!G.stage) return;
    for (const k in G.stage.actors) {
      const a = G.stage.actors[k];
      if (a.to) {
        a.t = Math.min(a.dur, a.t + dt);
        const u = a.t / a.dur, e = u * u * (3 - 2 * u);
        const nx = a.sx + (a.to[0] - a.sx) * e, ny = a.sy + (a.to[1] - a.sy) * e;
        if (Math.abs(nx - a.x) > .01) a.fx = nx > a.x ? 1 : -1;
        a.moving = u < 1; a.x = nx; a.y = ny; a.phase += dt * 8;
        if (u >= 1) { a.to = null; a.moving = false; a.sx = a.x; a.sy = a.y; }
      }
    }
  }

  function drawActors() {
    if (G.mode === 'battle' && G.battle) {
      const b = G.battle;
      const anim = b.anim;
      const out = [];
      const ease = t => t * t * (3 - 2 * t);
      for (const c of b.all) {
        // fallen foes break apart and are gone; fallen allies stay down, greyed, until healed or the fight ends
        if (!c.alive && c.side === 'enemy' && (c.deadT || 0) > .7) continue;
        const isAct = !!(anim && anim.actor === c && anim.action);
        const prog = isAct ? clamp(anim.t / anim.dur, 0, 1) : 0;
        const kind = isAct ? anim.action.kind : '';
        const t = isAct ? anim.action.target : null;
        const ranged = (kind === 'attack' && (c.weapon === 'pistol' || c.weapon === 'crossbow')) || (kind === 'ability' && RANGED_ARTS[c.ability]) || (kind === 'enemy' && RANGED_FOES[c.type]);
        const melee = isAct && t && t.pos && !ranged && (kind === 'attack' || kind === 'ability' || (kind === 'enemy' && !anim.action.aoe));
        let x = c.pos.x, y = c.pos.y, speed = 0, phase = c.seed, act = '', actT = 0;
        if (melee) {
          // run in, strike at contact, walk back: the blow lands at anim.hit, inside the hold
          const reach = c.side === 'party' ? 54 : -54;
          const m = prog < .3 ? ease(prog / .3) : prog < .62 ? 1 : 1 - ease((prog - .62) / .38);
          x = lerp(c.pos.x, t.pos.x + reach, m); y = lerp(c.pos.y, t.pos.y + 4, m);
          if (prog < .3 || prog > .62) { speed = 220; phase = c.seed + prog * 26; }
          // a hound covers the gap in one leap
          if (kind === 'enemy' && c.type === 'hound' && prog < .3) { y -= Math.sin(prog / .3 * Math.PI) * 46; speed = 0; }
          const swings = ['light1', 'light2', 'heavy'];
          act = kind === 'enemy' ? 'windup' : kind === 'ability' ? 'heavy' : c.weapon === 'spear' ? 'thrust' : swings.at((b.round + (c.seed | 0)) % 3);
          actT = clamp((prog - .22) / .45, 0, 1);
        } else if (isAct && kind !== 'guard') {
          // songs, items, shots and blows aimed at the whole line: a short step forward, then back
          x += Math.sin(prog * Math.PI) * (c.side === 'party' ? -18 : 18);
          const shot = (kind === 'attack' && (c.weapon === 'pistol' || c.weapon === 'crossbow')) || (kind === 'ability' && c.ability === 'glass_shot') || (kind === 'item' && anim.action.id === 'pellets');
          act = kind === 'enemy' ? 'windup' : shot ? 'shot' : kind === 'item' ? 'drink' : 'cast';
          actT = clamp(prog * 1.15, 0, 1);
        } else if (isAct && kind === 'guard') { act = 'guard'; actT = 1; }
        else if (c.side === 'party' && c.alive && c.guard) { act = 'guard'; actT = 1; }
        // the line steps in from the edges as the fight opens; the party raises a hand at victory
        if (b.phase === 'intro') { const k = 1 - ease(clamp(b.t / .8, 0, 1)); x += (c.side === 'party' ? 320 : -320) * k; if (k > .02) { speed = 200; phase = c.seed + b.t * 20; } }
        if (b.phase === 'victory' && c.side === 'party' && c.alive) { act = 'cast'; actT = .5; }
        const swell = isAct && kind === 'enemy' && c.type === 'quiet' ? 1 + Math.sin(prog * Math.PI) * .18 : 1;
        // knocked back away from the blow, harder for a bigger hit
        if (c.hurtT > 0) x += Math.sin((1 - c.hurtT / .4) * Math.PI) * (c.knock || 10) * (c.side === 'party' ? 1 : -1);
        const fadeOut = !c.alive && c.side === 'enemy' ? clamp(1 - ((c.deadT || 0) - .35) / .35, 0, 1) : 1;
        out.push({
          y, sortY: 9000 + y, kind: c.drawAs ? 'enemy' : c.side === 'party' ? (c.isPlayer ? 'player' : 'companion') : 'enemy',
          type: c.drawAs || c.type, x, fx: c.side === 'party' ? -1 : 1, fy: 0,
          speed, phase, seed: c.seed, scale: (c.scale || 1) * swell,
          look: c.look, weapon: c.weapon, weaponOff: null, height: c.height || 96, radius: 14,
          state: { action: act, actionT: actT, hurt: c.hurtT > 0, dead: !c.alive && c.side === 'enemy', kneel: !c.alive && c.side === 'party', hitFlash: (c.flashT || 0) > 0 },
          dead: !c.alive && c.side === 'enemy', locked: false,
          flash: (c.flashT || 0) > 0, alpha: fadeOut, grey: !c.alive && c.side === 'party',
        });
      }
      return out;
    }
    const out = [];
    const people = G.mode === 'title' ? G.npcs : G.npcs.concat(G.crowd);
    if (G.stage) {
      for (const k in G.stage.actors) {
        const a = G.stage.actors[k];
        if (a.enemy) out.push({ y: a.y, kind: 'enemy', type: a.enemy, x: a.x, fx: a.fx, fy: a.fy, speed: a.moving ? 80 : 0, phase: a.phase, seed: 7, scale: a.scale, state: { action: a.pose || '', actionT: .5 }, height: (C.ENEMIES[a.enemy] || {}).height || 90, radius: 18, alpha: a.alpha, grey: a.grey });
        else out.push({ y: a.y, kind: 'npc', x: a.x, fx: a.fx, fy: a.fy, speed: a.moving ? 90 : 0, phase: a.phase, look: a.look, weapon: a.weapon, seed: 2, state: { action: a.pose || '', actionT: .5 }, showName: a.name, height: 96 * (a.scale || 1), radius: 11, alpha: a.alpha, grey: a.grey });
      }
    }
    for (const n of people) {
      if (G.stage && G.stage.hide && (G.stage.hide.includes(n.npcId) || G.stage.hide === 'all')) continue;
      out.push({ y: n.y, kind: n.kind === 'crowd' ? 'npc' : 'npc', x: n.x, fx: n.fx, fy: n.fy, speed: n.speed, phase: n.phase, look: n.look, seed: (n.home[0] || 0) % 7, state: n.state, showName: n.showName && G.mode === 'play' ? n.name : null, height: n.height, radius: 11, questMark: n.questMark, interactGlow: n.interactGlow });
    }
    const drawAsOf = (m) => m && partyDef(m.id) && partyDef(m.id).drawAs;
    if (!(G.stage && G.stage.hideParty)) for (const f of (G.followers || [])) if (drawAsOf(f)) out.push({ y: f.y, kind: 'enemy', type: drawAsOf(f), x: f.x, fx: f.fx, fy: f.fy, speed: f.speed, phase: f.phase, seed: 4, state: {}, height: 150, radius: 18 }); else out.push({ y: f.y, kind: 'companion', x: f.x, fx: f.fx, fy: f.fy, speed: f.speed, phase: f.phase, look: f.look, weapon: f.weapon, seed: 4, state: { action: f.hp <= 0 ? 'kneel' : '' }, height: 96, radius: 12, questMark: null });
    if (G.companion && !(G.stage && G.stage.hideParty) && drawAsOf(G.companion)) out.push({ y: G.companion.y, kind: 'enemy', type: drawAsOf(G.companion), x: G.companion.x, fx: G.companion.fx, fy: G.companion.fy, speed: G.companion.speed, phase: G.companion.phase, seed: 3, state: {}, height: 150, radius: 18 });
    else if (G.companion && !(G.stage && G.stage.hideParty)) out.push({ y: G.companion.y, kind: 'companion', x: G.companion.x, fx: G.companion.fx, fy: G.companion.fy, speed: G.companion.speed, phase: G.companion.phase, look: G.companion.look, weapon: G.companion.weapon, seed: 3, state: { action: G.companion.action, actionT: G.companion.actionT }, height: 96, radius: 12, questMark: null });
    if (G.net.guestActor && G.net.guestActor !== G.player) out.push({ y: G.net.guestActor.y, kind: 'player', x: G.net.guestActor.x, fx: G.net.guestActor.fx, fy: G.net.guestActor.fy, speed: G.net.guestActor.speed, phase: G.net.guestActor.phase, look: G.net.guestActor.look, weapon: G.net.guestActor.weapon, seed: 5, state: {}, height: 96, radius: 13, showName: G.net.guestActor.name });
    if (G.net.hostActor) out.push({ y: G.net.hostActor.y, kind: 'player', x: G.net.hostActor.x, fx: G.net.hostActor.fx, fy: G.net.hostActor.fy, speed: 0, phase: G.net.hostActor.phase, look: G.net.hostActor.look, weapon: G.net.hostActor.weapon, seed: 6, state: {}, height: 96, radius: 13, showName: G.net.hostActor.name });
    if (G.net.hostCompanion) out.push({ y: G.net.hostCompanion.y, kind: 'companion', x: G.net.hostCompanion.x, fx: G.net.hostCompanion.fx, fy: G.net.hostCompanion.fy, speed: 0, phase: G.net.hostCompanion.phase, look: G.net.hostCompanion.look, weapon: G.net.hostCompanion.weapon, seed: 7, state: {}, height: 96, radius: 12 });
    for (const en of G.enemies) {
      if (en.fade > 1.4) continue;
      out.push({ y: en.y, kind: 'enemy', type: en.type, x: en.x, fx: en.fx, fy: en.fy, speed: en.speed, phase: en.phase, seed: en.seed, scale: en.scale, state: { action: en.state === 'windup' ? 'windup' : en.state === 'recover' ? '' : '', actionT: en.state === 'windup' ? (en.wind / en.windDur) : 0, hurt: en.hitFlash > 0, attackT: en.state === 'windup' ? en.wind / en.windDur : 0, dead: en.dead, hitFlash: en.hitFlash > 0 }, height: en.height, radius: en.radius, dead: en.dead, locked: G.lockTarget === en });
    }
    if (G.player && G.mode !== 'title' && !(G.stage && G.stage.hidePlayer)) {
      const p = G.player;
      out.push({
        y: p.y, kind: 'player', x: p.x, fx: p.fx, fy: p.fy, speed: p.speed, phase: p.phase,
        look: p.look, weapon: p.weapon, weaponOff: p.weaponOff, seed: 1,
        state: { lurch: (p.lurchT || 0) / .22, action: p.action, actionT: p.actionT, dodging: p.dodging, dodgeT: p.dodging ? 1 - p.dodging / .3 : 0, hurt: p.hurtT > 0, angry: !!G.lockTarget, dead: p.dead },
        height: 96, radius: 13, dead: p.dead, locked: false,
      });
    }
    return out;
  }

  function battleMarks() {
    const b = G.battle; if (!b || G.mode !== 'battle') return [];
    return b.foes.filter(f => f.alive).map(f => ({
      x: f.pos.x, y: f.pos.y - (f.height || 80) * (f.scale || 1) - 34, notes: f.notes, shield: f.shield,
      weak: f.weak, known: f.known, shattered: f.shattered, burning: !!(f.burn && f.burn.t > 0),
    }));
  }

  function pickupDraws() {
    if (!G.zone) return [];
    const list = [];
    for (const it of G.zone.interact) {
      if (it.kind !== 'pickup' || it.taken) continue;
      if (it.data.hidden && !(G.player && G.player.lamp)) continue;
      const icon = E_icons[it.data.item] || E_icons.herb;
      list.push({ x: it.x, y: it.y, icon, seed: it.x });
    }
    return list;
  }
  const E_icons = {};

  // ---------------------------------------------------------------- save
  function serialize() {
    if (!G.player) return null;
    return {
      v: 1, name: G.name, calling: G.callingId, look: G.look,
      level: G.player.level, xp: G.player.xp, points: G.player.points, gold: G.player.gold,
      hp: G.player.hp, voice: G.player.voice, stamina: G.player.stamina,
      inv: G.inv, equip: G.equip, skills: G.skills || {}, quests: G.quests, flags: G.flags,
      affinity: G.affinity, unlocked: G.unlocked, world: G.world, meta: G.meta,
      zone: G.zoneKey, x: G.player.x, y: G.player.y, lastLamp: G.lastLamp,
      companion: G.companion ? G.companion.id : null, companionMode: G.companionMode, narrow: G.narrow,
      party: (storePartyVitals(), G.party || null),
      played: G.meta.playtime, time: Date.now(),
    };
  }
  function save() {
    if (!G.player || G.mode === 'title' || G.mode === 'battle') return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(serialize())); } catch (e) { /* storage blocked */ }
  }
  function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
  function load() {
    let data;
    try { data = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { data = null; }
    if (!data || !data.calling) return false;
    restore(data); return true;
  }
  function restore(data) {
    resetRun();
    G.name = data.name || 'Wren'; G.callingId = data.calling || 'blade';
    G.look = data.look || {};
    G.player = makePlayer(G.name, G.callingId, G.look, G.look.cloak);
    G.player.level = data.level || 1; G.player.xp = data.xp || 0; G.player.points = data.points || 0;
    G.player.gold = data.gold || 0; G.player.maxHp = C.CALLINGS[G.callingId].hp + (G.player.level - 1) * 7;
    G.player.maxVoice = C.CALLINGS[G.callingId].voice + (G.player.level - 1) * 4;
    G.player.maxStamina = C.CALLINGS[G.callingId].stamina + (G.player.level - 1) * 4;
    G.player.hp = clamp(data.hp || G.player.maxHp, 1, G.player.maxHp);
    G.player.voice = clamp(data.voice || G.player.maxVoice, 0, G.player.maxVoice);
    G.player.stamina = data.stamina || G.player.maxStamina;
    G.inv = data.inv || {}; G.player.inv = G.inv; G.equip = data.equip || { weapon: C.CALLINGS[G.callingId].weapon, armor: C.CALLINGS[G.callingId].armor };
    G.player.weapon = G.equip.weapon; G.player.weaponOff = G.equip.off === 'kite' ? 'kite' : G.equip.off ? 'buckler' : null;
    G.skills = data.skills || {}; (C.CALLINGS[G.callingId].skills || []).forEach(s => G.skills[s] = 1);
    G.player.lamp = !!G.skills.h_lamp;
    G.quests = data.quests || {}; G.flags = data.flags || {}; G.affinity = data.affinity || {};
    G.unlocked = data.unlocked || []; G.world = data.world || { tod: .7, day: 1, taken: {}, cleared: {} };
    G.meta = data.meta || { playtime: 0, kills: 0, deaths: 0 };
    G.lastLamp = data.lastLamp || { zone: 'oakhaven', x: 1500, y: 1140 };
    G.narrow = typeof data.narrow === 'number' ? clamp(data.narrow, 0, 100) : 50;
    G.mode = 'play';
    loadZone(data.zone || 'oakhaven', data.x || 1500, data.y || 1900, { snap: true });
    if (data.party && data.party.roster) { G.party = { roster: data.party.roster.slice(), active: (data.party.active || []).slice(), hp: data.party.hp || {}, voice: data.party.voice || {} }; refreshFollowers(); }
    else if (data.companion) setCompanion(data.companion);
    E.setCinematic(null);
    return true;
  }
  function deleteSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } }

  function exportCode() {
    const data = serialize();
    if (!data) return '';
    try {
      const txt = JSON.stringify(data);
      const enc = btoa(unescape(encodeURIComponent(txt)));
      return enc;
    } catch (e) { return ''; }
  }
  function importCode(code) {
    try {
      const txt = decodeURIComponent(escape(atob(code.trim())));
      const data = JSON.parse(txt);
      if (!data || !data.calling) return false;
      restore(data); save(); return true;
    } catch (e) { return false; }
  }

  // ---------------------------------------------------------------- net hooks
  // kept compact: the transport lives in net.js; these are the world's promises
  function netHostTick(dt) {
    if (!RES.NET) return;
    G.net.snapT = (G.net.snapT || 0) + dt;
    if (G.net.snapT > .1) { G.net.snapT = 0; RES.NET.hostSnapshot(snapshotState()); }
  }
  function netGuestTick(dt) { if (RES.NET) RES.NET.guestTick(dt); }
  function snapshotState() {
    const p = G.player;
    return {
      zone: G.zoneKey, tod: G.world.tod, day: G.world.day, mq: G.quests.mq ? G.quests.mq.stage : 0,
      players: [
        { id: 'host', x: p.x, y: p.y, fx: p.fx, fy: p.fy, hp: p.hp, maxHp: p.maxHp, voice: p.voice, maxVoice: p.maxVoice, action: p.action, look: p.look, weapon: p.weapon, level: p.level, name: G.name, calling: G.callingId },
        G.net.guestActor ? { id: 'guest', x: G.net.guestActor.x, y: G.net.guestActor.y, fx: G.net.guestActor.fx, fy: G.net.guestActor.fy, hp: G.net.guestActor.hp, maxHp: G.net.guestActor.maxHp, voice: 40, maxVoice: 40, action: G.net.guestActor.action, look: G.net.guestActor.look, weapon: G.net.guestActor.weapon, level: G.net.guestActor.level, name: G.net.guestActor.name, calling: G.net.guestActor.calling } : null,
      ].filter(Boolean),
      enemies: G.enemies.filter(e => !e.dead && e.fade < 1).map(e => ({ id: e.seed, type: e.type, x: Math.round(e.x), y: Math.round(e.y), fx: +e.fx.toFixed(2), fy: +e.fy.toFixed(2), hp: Math.round(e.hp), maxHp: Math.round(e.maxHp), state: e.state, phase: e.phase, scale: e.scale, boss: !!e.boss, phase2: !!e.phase2 })),
      companion: G.companion ? { id: G.companion.id, x: Math.round(G.companion.x), y: Math.round(G.companion.y), hp: G.companion.hp, maxHp: G.companion.maxHp, name: G.companion.name } : null,
      flags: { gate_open: G.flags.gate_open || 0, boss_down: G.flags.boss_down || 0, bossActive: G.bossActive ? 1 : 0 },
    };
  }
  function applyGuestIntent(intent) {
    if (!RES.NET) return;
    if (!G.net.guestActor) {
      G.net.guestActor = { kind: 'guest', name: (RES.NET.guestName && RES.NET.guestName()) || 'Guest', x: G.player.x + 40, y: G.player.y + 20, fx: 0, fy: 1, speed: 0, phase: 0, look: RES.NET.guestLook() || G.player.look, weapon: RES.NET.guestWeapon() || 'sword', level: 1, hp: 100, maxHp: 100, action: '', phase2: 0 };
    }
    const a = G.net.guestActor;
    if (!a.last) a.last = performance.now();
    const dt = clamp((performance.now() - a.last) / 1000, .016, .12);
    a.last = performance.now();
    a.lastIntent = intent;
    if (intent.zone && intent.zone !== G.zoneKey) { RES.NET.sendWelcome(snapshotState()); return; }
    const sp = 168 * .95;
    const l = Math.hypot(intent.mx || 0, intent.my || 0);
    if (l > 0 && !intent.action) {
      const c = W.collide(G.zone, a.x + (intent.mx / l) * sp * dt, a.y + (intent.my / l) * sp * dt, 12);
      a.x = c.x; a.y = c.y; a.phase += dt * 10; a.fx = intent.mx / l; a.fy = intent.my / l;
    }
    if (intent.action === 'attack' && !a.actionT) {
      a.action = 'light1'; a.actionT = 0.01;
      // guest damage is host-authoritative
      const ang = Math.atan2(intent.aimY - a.y, intent.aimX - a.x);
      for (const en of G.enemies) {
        if (en.dead) continue;
        if (dist(en, a) < 80 + en.radius && Math.abs(((Math.atan2(en.y - a.y, en.x - a.x) - ang + Math.PI) % TAU + TAU) % TAU - Math.PI) < 1) {
          damageEnemy(en, Math.round(15 * (1 + a.level * .03)), { heavy: false });
        }
      }
      RES.NET.sendEvent({ kind: 'guestAtk', x: a.x, y: a.y, angle: ang });
    }
    if (intent.action === 'dodge') a.dodgeT = .3;
    if (a.actionT != null) { a.actionT += .05; if (a.actionT > 1) { a.actionT = 0; a.action = ''; } }
  }

  // ---------------------------------------------------------------- codex lookup
  function codexList() {
    return Object.keys(C.CODEX).map(id => ({ id, title: C.CODEX[id].title, body: C.CODEX[id].body, unlocked: G.unlocked.includes(id) }));
  }

  // The renderer receives the live state object, not this API, so the two
  // per-frame painters must hang off the state as well.
  G.drawActors = drawActors;
  G.pickupDraws = pickupDraws;
  G.battleMarks = battleMarks;

  // ---------------------------------------------------------------- public
  const API = {
    G, C, W, E, S, g, stageScene, clearStage, makeEnemy, spawnNPCs, spawnEnemies, newGame, load, save, hasSave, deleteSave, exportCode, importCode, serialize, restore,
    makePlayer, applyCalling, loadZone, travel, startQuest, stageQuest, finishQuest, questTitle,
    playerAttack, playerHeavy, startDodge, setGuard, castSong, toggleLock, companionCommand,
    interact, interactTarget, openNPC, choose, advance, endDialogue, availableChoices, nodeText,
    restAt, useGate, wake, damagePlayer, damageEnemy, killEnemy, addXp, giveItem, takeItem, hasItem,
    craft, learnSkill, equipItem, useItem, resolveSap, endGame,
    drawActors, pickupDraws, codexList, update, setQuestIconCache(icons) { Object.assign(E_icons, icons || {}); },
    startBattle, battleCommand, battleSong, battleItem, battleTarget, battleBack, battleLog, battleBoost, battleUsable, songCost,
    NOTES, ARTS, inNarrowBand, pushNarrow,
    get battle() { return G.battle; },
    get zoneKey() { return G.zoneKey; }, setMode(m) { G.mode = m; },
    setGuestIntent: applyGuestIntent, snapshotState, resolveSongs: SONGS, setCompanion,
    item, battleSync, endBattle, buyItem, joinParty, leaveParty, benchMember, toggleActive, setActive, partyDef, memberStats, ensureParty, weaponDef, armorDef, gearDef, gearNoise, isEquipped, SONGS, xpNeed, sellPrice, sellItem, narrowState,
  };
  return API;
})();
