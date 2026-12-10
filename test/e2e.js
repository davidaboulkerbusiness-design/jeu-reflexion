/* Essai de bout en bout sur écran d'iPhone (390 px, puis 375 x 667).
   Joue les 5 premiers niveaux en glissant, puis vérifie le tactile réel, le clavier, annuler,
   recommencer, indice, impasse, étoiles, sauvegarde, mode sombre, petit écran et hors ligne.
   Usage : node test/e2e.js [dossier de captures] */
'use strict';
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const assert = require('assert');
const E = require('../engine.js');
const { LEVELS } = require('../levels.js');
const SHOTS = process.argv[2] || path.join(__dirname, 'captures');
const PORT = 8123, URL = `http://localhost:${PORT}/`;
const VEC = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
const KEY = { U: 'ArrowUp', D: 'ArrowDown', L: 'ArrowLeft', R: 'ArrowRight' };
let step = 'démarrage';
const say = (s) => { step = s; console.log('·', s); };

// Cherche, sur un niveau à verre, une suite de coups qui mène à une position sans issue.
function findDeadEnd() {
  let seed = 7;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (const lv of LEVELS.filter((l) => l.g === 6)) {
    const L = E.parse(lv.rows);
    for (let t = 0; t < 400; t++) {
      let s = L.init, seq = '';
      for (let i = 0; i < 8; i++) {
        const d = E.DIR_KEYS[(rnd() * 4) | 0], n = E.move(L, s, d);
        if (!n || E.won(L, n)) continue;
        s = n; seq += d;
        if (E.solve(L, s) === null) return { id: lv.id, seq };
      }
    }
  }
  throw new Error('aucune impasse trouvée');
}

