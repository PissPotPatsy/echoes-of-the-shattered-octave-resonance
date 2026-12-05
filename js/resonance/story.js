// ============================================================
//  story.js — Book One, carried over from the main game.
//
//  Loaded after content.js. It adds to RES.CONTENT rather than replacing it:
//  the party (the six who walk with you), the traders' wares, and, in the
//  sections below, the four parts of the book with their places, people,
//  scenes, quests and foes. Canon text is the book's and the main game's
//  (lore/, PissPotPatsy/echoes-of-the-shattered-octave); anything invented
//  here for play is marked [PROPOSED] in a comment.
// ============================================================
'use strict';

(function () {
  const C = RES.CONTENT;
  const look = (id) => Object.assign({}, (C.NPCS[id] && C.NPCS[id].look) || {});
  const crowdLook = (name) => { const c = C.CROWD.find(x => x.name === name); return Object.assign({}, c ? c.look : {}); };

  // ---------------------------------------------------------------- the party
  // hp/atk/def/spd at level 1; each level adds hpLv health and atkLv attack.
  // ability: the art on the Ability command; songs: what they sing in the line.
  // Who fights in the book, and who only travels (lore/army briefs, Book One):
  //   Kaelen fights throughout. Lyra sings until the Hedge takes her voice in the Greening (C11:192); after that
  //   she whistles, writes on a slate and once kills a proctor with a marble finial (C15); her voice comes back
  //   "two tones lower" on Nullday night in the Coda (C23:84). Mags fights bare-handed and with an axe (C12, C17).
  //   The Aegis Sentinel (Wren Halloway, WG-41,005) follows Lyra from the Cloister and guards the party (C17, C21).
  //   Sable does not fight: she reads a man's entry and he stops (C15:184-192). Vane steers and Tobiah runs the
  //   shrouds; neither fights, so they serve aboard the Kestrel rather than in the line.
  C.PARTY = {
    lyra: {
      name: 'Lyra Ashgrove', short: 'Lyra', role: 'Cantor of Oakhaven', portrait: 'lyra',
      look: look('lyra'), weapon: 'knife', hp: 140, hpLv: 7, voice: 90, atk: 12, atkLv: 1.8, def: 5, spd: 98, strike: 'blade',
      battleAbility: (g) => g.flag('lyra_voice') ? ['ruined_chorus', 'Ruined Chorus'] : g.flag('lyra_mute') ? ['whistled_fifth', 'Whistled Fifth'] : ['tending_chorus', 'Tending Chorus'],
      songs: (g) => g.flag('lyra_voice') ? ['tending', 'fifth'] : g.flag('lyra_mute') ? [] : ['tending', 'fifth'],
      ability: 'tending_chorus', abilityName: 'Tending Chorus',
      bio: 'Cantor of Oakhaven, Tobin Ashgrove\'s daughter. A trained, clear, warm voice with a fierce moral spine.',
      note: (g) => g.flag('lyra_voice') ? 'Her voice came back two tones lower, furred. She sings with what is left, and it holds.' : g.flag('lyra_mute') ? 'The Hedge took her voice. She writes on a slate, whistles the fifth, and carries a tuning key.' : '',
      away: (g) => !!g.flag('rite_on') || !!g.flag('malting_raid'), awayText: 'Lyra cannot come now.',
    },
    kaelen: {
      name: 'Kaelen Vance', short: 'Kaelen', role: 'The Dissonant Blade', portrait: 'kaelen',
      look: look('kaelen'), weapon: 'longsword', hp: 210, hpLv: 10, voice: 40, atk: 23, atkLv: 2.4, def: 10, spd: 104, strike: 'glass',
      ability: 'dissonant_slash', abilityName: 'Dissonant Blade', songs: [],
      bio: 'The Governor\'s son, once Chief Resonant Engineer for the Synod. A glass left arm from the Foundry. Weary, understated; wants to carry all of it alone.',
      away: (g) => !!g.flag('rite_on'), awayText: 'Kaelen is at the drum, the supervising engineer with his toolbag.',
    },
    mags: {
      name: 'Mags Tennant', short: 'Mags', role: 'Bosun of the Kestrel', portrait: 'mags',
      // as her portrait (img/p_mags.jpg): cropped grey hair, a blue sea-coat with brass, the arm in a sling
      look: { skin: '#b9906c', hair: '#a9a49a', hairStyle: 'short', coat: '#2c3e5c', trim: '#c8b083', cloak: '#22324a', apron: '#d8cfbb', accent: '#a8863f', tall: 1.0, female: true },
      weapon: 'axe', hp: 185, hpLv: 9, voice: 30, atk: 20, atkLv: 2.3, def: 9, spd: 102, strike: 'heavy',
      ability: 'boarding_hook', abilityName: 'Boarding Hook', songs: [], deaf: true, sings: false,
      bio: 'The Kestrel\'s bosun. She reads lips and hand-cant, not minds. Deaf, so a chord that drops a man does nothing to her.',
    },
    sable: {
      name: 'Sable', short: 'Sable', role: 'Archivist of the Veil', portrait: 'sable',
      look: look('sable'), weapon: null, hp: 120, hpLv: 6, voice: 70, atk: 9, atkLv: 1.4, def: 4, spd: 100, strike: 'name', reader: true,
      ability: 'read_name', abilityName: 'Read the Entry', songs: ['name'],
      bio: 'An archivist of the Silent Veil, forty-one by her own count. The Bound Ledger floats at her left elbow. She does not fight: she reads a man his entry, and he stops. Her Ledger shows every foe\'s weak notes.',
    },
    aegis: {
      name: 'The Aegis Sentinel', short: 'Aegis', role: 'DEFEND THE SINGERS', portrait: 'aegis',
      look: { skin: '#8f7a52', coat: '#6a5a3c', trim: '#a8863f', cloak: '#8a2a24', accent: '#c0a6ff', tall: 1.45 },
      drawAs: 'aegis', weapon: null, hp: 300, hpLv: 13, voice: 0, atk: 21, atkLv: 2.2, def: 16, spd: 70, strike: 'heavy',
      ability: 'defend_singers', abilityName: 'Defend the Singers', songs: [], sings: false, mute: true,
      bio: 'Nine feet of bronze and iron around a glass core, entry 41,005. Sable sang it Hymn 9 and it knelt and chimed the alto line. It follows Lyra about eight paces behind, with a red cloak folded in its fist. It has no voice.',
    },
  };

  // ---------------------------------------------------------------- foes of the later chapters
  // notes: break notes (weak / immune); act: their blows (a list rotates by round).
  Object.assign(C.ENEMIES, {
    aegis: {
      name: 'The Aegis Sentinel', kind: 'sentinel', hp: 520, dmg: 24, speed: 50, xp: 0, aggro: 0, reach: 80, poise: 120, radius: 28, height: 150,
      look: { bronze: '#8f7a52', iron: '#4f4c47', core: '#c0a6ff' },
      desc: 'Nine feet of bronze and iron round a glass core. DEFEND THE SINGERS. It is not fighting you. It is guarding empty risers.',
      tell: 'A chord drops anyone who can hear it. Hold until the hymn is sung.',
      notes: { n: 6, weak: ['song'], immune: ['glass', 'name'] },
      act: [
        { label: 'puts the back of its hand through the line', foretell: 'turning toward the risers', mult: 1.2 },
        { label: 'sounds the chord', foretell: 'drawing a breath it does not need', aoe: true, mult: .7, chord: true },
        { label: 'stands between you and the risers', foretell: 'ticking like a wound clock', mult: .9 },
      ],
    },
  });

  // ---------------------------------------------------------------- traders
  // who sells what, and for how much. The dialogue's "trade" opens these wares.
  C.SHOPS = {
    bettany: { who: 'Bettany', wares: [['tonic', 5], ['honey', 4], ['pellets', 1], ['whistle', 8], ['gloves', 6], ['cap', 6], ['softboots', 10], ['hobnails', 11]] },
    vane: { who: 'Captain Vane', wares: [['pellets', 1], ['pistol', 50], ['axe', 38], ['crossbow', 60], ['buckler', 16], ['tonic', 6]] },
    tobiah: { who: 'Tobiah Marsh', wares: [['maul', 110], ['gauntlets', 26], ['greaves', 28], ['kettle', 22], ['brass', 7]] },
    salvager: { who: 'Ysolde Marrow', wares: [['kite', 34], ['chain', 80], ['bellhelm', 48], ['brig', 62], ['honey', 5], ['glass', 16]] },
    hob: { who: 'Hob', wares: [['synodrobe', 34], ['tonic', 6], ['lure', 5], ['thread', 3], ['hushwool', 8]] },
    orrin: { who: 'Orrin Pale', wares: [['tollhammer', 75], ['plate', 130], ['honey', 5], ['tonic', 6]] },
  };
})();

