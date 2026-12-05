// Book One systems: gear by slot, traders, the party, and narrated scenes.
// Run from this repository's root:  node test/book.test.js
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

    // ---- gear: armour by slot, summed; two hands push the shield off; a trader sells
    const gear = await page.evaluate(() => {
      const G = RES.GAME.G, out = {};
      localStorage.clear(); RES.GAME.newGame('Sleeves', 'blade', {}, null); RES.UI.startPlay();
      const base = RES.GAME.gearDef();
      for (const id of ['kettle', 'gauntlets', 'greaves', 'kite', 'plate']) { RES.GAME.giveItem ? RES.GAME.giveItem(id, 1) : (G.inv[id] = 1); RES.GAME.equipItem(id); }
      out.sum = RES.GAME.gearDef(); out.expect = 5 + 5 + 6 + 8 + 24;
      out.base = base; out.head = G.equip.head; out.body = G.equip.armor;
      out.loud = RES.GAME.gearNoise() > 2;
      G.inv.spear = 1; RES.GAME.equipItem('spear'); out.offAfterSpear = G.equip.off;
      G.player.gold = 100; const before = G.inv.crossbow || 0; out.bought = RES.GAME.buyItem('crossbow', 60) && (G.inv.crossbow || 0) === before + 1 && G.player.gold === 40;
      out.poor = RES.GAME.buyItem('plate', 130) === false;
      return out;
    });
    ok(gear.sum === gear.expect && gear.head === 'kettle' && gear.body === 'plate', 'armour goes on by slot and defence is summed (' + JSON.stringify(gear) + ')');
    ok(gear.offAfterSpear === null && gear.loud, 'a two-handed spear puts the shield away; bell-plate is loud');
    ok(gear.bought && gear.poor, 'a trader sells for sovereigns, and not on credit');

    // ---- the party: who can join, three walk with you, four in the line, vitals kept
    const party = await page.evaluate(() => {
      const G = RES.GAME.G, out = {};
      for (const id of ['lyra', 'kaelen', 'mags', 'sable', 'aegis']) RES.GAME.joinParty(id, true);
      out.roster = RES.GAME.ensureParty().roster.join(','); out.active = RES.GAME.ensureParty().active.join(',');
      out.noVane = !RES.CONTENT.PARTY.vane && !RES.CONTENT.PARTY.tobiah;
      RES.GAME.toggleActive('aegis'); out.fourthRefused = !RES.GAME.ensureParty().active.includes('aegis');
      RES.GAME.setActive(['kaelen', 'mags', 'aegis']);
      out.followers = (G.followers || []).map(f => f.id).join(',');
      RES.GAME.loadZone('reach', 1620, 1750);
      const foes = G.enemies.filter(e => !e.dead).slice(0, 2);
      RES.GAME.startBattle(foes);
      out.line = G.battle.party.map(c => c.memberId || 'you').join(',');
      const mags = G.battle.party.find(c => c.memberId === 'mags');
      out.magsDeaf = !!(mags && mags.deaf);
      const aegis = G.battle.party.find(c => c.memberId === 'aegis');
      aegis.hp = 77; RES.GAME.battleSync && RES.GAME.battleSync();
      RES.GAME.endBattle();
      out.kept = RES.GAME.ensureParty().hp.aegis === 77;
      // Lyra's voice follows the book: sings, then the Hedge takes it, then it comes back two tones lower
      const lyra = RES.CONTENT.PARTY.lyra, g = RES.GAME.g;
      out.lyra0 = lyra.battleAbility(g)[0];
      G.flags.lyra_mute = 1; out.lyra1 = lyra.battleAbility(g)[0] + ':' + lyra.songs(g).length;
      G.flags.lyra_voice = 1; out.lyra2 = lyra.battleAbility(g)[0];
      // save and load keep the roster and the line
      const data = RES.GAME.serialize(); RES.GAME.restore(JSON.parse(JSON.stringify(data)));
      out.restored = RES.GAME.ensureParty().active.join(',') + '|' + (RES.GAME.G.followers || []).length;
      return out;
    });
    ok(party.roster === 'lyra,kaelen,mags,sable,aegis' && party.active === 'lyra,kaelen,mags' && party.fourthRefused, 'five can join and three walk with you (' + JSON.stringify(party) + ')');
    ok(party.noVane, 'Vane and Tobiah serve aboard, not in the line: the book never has them fight');
    ok(party.line === 'you,kaelen,mags,aegis' && party.followers === 'mags,aegis', 'the whole active line fights; the others follow on the road');
    ok(party.magsDeaf && party.kept, 'Mags is deaf in the line; the Aegis keeps its wounds after the fight');
    ok(party.lyra0 === 'tending_chorus' && party.lyra1 === 'whistled_fifth:0' && party.lyra2 === 'ruined_chorus', 'Lyra sings, loses her voice to the Hedge, and sings again in the Coda');
    ok(party.restored === 'kaelen,mags,aegis|2', 'a saved chronicle keeps the party (' + party.restored + ')');

    // ---- a narrated scene: staged in the live world, voiced by the recordings, skippable
    const scene = await page.evaluate(async () => {
      const G = RES.GAME.G, out = {};
      RES.SCENES.settings.readAloud = false;
      await RES.SCENES.ready;
      out.lines = Object.keys(RES.SCENES.lines()).length;
      out.voiced = !!RES.SCENES.lines()['narrator.open.0'];
      const done = RES.STORY.play('opening');
      out.mode = G.mode; out.cur = RES.SCENES.current().id;
      RES.SCENES.next(); RES.SCENES.next(); RES.SCENES.next(); RES.SCENES.next();
      out.staged = !!(G.stage && Object.keys(G.stage.actors).length);
      out.zone = G.zoneKey;
      RES.SCENES.skip(); await done;
      out.after = G.mode; out.seen = !!G.flags.seen_opening; out.cleared = !G.stage;
      return out;
    });
    ok(scene.voiced && scene.lines > 300, 'the recorded story lines are loaded (' + scene.lines + ')');
    ok(scene.mode === 'scene' && scene.cur === 'opening' && scene.staged, 'the opening plays as a scene staged in the world (' + JSON.stringify(scene) + ')');
    ok(scene.after === 'play' && scene.seen && scene.cleared, 'skipping a scene returns to play, marks it seen and clears the stage');

    await frames(page, 10);
    ok(!errors.length, 'no page errors: ' + (errors.join('; ') || 'none'));
  } catch (error) {
    console.log('FAIL exception: ' + (error && error.stack || error));
    fails++;
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (server) await server.stop().catch(() => {});
  }
  console.log(fails ? 'FAILED ' + fails : 'OK book');
  process.exitCode = fails ? 1 : 0;
})();
