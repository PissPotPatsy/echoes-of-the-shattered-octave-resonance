// Headless smoke test for single-player Resonance. It drives the paths that used to throw
// and checks that the page stays free of errors:
//   * the tannery bench and the town notice board open their menu tabs
//   * Rooke's List can be decided from the Pack, finishing "The Surgeon's List"
//   * Read the Name spends voice only once a target is chosen
//   * losing to the Wearer, waking, and fighting it again
//   * Kaelen's field ability during co-op, and a frame with hitstop set
//   * loading a chronicle does not carry the last chronicle's companion or boss along
//   * the lure reed draws idle enemies and the hush-whistle keeps a Quiet from noticing you
//   * the swarm's battle action, the turn-order names, and a #join= link opening the lobby
//   * break notes and Shattered, Breath spent on extra blows, selling, the Narrow, hidden caches,
//     the title Codex, and the victory pose
//
// Run from this repository's root:  node test/smoke.test.js
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const ROOT = path.join(__dirname, '..');
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2',
};
let fails = 0;
function ok(condition, label) {
  console.log((condition ? 'PASS ' : 'FAIL ') + label);
  if (!condition) fails++;
}

function startStaticServer() {
  const server = http.createServer((req, res) => {
    let pathname;
    try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
    catch (e) { res.writeHead(400); res.end(); return; }
    if (pathname === '/') pathname = '/index.html';
    const file = path.join(ROOT, pathname.replace(/^\/+/, ''));
    if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403); res.end(); return; }
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
      res.end(data);
    });
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({
    url: 'http://127.0.0.1:' + server.address().port, stop: () => new Promise((done) => server.close(done)),
  })));
}

const frames = (page, n) => page.evaluate((count) => new Promise((resolve) => {
  let i = 0; const step = () => (++i >= count ? resolve() : requestAnimationFrame(step)); requestAnimationFrame(step);
}), n);

