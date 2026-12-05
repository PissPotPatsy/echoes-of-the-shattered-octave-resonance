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
  C.PARTY = {
    lyra: {
      name: 'Lyra Ashgrove', short: 'Lyra', role: 'Cantor of Oakhaven', portrait: 'lyra',
      look: look('lyra'), weapon: 'knife', hp: 140, hpLv: 7, voice: 90, atk: 12, atkLv: 1.8, def: 5, spd: 98, strike: 'blade',
      // the Rite tears her voice; she sings again only once Kaelen has told her everything (lyra_voice)
      battleAbility: (g) => g.flag('lyra_voice') ? ['ruined_chorus', 'Ruined Chorus'] : g.flag('rite_done') ? ['breathed_root', 'Breathed Root'] : ['tending_chorus', 'Tending Chorus'],
      songs: (g) => g.flag('lyra_voice') ? ['tending', 'fifth', 'root'] : g.flag('rite_done') ? [] : ['tending', 'fifth'],
      ability: 'tending_chorus', abilityName: 'Tending Chorus',
      bio: 'Cantor of Oakhaven, Tobin Ashgrove\'s daughter. A trained, clear, warm voice with a fierce moral spine.',
      bioAfter: (g) => g.flag('lyra_voice') ? 'Her voice came back lower and cracked, a Cantor\'s diction still under it. She sings with what is left, and it holds.' : g.flag('rite_done') ? 'The Rite took her voice. She breathes the Root note instead of singing it: a thread, enough to close a cut.' : '',
      away: (g) => !!g.flag('rite_on'), awayText: 'Lyra is in white, between the sisters. She walks with the column now.',
    },
    kaelen: {
      name: 'Kaelen Vance', short: 'Kaelen', role: 'The Dissonant Blade', portrait: 'kaelen',
      look: look('kaelen'), weapon: 'longsword', hp: 210, hpLv: 10, voice: 40, atk: 23, atkLv: 2.4, def: 10, spd: 104, strike: 'glass',
      ability: 'dissonant_slash', abilityName: 'Dissonant Blade', songs: [],
      bio: 'The Governor\'s son, once Chief Resonant Engineer for the Synod. A glass left arm from the Foundry. Weary, understated; wants to carry all of it alone.',
    },
    tobiah: {
      name: 'Tobiah Marsh', short: 'Tobiah', role: 'Second engineer', portrait: 'tobiah',
      look: look('tobiah'), weapon: 'maul', hp: 160, hpLv: 8, voice: 40, atk: 18, atkLv: 2.2, def: 8, spd: 90, strike: 'heavy',
      ability: 'release_valve', abilityName: 'Release Valve', songs: [],
      bio: 'Junior engineer of the Oakhaven works, then the Kestrel\'s second engineer. Keeps the honest copy of everything. His mother took him to hear the Sky Choir.',
    },
    vane: {
      name: 'Captain Vane', short: 'Vane', role: 'The Drift-Kestrel', portrait: 'vane',
      look: look('vane'), weapon: 'pistol', hp: 175, hpLv: 8, voice: 40, atk: 20, atkLv: 2.3, def: 8, spd: 112, strike: 'glass',
      ability: 'broadside', abilityName: 'Broadside', songs: [],
      bio: 'Corsair captain of the airship Drift-Kestrel. Counts children onto his deck four to a line, and counts them again at night.',
    },
    sable: {
      name: 'Sable', short: 'Sable', role: 'Archivist of the Veil', portrait: 'sable',
      look: look('sable'), weapon: 'knife', hp: 130, hpLv: 6, voice: 70, atk: 12, atkLv: 1.8, def: 5, spd: 100, strike: 'name',
      ability: 'read_name', abilityName: 'Read the Name', songs: ['name'],
      bio: 'A Veil scribe who reads names out of a floating book to the Hollows. She says she is a list, not a person, and joins for arithmetic, not hope. Her Ledger shows every foe\'s weak notes.',
    },
    mags: {
      name: 'Mags Tennant', short: 'Mags', role: 'Bosun of the Kestrel', portrait: 'mags',
      look: Object.assign(crowdLook('Mags'), { coat: '#3f4a52', apron: null }), weapon: 'axe', hp: 185, hpLv: 9, voice: 30, atk: 20, atkLv: 2.3, def: 9, spd: 102, strike: 'heavy',
      ability: 'boarding_hook', abilityName: 'Boarding Hook', songs: [], deaf: true, sings: false,
      bio: 'The Kestrel\'s bosun. She reads lips, not minds, and splices one-handed with her collarbone strapped. Sound does not reach her, so the Quiet cannot take it from her.',
    },
  };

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
