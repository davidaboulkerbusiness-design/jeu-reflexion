/* Essai de bout en bout à 390 px : joue les 5 premiers niveaux au doigt (glisser),
   vérifie étoiles, annuler, indice, sauvegarde, mode sombre et hors ligne.
   Usage : node test/e2e.js [dossier de captures] */
'use strict';
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const assert = require('assert');
const { LEVELS } = require('../levels.js');
const SHOTS = process.argv[2] || path.join(__dirname, 'captures');
const PORT = 8123, URL = `http://localhost:${PORT}/`;
const VEC = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };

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
    const swipe = async (d) => {
      const [dx, dy] = VEC[d];
      await page.mouse.move(195, 430); await page.mouse.down();
      await page.mouse.move(195 + dx * 30, 430 + dy * 30, { steps: 3 });
      await page.mouse.move(195 + dx * 90, 430 + dy * 90, { steps: 3 });
      await page.mouse.up(); await page.waitForTimeout(650);
    };
    await page.goto(URL); await page.waitForTimeout(300);
    assert.strictEqual(await page.evaluate(() => document.documentElement.scrollWidth), 390, 'pas de débordement horizontal');
    await shot('00-accueil');
    assert.strictEqual(await page.locator('.lv').count(), 40);
    assert.strictEqual(await page.locator('.lv:not(.locked)').count(), 3);

    await page.locator('.lv').first().click();
    for (let i = 0; i < 5; i++) {
      const lv = LEVELS[i];
      await page.waitForTimeout(250);
      assert.strictEqual(await page.textContent('#lvl-name'), 'Niveau ' + lv.id);
      await shot(`0${i + 1}-niveau-debut`);
      if (i === 1) { // annuler puis indice
        await swipe(lv.sol[0]);
        assert.strictEqual(await page.textContent('#moves'), '1');
        await page.click('[data-act=undo]'); await page.waitForTimeout(300);
        assert.strictEqual(await page.textContent('#moves'), '0');
        await page.click('[data-act=hint]'); await page.waitForTimeout(500);
        assert.strictEqual(await page.getAttribute('#hint-arrow', 'data-dir'), lv.sol[0], 'indice = premier coup du solveur');
        await shot('02-indice');
      }
      if (i === 2) { // un coup de trop, puis recommencer
        await swipe('U'); await swipe('D');
        await page.click('.bar [data-act=restart]'); await page.waitForTimeout(300);
        assert.strictEqual(await page.textContent('#moves'), '0');
      }
      for (const [k, d] of [...lv.sol].entries()) {
        await swipe(d);
        if (k === 0 && i >= 3) await shot(`0${i + 1}-niveau-milieu`);
      }
      await page.waitForSelector('#win:not([hidden])');
      await page.waitForTimeout(900);
      assert.strictEqual(await page.locator('#win-stars i.on').count(), 3, '3 étoiles au minimum');
      await shot(`0${i + 1}-niveau-gagne`);
      await page.click('[data-act=next]');
    }
    // Clavier sur le niveau 6
    await page.waitForTimeout(250);
    const KEY = { U: 'ArrowUp', D: 'ArrowDown', L: 'ArrowLeft', R: 'ArrowRight' };
    await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(500);
    await page.keyboard.press('u'); await page.waitForTimeout(300);
    for (const d of LEVELS[5].sol) { await page.keyboard.press(KEY[d]); await page.waitForTimeout(600); }
    await page.waitForSelector('#win:not([hidden])');
    await page.keyboard.press('Escape');

    // Sauvegarde après rechargement
    await page.reload(); await page.waitForTimeout(300);
    assert.strictEqual(await page.textContent('#total-stars'), '18');
    await shot('10-accueil-progression');

    // Mode sombre, sons coupés, aperçu des groupes suivants
    await page.click('#home [data-act=theme]');
    await page.click('#home [data-act=sound]');
    assert.strictEqual(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
    await shot('11-accueil-sombre');
    await page.evaluate((n) => { const s = JSON.parse(localStorage.getItem('sillage.v1')); for (let i = 1; i <= n; i++) s.best[i] = s.best[i] || 99; localStorage.setItem('sillage.v1', JSON.stringify(s)); }, 40);
    await page.reload(); await page.waitForTimeout(300);
    assert.strictEqual(await page.evaluate(() => document.documentElement.dataset.theme), 'dark', 'thème gardé');
    for (const n of [17, 24, 28, 33, 40]) {
      await page.locator('.lv').nth(n - 1).click(); await page.waitForTimeout(300);
      await shot(`2-niveau-${n}-sombre`);
      for (const d of LEVELS[n - 1].sol.slice(0, 3)) await swipe(d);
      await shot(`2-niveau-${n}-apres-3-coups`);
      await page.click('[data-act=hint]'); await page.waitForTimeout(300);
      assert.strictEqual(await page.getAttribute('#hint-arrow', 'data-dir'), LEVELS[n - 1].sol[3]);
      await page.click('[data-act=home]');
    }
    await page.click('#home [data-act=theme]');
    await page.locator('.lv').nth(39).click(); await page.waitForTimeout(300);
    await shot('3-niveau-40-clair');

    // Hors ligne : le service worker doit resservir tout le jeu
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForTimeout(500);
    await ctx.setOffline(true);
    await page.reload(); await page.waitForTimeout(400);
    assert.strictEqual(await page.locator('.lv').count(), 40, 'jouable hors ligne');
    await page.locator('.lv').first().click(); await swipe('R');
    await page.waitForSelector('#win:not([hidden])');
    assert.deepStrictEqual(errors, [], 'aucune erreur dans la console');
    console.log('E2E réussi. Captures dans', SHOTS);
  } finally {
    await browser.close(); server.kill();
  }
})().catch((e) => { console.error(e); process.exit(1); });