(async () => {
  let server = null, browser = null;
  const errors = [];
  try {
    server = await startStaticServer();
    browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    await context.route('**/*', (route) => {
      const url = route.request().url();
      if (url.startsWith(server.url) || /^(data|blob):/.test(url)) route.continue(); else route.abort();
    });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::/.test(m.text())) errors.push(m.text()); });
    page.on('dialog', (d) => d.accept());
    await page.goto(server.url + '/');
    await page.waitForFunction(() => window.RES && RES.GAME && RES.GAME.G.mode === 'title');

    // bench and notice board
    const menus = await page.evaluate(() => {
      const G = RES.GAME.G, out = {};
      RES.GAME.newGame('Sleeves', 'blade', {}, null); RES.UI.startPlay();
      for (const [kind, dy] of [['bench', 20], ['notice', -30]]) {
        const it = G.zone.interact.find((i) => i.kind === kind);
        G.player.x = it.x; G.player.y = it.y + dy; G.mode = 'play';
        try { RES.GAME.interact(); out[kind] = RES.UI.debug().mode + ':' + RES.UI.debug().tab; }
        catch (e) { out[kind] = 'threw ' + e.message; }
        RES.UI.closeMenu();
      }
      return out;
    });
    ok(menus.bench === 'menu:craft', 'the tannery bench opens Crafting (' + menus.bench + ')');
    ok(menus.notice === 'menu:codex', 'the town notices open the Codex (' + menus.notice + ')');

    // Rooke's List through the Pack
    const sap = await page.evaluate(() => {
      const G = RES.GAME.G;
      RES.GAME.giveItem('sap_list', 1); RES.GAME.startQuest('sap', 0);
      RES.UI.openMenu('inventory');
      document.querySelector('[data-m="item"][data-id="sap_list"]').click();
      document.querySelector('[data-m="use"][data-id="sap_list"]').click();
      const choices = [...document.querySelectorAll('[data-m="sap"]')].map((b) => b.dataset.id).join(',');
      document.querySelector('[data-m="sap"][data-id="burn"]').click();
      RES.UI.closeMenu();
      return { choices, done: !!(G.quests.sap && G.quests.sap.done), held: RES.GAME.hasItem('sap_list') };
    });
    ok(sap.choices === 'burn,give' && sap.done && !sap.held, "Rooke's List can be decided from the Pack (" + JSON.stringify(sap) + ')');

    // Read the Name costs voice only when it lands
    const name = await page.evaluate(() => {
      const G = RES.GAME.G;
      RES.GAME.loadZone('reach', 1900, 1510, { snap: true }); RES.UI.startPlay(); G.skills.s_name = 1;
      RES.GAME.startBattle([{ kind: 'enemy', type: 'hound', x: G.player.x + 80, y: G.player.y, hp: 400, maxHp: 400, seed: 1, scale: 1, radius: 14, height: 90 }]);
      const b = G.battle; b.phase = 'command'; b.active = b.party[0]; b.active.voice = 50;
      RES.GAME.battleCommand('song'); RES.GAME.battleSong('name'); RES.GAME.battleBack();
      const afterBack = b.active.voice;
      b.phase = 'command'; RES.GAME.battleCommand('song'); RES.GAME.battleSong('name'); RES.GAME.battleTarget(b.foes[0].id);
      const afterCast = b.active.voice;
      G.battle = null; G.mode = 'play'; RES.UI.battleEnd();
      return { afterBack, afterCast };
    });
    ok(name.afterBack === 50 && name.afterCast < 50, 'Read the Name: Back keeps the voice, a target spends it (' + JSON.stringify(name) + ')');

    // lose to the Wearer, wake, fight again
    await page.evaluate(() => {
      const G = RES.GAME.G;
      RES.GAME.newGame('Sleeves', 'blade', {}, null); RES.UI.startPlay(); G.flags.coil_done = 1;
      RES.GAME.loadZone('deepgrove', 1100, 640, { snap: true }); RES.UI.startPlay();
      const gate = G.zone.interact.find((i) => i.kind === 'bossgate'); G.player.x = gate.x; G.player.y = gate.y + 20;
      RES.GAME.interact();
      G.battle.party.forEach((c) => { c.hp = 1; });
    });
    for (let i = 0; i < 200; i++) {
      const mode = await page.evaluate(() => {
        const G = RES.GAME.G, b = G.battle;
        if (b && b.phase === 'command') RES.GAME.battleCommand('guard');
        return G.mode;
      });
      if (mode === 'dead') break;
      await frames(page, 6);
    }
    await page.evaluate(() => document.getElementById('btn-wake').click());
    await frames(page, 30);
    const boss = await page.evaluate(() => {
      const G = RES.GAME.G;
      const out = { mode: G.mode, fatal: !document.getElementById('fatal').hidden };
      RES.GAME.loadZone('deepgrove', 1100, 640, { snap: true }); RES.UI.startPlay();
      const gate = G.zone.interact.find((i) => i.kind === 'bossgate'); G.player.x = gate.x; G.player.y = gate.y + 20;
      RES.GAME.interact();
      out.again = !!(G.battle && G.battle.boss);
      return out;
    });
    ok(boss.mode === 'play' && !boss.fatal && boss.again, 'after losing to the Wearer you wake and can fight it again (' + JSON.stringify(boss) + ')');

    // Kaelen's field ability while linked, and a frame with hitstop
    const coop = await page.evaluate(() => {
      const G = RES.GAME.G, out = {};
      RES.GAME.newGame('Sleeves', 'blade', {}, null); RES.UI.startPlay(); RES.GAME.setCompanion('kaelen');
      RES.GAME.loadZone('reach', 1900, 1510, { snap: true }); RES.UI.startPlay();
      for (const role of ['host', 'guest']) {
        G.net.role = role; G.net.connected = true; G.companion.cds.ability = 0;
        const en = G.enemies.find((e) => !e.dead); en.hp = 1; en.x = G.player.x + 60; en.y = G.player.y;
        try { RES.GAME.companionCommand('ability'); out[role] = 'ok'; } catch (e) { out[role] = e.message; }
      }
      G.net.role = null; G.net.connected = false;
      G.hitstop = .05;
      try { RES.GAME.update(1 / 60); out.hitstop = 'ok'; } catch (e) { out.hitstop = e.message; }
      return out;
    });
    ok(coop.host === 'ok' && coop.guest === 'ok', "Kaelen's field ability works for a linked host and guest (" + JSON.stringify(coop) + ')');
    ok(coop.hitstop === 'ok', 'a frame with hitstop runs (' + coop.hitstop + ')');

    // load after playing: no stale companion or boss
    const stale = await page.evaluate(() => {
      const G = RES.GAME.G;
      RES.GAME.newGame('Solo', 'blade', {}, null); const code = RES.GAME.exportCode();
      RES.GAME.setCompanion('kaelen'); G.bossActive = true;
      RES.GAME.importCode(code);
      return { companion: G.companion ? G.companion.id : null, bossActive: G.bossActive, sameInv: G.inv === G.player.inv };
    });
    ok(!stale.companion && !stale.bossActive && stale.sameInv, 'loading a chronicle starts clean (' + JSON.stringify(stale) + ')');


    // lure reed and hush-whistle
    const items = await page.evaluate(() => {
      const G = RES.GAME.G, out = {};
      RES.GAME.newGame('Sleeves', 'blade', {}, null); RES.GAME.loadZone('reach', 1900, 1510, { snap: true }); RES.UI.startPlay();
      G.encounterCd = 0; G.player.fx = 1; G.player.fy = 0;
      const en = G.enemies.find((e) => e.type === 'hound' && !e.dead);
      G.inv.lure = 1; RES.GAME.useItem('lure');
      en.x = G.lure.x + 300; en.y = G.lure.y; en.state = 'idle';
      G.player.x = G.lure.x - 400; G.player.y = G.lure.y; G.encounterCd = 0;
      const before = Math.hypot(en.x - G.lure.x, en.y - G.lure.y);
      for (let i = 0; i < 60; i++) RES.GAME.update(1 / 30);
      out.lureCloser = before - Math.hypot(en.x - G.lure.x, en.y - G.lure.y);
      out.lureBattle = !!G.battle;
      G.lure = null; G.battle = null; G.mode = 'play'; RES.UI.battleEnd();
      const q = G.enemies.find((e) => e.type === 'quiet' && !e.dead);
      G.inv.whistle = 1; RES.GAME.useItem('whistle'); G.encounterCd = 0;
      G.player.x = q.x - 150; G.player.y = q.y; q.state = 'idle';
      for (let i = 0; i < 30; i++) RES.GAME.update(1 / 30);
      out.quietState = q.state; out.wardLeft = G.ward > 0;
      out.wardBattle = !!G.battle;
      G.ward = 0;
      for (let i = 0; i < 30 && !G.battle; i++) RES.GAME.update(1 / 30);
      out.afterWard = G.battle ? 'battle' : q.state;
      G.battle = null; G.mode = 'play'; RES.UI.battleEnd();
      return out;
    });
    ok(items.lureCloser > 20 && !items.lureBattle, 'the lure reed draws an idle hound to it (' + JSON.stringify(items) + ')');
    ok(items.quietState === 'idle' && items.wardLeft && !items.wardBattle && items.afterWard !== 'idle',
      'the hush-whistle keeps a Quiet from noticing you, and it hears you once the note wears off');

    // swarm action and turn-order names
    const names = await page.evaluate(() => {
      const G = RES.GAME.G;
      G.battle = null; G.mode = 'play'; G.encounterCd = 0;
      const mk = (t) => ({ kind: 'enemy', type: t, x: G.player.x + 80, y: G.player.y, hp: 60, maxHp: 60, seed: 2, scale: 1, radius: 14, height: 90 });
      RES.GAME.startBattle([mk('mite'), mk('proctor')]);
      const order = [...document.querySelectorAll('.bt-o')].map((n) => n.textContent);
      const b = G.battle; const mite = b.foes.find((f) => f.type === 'mite');
      b.queue = [mite]; b.turn = 0; b.phase = 'between'; b.t = 1;
      RES.GAME.update(1 / 30);
      const swarmAct = mite.action ? mite.action.label : null;
      G.battle = null; G.mode = 'play'; RES.UI.battleEnd();
      RES.GAME.startBattle([Object.assign(mk('wearer'), { boss: true, name: 'The Wearer' })]);
      const order2 = [...document.querySelectorAll('.bt-o')].map((n) => n.textContent);
      G.battle = null; G.mode = 'play'; G.bossActive = false; RES.UI.battleEnd();
      return { order: order.join(','), order2: order2.join(','), swarmAct };
    });
    ok(/Swarm/.test(names.order) && /Proctor/.test(names.order) && /Wearer/.test(names.order2) && !/\bThe\b/.test(names.order2),
      'turn order names the creature, not "The" or "Cacophony" (' + JSON.stringify(names) + ')');
    ok(names.swarmAct === 'strips the sound away', 'the swarm uses its own battle action (' + names.swarmAct + ')');

    // break notes, Breath, Shattered
    const brk = await page.evaluate(() => {
      const G = RES.GAME.G, out = {};
      RES.GAME.newGame('Sleeves', 'corsair', {}, null); RES.GAME.loadZone('reach', 1900, 1510, { snap: true }); RES.UI.startPlay();
      const p = G.player;
      RES.GAME.startBattle([{ kind: 'enemy', type: 'hound', x: p.x, y: p.y, hp: 900, maxHp: 900, seed: 1, scale: 1, radius: 14, height: 90 }]);
      const b = G.battle, hound = b.foes[0];
      out.notes = hound.notes; out.weak = hound.weak.join(',');
      b.phase = 'command'; b.active = b.party[0]; b.active.breath = 3; b.queue = [b.active, hound]; b.turn = 0;
      RES.GAME.battleBoost(2);
      RES.GAME.battleCommand('ability'); RES.GAME.battleTarget(hound.id);
      for (let i = 0; i < 80 && b.phase === 'anim'; i++) RES.GAME.update(1 / 20);
      out.breathLeft = b.party[0].breath;
      out.shattered = hound.shattered; out.known = hound.known.join(',');
      // an Attack with 2 Breath lands three blows
      b.phase = 'command'; b.active = b.party[0]; b.active.breath = 2; b.anim = null;
      RES.GAME.battleBoost(2); RES.GAME.battleCommand('attack'); RES.GAME.battleTarget(hound.id);
      out.hits = b.anim ? b.anim.hits : 0;
      G.battle = null; G.mode = 'play'; RES.UI.battleEnd();
      return out;
    });
    ok(brk.notes === 3 && brk.shattered && /glass/.test(brk.known) && brk.breathLeft <= 2 && brk.hits === 3,
      'Glass Shot with Breath shatters a hound; an Attack with 2 Breath lands 3 blows (' + JSON.stringify(brk) + ')');

    // selling, the Narrow, hidden caches, the victory pose
    const world = await page.evaluate(() => {
      const G = RES.GAME.G, out = {};
      RES.GAME.newGame('Sleeves', 'blade', {}, null); RES.UI.startPlay();
      G.inv.v_mesh = 1; const gold = G.player.gold; RES.GAME.sellItem('v_mesh');
      out.sold = G.player.gold - gold; out.keepsQuest = RES.GAME.sellPrice('coil') === 0;
      G.narrow = 90; out.loud = RES.GAME.narrowState(); G.narrow = 50; out.band = RES.GAME.inNarrowBand();
      RES.GAME.loadZone('reach', 1900, 1510, { snap: true }); RES.UI.startPlay();
      const cache = G.zone.interact.find((i) => i.kind === 'pickup' && i.data.hidden);
      out.cacheHidden = !RES.GAME.G.pickupDraws().some((d) => d.x === cache.x && d.y === cache.y);
      G.player.lamp = true;
      out.cacheShown = RES.GAME.G.pickupDraws().some((d) => d.x === cache.x && d.y === cache.y);
      const p = G.player;
      RES.GAME.startBattle([{ kind: 'enemy', type: 'mite', x: p.x, y: p.y, hp: 1, maxHp: 1, seed: 1, scale: 1, radius: 14, height: 30 }]);
      const vb = G.battle; vb.phase = 'command'; vb.active = vb.party[0];
      RES.GAME.battleCommand('attack'); RES.GAME.battleTarget(vb.foes[0].id);
      for (let i = 0; i < 80 && G.battle && G.battle.phase !== 'victory'; i++) RES.GAME.update(1 / 20);
      const me = RES.GAME.drawActors().find((a) => a.kind === 'player');
      out.victoryPose = G.battle && G.battle.phase === 'victory' ? me.state.action : 'no victory';
      G.battle = null; G.mode = 'play'; RES.UI.battleEnd();
      return out;
    });
    ok(world.sold === 7 && world.keepsQuest, 'a trader buys Proctor-Mesh for 7 and never a quest item (' + JSON.stringify(world) + ')');
    ok(world.loud === 'loud' && world.band, 'the Narrow reads Loud past 65 and the band at 50');
    ok(world.cacheHidden && world.cacheShown, 'a hidden cache shows only under the Lantern-Keeper\'s light');
    ok(world.victoryPose === 'cast', 'the party raises a hand at victory (' + world.victoryPose + ')');

    // fallen allies kneel; the Clerk's Ledger writes the bestiary line once
    const late = await page.evaluate(() => {
      const G = RES.GAME.G, out = {};
      RES.GAME.newGame('Sleeves', 'archivist', {}, null); RES.GAME.loadZone('reach', 1900, 1510, { snap: true }); RES.UI.startPlay();
      RES.GAME.setCompanion('lyra');
      const p = G.player, mk = () => ({ kind: 'enemy', type: 'legionnaire', x: p.x, y: p.y, hp: 400, maxHp: 400, seed: 1, scale: 1, radius: 14, height: 100 });
      RES.GAME.startBattle([mk()]);
      out.ledger = G.battle.log.some((l) => /^Ledger, Carillon Legionnaire: .* It breaks to its name and heavy blows\.$/.test(l));
      const ally = G.battle.party.find((c) => c.role === 'companion'); ally.alive = false; ally.hp = 0;
      const drawn = RES.GAME.drawActors().find((a) => a.kind === 'companion');
      out.kneel = !!(drawn && drawn.state.kneel && !drawn.state.dead && drawn.grey);
      G.battle = null; G.mode = 'play'; RES.UI.battleEnd();
      RES.GAME.startBattle([mk()]);
      out.ledgerOnce = !G.battle.log.some((l) => /^Ledger,/.test(l));
      G.battle = null; G.mode = 'play'; RES.UI.battleEnd();
      return out;
    });
    ok(late.ledger && late.ledgerOnce, 'the Ledger writes a foe\'s bestiary line the first time only (' + JSON.stringify(late) + ')');
    ok(late.kneel, 'a fallen ally kneels, greyed, instead of vanishing');

    // a shared #join= link opens the lobby with the code filled in
    const linkPage = await context.newPage();
    linkPage.on('pageerror', (e) => errors.push(e.message));
    await linkPage.goto(server.url + '/#join=KRT-4MW');
    await linkPage.waitForFunction(() => window.RES && RES.GAME && RES.GAME.G.mode === 'coop', null, { timeout: 10000 }).catch(() => {});
    const link = await linkPage.evaluate(() => ({ mode: RES.GAME.G.mode, code: document.getElementById('join-code').value, hash: location.hash }));
    ok(link.mode === 'coop' && link.code === 'KRT-4MW' && !link.hash, 'a #join= link opens the Together lobby with the code filled in (' + JSON.stringify(link) + ')');
    await linkPage.close();

    await frames(page, 10);
    ok(!errors.length, 'no page errors: ' + (errors.join('; ') || 'none'));
  } catch (error) {
    console.log('FAIL exception: ' + (error && error.stack || error));
    fails++;
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (server) await server.stop().catch(() => {});
  }
  console.log(fails ? 'FAILED ' + fails : 'OK smoke');
  process.exitCode = fails ? 1 : 0;
})();