// ============================================================
//  Scenes and the story's hooks.
// ============================================================
(function () {
  const C = RES.CONTENT;

  // people who appear only in scenes, dressed as the book has them
  C.STAGE_LOOKS = {
    // "robes the red of banked coals, hooded", each with a fire-stave (C07:34)
    flambeau: { skin: '#c49a78', coat: '#7a2a1c', trim: '#3a1a12', hood: '#6a2418', cloak: '#5a1e14', dress: '#6e261a', tall: 1.02 },
    // thirty in the choir, "young men and young women in white... gorgets of gold at their throats" (C07:30)
    choir: { skin: '#d6ae8a', hair: '#5a4030', hairStyle: 'short', coat: '#ece6d8', trim: '#d9a441', dress: '#e6e0d2', accent: '#d9a441', tall: .96 },
    choirF: { skin: '#d8a77f', hair: '#7a4a30', hairStyle: 'bun', coat: '#ece6d8', trim: '#d9a441', dress: '#e6e0d2', accent: '#d9a441', female: true, tall: .94 },
    // Ignatius Crane, thirty-eight, the censer and the white silk glove (C07:64)
    crane: { skin: '#cfa888', hair: '#3a2e26', hairStyle: 'short', coat: '#7a1e18', trim: '#d9a441', cloak: '#5e1612', dress: '#7a1e18', accent: '#ece6d8', tall: 1.04 },
    // the two Church sisters, "in grey with gold at their collars" (C09:14)
    sister: { skin: '#d2a684', hair: '#6a5848', hairStyle: 'bun', coat: '#7c7a74', trim: '#d9a441', dress: '#6e6c66', hood: '#6e6c66', female: true, tall: .95 },
    hollow: { skin: '#a9a69a', hair: '#7a7468', hairStyle: 'short', coat: '#5c5a52', trim: '#4a4842', tall: .98 },
  };

  const S = (beats, o) => Object.assign({ beats }, o || {});
  C.SCENES = {
    // ---- the opening, as the main game opens Book One (cinematic24: the Catechism, the narrator, the Church on the road)
    opening: S([
      { who: 'The Catechism of the Pure Note', vo: ['ignatius.open.catechism.0', 'chorus_congregation.open.catechism.0', 'ignatius.open.catechism.1', 'chorus_congregation.open.catechism.1'],
        text: '<i>What is holiness?</i><br>One note, held without end.<br><i>What is sin?</i><br>The second note.',
        stage: { zone: 'oakhaven', at: [1500, 1980], cam: [1500, 600, 1.25], tod: .97, hidePlayer: true, hide: 'all', snap: true } },
      { vo: ['narrator.open.0'], text: 'It is autumn, in the four hundred and nineteenth year of the Synod Reckoning. Seven years ago the Light let go.',
        stage: { cam: [1500, 1300, .9], tod: .74 } },
      { vo: ['narrator.open.1'], text: 'You have come up the Greenroot road to Oakhaven, capital of the Resonant Reach, a town that lives inside a hedge three men deep of thorn and packed wool, planted to swallow its own sounds.',
        stage: { cam: [1500, 1750, 1.3], tod: .8, actors: { you: { who: 'player', at: [1505, 2100], to: [1505, 1860], t: 4 } } } },
      { vo: ['narrator.open.2'], text: 'Too loud brings the hounds. Too still brings the Hush. Every child here can skip to the rhyme.',
        stage: { zone: 'reach', at: [1900, 2700], cam: [1770, 2190, 1.5], tod: .95, hidePlayer: true, actors: { you: null, h1: { who: 'hound', at: [1720, 2200], face: 1 }, h2: { who: 'hound', at: [1810, 2185], face: -1 }, h3: { who: 'hound', at: [1765, 2240], to: [1840, 2250], t: 6 } } } },
      { vo: ['narrator.open.3', 'ignatius.open.onenote'], text: 'The Church is coming up the road behind you, singing under glass-fire. In nine days it will hold its Pure Note over this town, and a Cantor will be walked down a shaft in white to sing a god to sleep.<br><br><i>One note. One law. One hand.</i>',
        stage: { zone: 'oakhaven', at: [1500, 1960], cam: [1500, 1720, 1.35], tod: .84, hidePlayer: true, actors: {
          h1: null, h2: null, h3: null, you: null,
          c1: { who: 'choir', at: [1478, 2060], to: [1478, 1812], t: 5 }, c2: { who: 'choirF', at: [1530, 2066], to: [1530, 1818], t: 5 },
          f1: { who: 'flambeau', at: [1440, 2110], to: [1440, 1856], t: 5, weapon: 'stave' }, f2: { who: 'flambeau', at: [1568, 2116], to: [1568, 1862], t: 5, weapon: 'stave' },
          ig: { who: 'crane', at: [1505, 2160], to: [1505, 1905], t: 5, weapon: 'censer' },
        } } },
      { vo: ['narrator.open.4'], text: 'Nobody has rung a bell in Oakhaven since the Synod took them all for bore-teeth. Tonight is Nullday, the old rest-day, the day people fear.',
        stage: { cam: [1500, 1160, 1.1], tod: .86, actors: { c1: null, c2: null, f1: null, f2: null, ig: null } } },
    ], { id: 'opening', kicker: 'Book One', title: 'The Silenced Province',
      after: (g) => { if (RES.UI) RES.UI.area('Oakhaven', 'inside the Hedge', 'The Resonant Reach'); g.say('The Cantor has sent for you. Her house is south of the square.'); } }),
  };
  for (const k in C.SCENES) C.SCENES[k].id = C.SCENES[k].id || k;

  // ---------------------------------------------------------------- hooks
  // An event bus the parts of the book hang their play on (js/resonance/book/part*.js):
  //   RES.STORY.on('newgame' | 'zone' | 'interact' | 'victory' | 'defeat' | 'rest' | 'tick', fn)
  //   interact handlers return true when they have handled the thing; the first that does wins.
  const handlers = {};
  RES.STORY = {
    on(ev, fn) { (handlers[ev] = handlers[ev] || []).push(fn); },
    emit(ev, ...args) { for (const fn of (handlers[ev] || [])) { try { const r = fn(...args); if (r === true && ev === 'interact') return true; } catch (e) { console.warn('story ' + ev, e); } } return false; },
    play(id) { return RES.SCENES ? RES.SCENES.play(id) : Promise.resolve(false); },
    onNewGame() {
      const G = RES.GAME.G;
      this.emit('newgame', RES.GAME.g);
      // automated test browsers skip straight to play; they call RES.STORY.play('opening') when they want it
      if (G.flags.seen_opening || (typeof navigator !== 'undefined' && navigator.webdriver)) return;
      setTimeout(() => this.play('opening').then(() => { const p = G.player; if (p) RES.ENGINE.cameraTo(p.x, p.y - 30, 1.05); }), 700);
    },
    onZone(key, o) { this.emit('zone', key, o || {}, RES.GAME.g); },
    interact(t, g) { return this.emit('interact', t, g); },
    onVictory(b, g) { this.emit('victory', b, g); },
    // the Wearer's end belongs to the Coda (part four sets this); until then the old ending stands
    onWearerDown: null,
  };
})();