(async () => {
  const server = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    const shot = (n) => page.screenshot({ path: path.join(SHOTS, n + '.png') });
    const text = (sel) => page.textContent(sel);
    const settle = () => page.waitForTimeout(700);
    const swipe = async (d) => { // glisser à la souris (événements pointeur)
      const [dx, dy] = VEC[d];
      await page.mouse.move(195, 430); await page.mouse.down();
      await page.mouse.move(195 + dx * 30, 430 + dy * 30, { steps: 3 });
      await page.mouse.move(195 + dx * 90, 430 + dy * 90, { steps: 3 });
      await page.mouse.up(); await settle();
    };
    const cdp = await ctx.newCDPSession(page);
    const touch = async (d, x = 195, y = 430) => { // vrai doigt : événements tactiles du navigateur
      const [dx, dy] = VEC[d];
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      for (let i = 1; i <= 4; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx * 18 * i, y: y + dy * 18 * i }] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await settle();
    };
    const open = async (n) => { await page.locator('.lv').nth(n - 1).click(); await page.waitForTimeout(250); };
    const liveStars = () => page.locator('#live-stars i.on').count();

    say('accueil : 40 niveaux, 3 ouverts, pas de débordement');
    await page.goto(URL); await page.waitForTimeout(300);
    assert.strictEqual(await page.evaluate(() => document.documentElement.scrollWidth), 390);
    await shot('00-accueil');
    assert.strictEqual(await page.locator('.lv').count(), 40);
    assert.strictEqual(await page.locator('.lv:not(.locked)').count(), 3);
    assert.ok(await page.locator('.lv').nth(5).isDisabled(), 'niveau verrouillé non cliquable');

    say('niveau 1 : le geste est montré d’emblée');
    await open(1);
    assert.strictEqual(await page.getAttribute('#hint-arrow', 'data-dir'), 'R');
    assert.match(await text('#msg'), /Glisse le doigt/);

    for (let i = 0; i < 5; i++) {
      const lv = LEVELS[i];
      say(`niveau ${lv.id} joué en glissant (${lv.sol})`);
      await page.waitForTimeout(250);
      assert.strictEqual(await text('#lvl-name'), 'Niveau ' + lv.id);
      assert.strictEqual(await liveStars(), 3);
      await shot(`0${i + 1}-niveau-debut`);
      if (i === 1) { // annuler puis indice
        await swipe(lv.sol[0]);
        assert.strictEqual((await text('#moves')) + ' ' + (await text('#moves-word')), '1 coup');
        await page.click('[data-act=undo]'); await page.waitForTimeout(300);
        assert.strictEqual(await text('#moves'), '0');
        assert.ok(await page.locator('[data-act=undo]').isDisabled());
        await page.click('[data-act=hint]'); await page.waitForTimeout(500);
        assert.strictEqual(await page.getAttribute('#hint-arrow', 'data-dir'), lv.sol[0], 'indice = premier coup du solveur');
        assert.match(await text('#msg'), /Encore 2 coups/);
        await shot('02-indice');
      }
      if (i === 2) { // trop de coups : les étoiles à portée baissent, puis recommencer
        for (let k = 0; k < 12 && +(await text('#moves')) <= lv.min; k++) await swipe('LURD'[k % 4]);
        assert.ok(await liveStars() < 3, 'au-delà du minimum, moins de 3 étoiles à portée');
        await shot('03-etoiles-en-baisse');
        if (await page.locator('#win:not([hidden])').count()) await page.click('#win [data-act=restart]');
        else await page.click('.bar [data-act=restart]');
        await page.waitForTimeout(300);
        assert.strictEqual(await text('#moves'), '0');
        assert.strictEqual(await liveStars(), 3);
      }
      for (const [k, d] of [...lv.sol].entries()) {
        await swipe(d);
        if (k === 0 && i >= 3) await shot(`0${i + 1}-niveau-milieu`);
      }
      await page.waitForSelector('#win:not([hidden])');
      await page.waitForTimeout(900);
      assert.strictEqual(await page.locator('#win-stars i.on').count(), 3, '3 étoiles au minimum');
      assert.match(await text('#win-text'), /le minimum, parfait/);
      await shot(`0${i + 1}-niveau-gagne`);
      await page.click('[data-act=next]');
    }

    say('niveau 6 au clavier, avec annulation');
    await page.waitForTimeout(250);
    const wrong = 'URDL'.split('').find((d) => d !== LEVELS[5].sol[0] && E.move(E.parse(LEVELS[5].rows), E.parse(LEVELS[5].rows).init, d));
    await page.keyboard.press(KEY[wrong]); await settle();
    assert.strictEqual(await text('#moves'), '1');
    await page.keyboard.press('u'); await page.waitForTimeout(300);
    assert.strictEqual(await text('#moves'), '0');
    for (const d of LEVELS[5].sol) { await page.keyboard.press(KEY[d]); await settle(); }
    await page.waitForSelector('#win:not([hidden])');
    await page.keyboard.press('Enter');

    say('niveau 7 au doigt (événements tactiles réels), geste parti du bord de l’écran');
    await page.waitForTimeout(250);
    assert.strictEqual(await text('#lvl-name'), 'Niveau 7');
    for (const [k, d] of [...LEVELS[6].sol].entries()) await touch(d, k % 2 ? 100 : 195, k % 2 ? 250 : 600);
    await page.waitForSelector('#win:not([hidden])');
    assert.strictEqual(await page.locator('#win-stars i.on').count(), 3);
    await page.keyboard.press('Escape');

    say('sauvegarde après rechargement');
    await page.reload(); await page.waitForTimeout(300);
    assert.strictEqual(await text('#total-stars'), '21');
    assert.strictEqual(await page.locator('.lv:not(.locked)').count(), 10);
    await shot('10-accueil-progression');

    say('mode sombre et son coupé, gardés après rechargement');
    await page.click('#home [data-act=theme]');
    await page.click('#home [data-act=sound]');
    assert.strictEqual(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
    await page.waitForTimeout(400);
    await shot('11-accueil-sombre');
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('sillage.v1')); for (let i = 1; i <= 40; i++) s.best[i] = s.best[i] || 99; localStorage.setItem('sillage.v1', JSON.stringify(s)); });
    await page.reload(); await page.waitForTimeout(300);
    assert.strictEqual(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
    assert.strictEqual(await page.getAttribute('#home [data-act=sound]', 'aria-pressed'), 'false');

    say('chaque idée : trois coups de la solution, puis l’indice donne le quatrième');
    for (const n of [12, 17, 24, 28, 33, 38]) {
      await open(n);
      await shot(`2-niveau-${n}-sombre`);
      for (const d of LEVELS[n - 1].sol.slice(0, 3)) await swipe(d);
      await shot(`2-niveau-${n}-apres-3-coups`);
      await page.click('[data-act=hint]'); await page.waitForTimeout(300);
      assert.strictEqual(await page.getAttribute('#hint-arrow', 'data-dir'), LEVELS[n - 1].sol[3]);
      await page.click('[data-act=home]'); await page.waitForTimeout(150);
    }

    say('l’accueil retrouve le dernier niveau joué');
    assert.ok(await page.evaluate(() => window.scrollY) > 100);
    assert.ok(await page.locator('.lv').nth(37).isVisible());
    const box = await page.locator('.lv').nth(37).boundingBox();
    assert.ok(box.y > 0 && box.y + box.height < 844, 'niveau 38 dans l’écran');

    say('impasse : l’indice le dit, annuler en sort');
    const dead = findDeadEnd();
    await open(dead.id);
    for (const d of dead.seq) { await page.keyboard.press(KEY[d]); await settle(); }
    await page.click('[data-act=hint]'); await page.waitForTimeout(300);
    assert.match(await text('#msg'), /Impasse/);
    assert.strictEqual(await page.locator('#hint-arrow').count(), 0);
    await shot('30-impasse');
    await page.click('[data-act=undo]'); await page.waitForTimeout(300);
    await page.click('[data-act=hint]'); await page.waitForTimeout(300);
    assert.strictEqual(await page.locator('#hint-arrow').count(), 1, 'après annulation, il y a de nouveau un bon coup');
    await page.click('.bar [data-act=restart]'); await page.waitForTimeout(300);
    assert.strictEqual(await page.locator('.cell.glass.broken').count(), 0, 'recommencer répare le verre');
    await page.click('[data-act=home]');

    say('dernier niveau : 16 coups, fin du jeu');
    await page.click('#home [data-act=theme]');
    await open(40);
    await shot('3-niveau-40-clair');
    for (const d of LEVELS[39].sol) await swipe(d);
    await page.waitForSelector('#win:not([hidden])'); await page.waitForTimeout(900);
    assert.strictEqual(await text('#win-title'), 'Dernier niveau réussi');
    assert.strictEqual(await text('#next-btn'), 'Niveaux');
    await shot('3-niveau-40-gagne');
    await page.click('[data-act=next]');
    assert.ok(await page.locator('#home').isVisible());

    say('petit écran (375 x 667) : plateau 7 x 7 et boutons tiennent sans défilement');
    await page.setViewportSize({ width: 375, height: 667 });
    await open(40);
    const g = await page.evaluate(() => {
      const r = (s) => document.querySelector(s).getBoundingClientRect();
      return { board: r('#board'), bar: r('.bar'), counter: r('.counter'), sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight };
    });
    assert.strictEqual(g.sw, 375); assert.strictEqual(g.sh, 667);
    assert.ok(g.board.top >= g.counter.bottom && g.board.bottom <= g.bar.top, 'le plateau ne chevauche rien');
    assert.ok(g.bar.bottom <= 667 && g.board.width / 7 >= 44, 'cases assez grandes');
    await shot('4-petit-ecran');
    await page.click('[data-act=home]');
    await page.setViewportSize({ width: 390, height: 844 });

    say('hors ligne : le service worker ressert tout le jeu');
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForTimeout(500);
    await ctx.setOffline(true);
    await page.reload(); await page.waitForTimeout(400);
    assert.strictEqual(await page.locator('.lv').count(), 40);
    await open(1); await touch('R');
    await page.waitForSelector('#win:not([hidden])');
    assert.deepStrictEqual(errors.filter((e) => !/ERR_INTERNET_DISCONNECTED/.test(e)), [], 'aucune erreur dans la console');
    console.log('E2E réussi. Captures dans', SHOTS);
  } catch (e) {
    console.error('ÉCHEC à l’étape :', step);
    throw e;
  } finally {
    await browser.close(); server.kill();
  }
})().catch((e) => { console.error(e); process.exit(1); });
