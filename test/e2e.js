/* Essai de bout en bout, comme un joueur : écrans d'iPhone de 320, 375 et 390 px.
   Premier lancement, geste tactile réel, niveaux joués, clavier, annuler, recommencer, indice, impasse,
   enchaînement rapide, reprise, défi du jour, réglages, progression, remise à zéro, fin, tailles d'écran, hors ligne.
   Usage : node test/e2e.js [dossier de captures] */
'use strict';
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const assert = require('assert');
const E = require('../engine.js');
const { LEVELS } = require('../levels.js');
const { DAILY } = require('../daily.js');
const SHOTS = process.argv[2] || path.join(__dirname, 'captures');
const PORT = 8123, URL = `http://localhost:${PORT}/`;
const VEC = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
const KEY = { U: 'ArrowUp', D: 'ArrowDown', L: 'ArrowLeft', R: 'ArrowRight' };
const SEEN = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1 };
const SIZES = [[320, 568], [375, 667], [390, 844]];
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
function todayIndex() {
  const d = new Date(), cum = [0, 31, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335];
  return cum[d.getMonth()] + d.getDate() - 1;
}

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT)], { cwd: path.join(__dirname, '..'), stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch();
  const errors = [];
  async function open(w, h, theme, state) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, colorScheme: theme || 'dark' });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(URL);
    if (state) {
      await page.evaluate((s) => localStorage.setItem('sillage.v2', JSON.stringify(s)), state);
      await page.reload();
    }
    await page.waitForTimeout(900);
    return { ctx, page };
  }
  const solved = (n, moves) => { const best = {}; for (let i = 1; i <= n; i++) best[i] = moves || LEVELS[i - 1].min; return best; };
  const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('sillage.v2')));
  const fits = async (page, what) => {
    const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
    assert.ok(m.sw <= m.iw, `${what} : la page déborde en largeur (${m.sw} > ${m.iw})`);
  };
  try {
    /* ---------- 1. Premier lancement, au doigt ---------- */
    let { ctx, page } = await open(390, 844);
    const shot = (n) => page.screenshot({ path: path.join(SHOTS, n + '.png') });
    const text = (sel) => page.textContent(sel);
    const settle = (ms) => page.waitForTimeout(ms || 700);
    const cdp = await ctx.newCDPSession(page);
    const touch = async (d, x = 195, y = 430) => { // vrai doigt : événements tactiles du navigateur
      const [dx, dy] = VEC[d];
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      for (const k of [20, 50, 90]) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx * k, y: y + dy * k }] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await settle();
    };
    const keys = async (seq, ms) => { for (const d of seq) { await page.keyboard.press(KEY[d]); await settle(ms); } };
    const goLevel = async (id) => { await page.evaluate((i) => document.querySelector(`.lv[data-level="${i}"]`).click(), id - 1); await settle(900); };
    const home = async () => { await page.evaluate(() => document.querySelector('#game [data-act=home]').click()); await settle(900); };

    say('premier lancement : seulement le titre, la pierre et cinq lanternes');
    assert.ok(await page.isVisible('#hero-board'));
    assert.ok(!(await page.isVisible('#chapters')), 'la liste des niveaux est cachée au premier lancement');
    assert.ok(await page.isVisible('.hand'), 'la main fantôme montre le geste');
    await fits(page, 'premier écran');
    await shot('01-premier-lancement');

    say('un geste du doigt vers la droite allume tout et ouvre le niveau 1');
    const box = await page.locator('#hero-board').boundingBox();
    await touch('R', 120, box.y + box.height / 2);
    await settle(1500);
    assert.ok(await page.isVisible('#game'), 'le jeu doit s’ouvrir après le premier geste');
    assert.strictEqual(await text('#lvl-name'), 'Niveau 1');
    assert.ok(await page.isVisible('#board .hand'), 'la main guide le premier coup du niveau 1');
    await shot('02-niveau-1');

    say('niveau 1 au doigt : victoire parfaite');
    await touch(LEVELS[0].sol[0]);
    await settle(1600);
    assert.ok(await page.isVisible('#sheet'), 'la feuille de victoire apparaît');
    assert.strictEqual(await text('#sheet-title'), 'Parfait');
    assert.strictEqual((await stored(page)).best[1], 1);
    await shot('03-victoire');

    say('niveaux 2 à 5 : suivant, puis la solution du solveur au doigt');
    for (let id = 2; id <= 5; id++) {
      await page.click('[data-act=next]'); await settle(900);
      assert.strictEqual(await text('#lvl-name'), 'Niveau ' + id);
      for (const d of LEVELS[id - 1].sol) await touch(d);
      await settle(1500);
      assert.strictEqual(await text('#sheet-title'), 'Parfait', 'niveau ' + id);
    }
    assert.deepStrictEqual(Object.keys((await stored(page)).best).length, 5);

    say('accueil : bouton Continuer, défi du jour, miniatures');
    await page.click('[data-act=next]'); await settle(600); await home();
    assert.match(await text('.cta'), /Continuer/);
    assert.match(await text('.cta'), /Niveau 6/);
    assert.ok(await page.isVisible('.daily'));
    assert.strictEqual(await page.locator('.lv.perfect').count(), 5);
    assert.ok(await page.locator('.lv[data-level="12"]').isDisabled(), 'les niveaux lointains restent verrouillés');
    await fits(page, 'accueil');
    await shot('04-accueil');
    await ctx.close();

    /* ---------- 2. Les commandes ---------- */
    ({ ctx, page } = await open(390, 844, 'dark', { best: solved(10), first: false, seen: {} }));
    const P = page;
    const shot2 = (n) => P.screenshot({ path: path.join(SHOTS, n + '.png') });
    const k2 = async (seq, ms) => { for (const d of seq) { await P.keyboard.press(KEY[d]); await P.waitForTimeout(ms || 700); } };
    const go2 = async (id) => { await P.evaluate((i) => document.querySelector(`.lv[data-level="${i}"]`).click(), id - 1); await P.waitForTimeout(900); };
    const home2 = async () => { await P.evaluate(() => document.querySelector('#game [data-act=home]').click()); await P.waitForTimeout(900); };

    say('nouveau chapitre : la carte de présentation apparaît une seule fois');
    await go2(11);
    assert.strictEqual(await P.textContent('#sheet-title'), 'Murs');
    assert.ok(await P.isVisible('#demo-board'));
    await P.waitForTimeout(1200); await shot2('05-presentation-murs');
    await P.click('.btn[data-act=close-sheet]'); await P.waitForTimeout(400);
    assert.ok(await P.isVisible('#board .hand'), 'main fantôme sur le premier niveau du chapitre 2');
    await home2(); await go2(11);
    assert.ok(!(await P.isVisible('#sheet')), 'la présentation ne revient pas');

    say('clavier, annuler, recommencer');
    const lv12 = LEVELS[11];
    await home2(); await go2(12);
    await k2(lv12.sol.slice(0, 2));
    assert.strictEqual(await P.textContent('#moves'), '2');
    await P.click('[data-act=undo]'); await P.waitForTimeout(400);
    assert.strictEqual(await P.textContent('#moves'), '1');
    await P.keyboard.press('u'); await P.waitForTimeout(400);
    assert.strictEqual(await P.textContent('#moves'), '0');
    assert.ok(await P.locator('[data-act=undo]').isDisabled());
    await k2(lv12.sol.slice(0, 1));
    await P.click('[data-act=restart]'); await P.waitForTimeout(400);
    assert.strictEqual(await P.textContent('#moves'), '0');

    say('indice : une pierre fantôme et un texte, qui suivent la solution');
    await P.click('[data-act=hint]'); await P.waitForTimeout(350);
    assert.ok(await P.locator('.stone.ghost').count() >= 1, 'pierre fantôme');
    assert.match(await P.textContent('#msg'), /Indice : glisse/);
    await shot2('06-indice');
    const names = { U: 'haut', D: 'bas', L: 'gauche', R: 'droite' };
    for (let i = 0; i < lv12.min; i++) { // suivre les indices jusqu'au bout doit gagner au minimum
      await P.keyboard.press('h'); await P.waitForTimeout(150);
      const msg = await P.textContent('#msg');
      const d = Object.keys(names).find((c) => msg.includes(names[c]));
      await k2(d);
    }
    await P.waitForTimeout(1500);
    assert.strictEqual(await P.textContent('#sheet-title'), 'Parfait', 'les indices mènent à la solution minimale');

    say('trop de coups : moins d’étoiles, et le texte le dit');
    await P.keyboard.press('r'); await P.waitForTimeout(500);
    const L12 = E.parse(lv12.rows);
    let slow = null; // une victoire plus longue que le minimum : un premier coup différent, puis le solveur
    const prefixes = [];
    for (const a of E.DIR_KEYS) { prefixes.push(a); for (const b of E.DIR_KEYS) prefixes.push(a + b); }
    for (const pre of prefixes) {
      let s1 = L12.init;
      for (const d of pre) s1 = s1 && E.move(L12, s1, d);
      if (!s1 || E.won(L12, s1)) continue;
      const res = E.solve(L12, s1);
      if (res && res.moves && pre.length + res.moves.length > lv12.min) { slow = pre + res.moves; break; }
    }
    assert.ok(slow, 'il existe une victoire plus longue que le minimum');
    await k2(slow);
    await P.waitForTimeout(1500);
    assert.strictEqual(await P.textContent('#sheet-title'), 'Niveau réussi');
    assert.match(await P.textContent('#sheet .lead'), new RegExp('Le parfait est en ' + lv12.min));
    assert.strictEqual((await stored(P)).best[12], lv12.min, 'le meilleur score n’est pas écrasé par un moins bon');
    await shot2('07-reussi-sans-parfait');
    await P.keyboard.press('Escape'); await P.waitForTimeout(400);

    say('gestes enchaînés très vite : aucun n’est perdu');
    await home2(); await go2(13);
    const lv13 = LEVELS[12], L13 = E.parse(lv13.rows);
    for (const d of lv13.sol.slice(0, 3)) await P.keyboard.press(KEY[d]);
    await P.waitForTimeout(1800);
    let s13 = L13.init; for (const d of lv13.sol.slice(0, 3)) s13 = E.move(L13, s13, d);
    assert.strictEqual(await P.evaluate(() => window.__sillage.game.state.lamps), s13.lamps);
    assert.strictEqual(await P.textContent('#moves'), '3');

    say('reprise exacte après fermeture');
    await P.reload(); await P.waitForTimeout(900);
    assert.match(await P.textContent('.cta'), /Reprendre/);
    assert.match(await P.textContent('.cta'), /Niveau 13 · 3 coups joués/);
    await shot2('08-reprendre');
    await P.click('.cta'); await P.waitForTimeout(900);
    assert.strictEqual(await P.textContent('#moves'), '3');
    assert.strictEqual(await P.evaluate(() => window.__sillage.game.state.lamps), s13.lamps);
    await P.click('[data-act=undo]'); await P.waitForTimeout(300);
    assert.strictEqual(await P.textContent('#moves'), '2', 'on peut encore annuler après une reprise');
    await ctx.close();

    say('impasse sur un niveau à verre : le jeu le dit');
    const dead = findDeadEnd();
    ({ ctx, page } = await open(390, 844, 'dark', { best: solved(60), first: false, seen: SEEN }));
    await page.evaluate((i) => document.querySelector(`.lv[data-level="${i}"]`).click(), dead.id - 1); await page.waitForTimeout(900);
    for (const d of dead.seq) { await page.keyboard.press(KEY[d]); await page.waitForTimeout(700); }
    await page.click('[data-act=hint]'); await page.waitForTimeout(300);
    assert.match(await page.textContent('#msg'), /Impasse/);
    await page.screenshot({ path: path.join(SHOTS, '09-impasse.png') });
    await ctx.close();

    /* ---------- 3. Défi du jour ---------- */
    say('défi du jour : joué, réussi, série de un jour');
    ({ ctx, page } = await open(390, 844, 'dark', { best: solved(10), first: false, seen: SEEN }));
    const today = DAILY[todayIndex()];
    await page.click('[data-act=daily]'); await page.waitForTimeout(900);
    assert.strictEqual(await page.textContent('#lvl-group'), 'Défi du jour');
    for (const d of today[2]) { await page.keyboard.press(KEY[d]); await page.waitForTimeout(700); }
    await page.waitForTimeout(1600);
    assert.strictEqual(await page.textContent('#sheet-title'), 'Parfait');
    assert.match(await page.textContent('#sheet .lead'), /Série de 1 jour/);
    assert.ok(await page.isVisible('[data-act=share]'));
    await page.screenshot({ path: path.join(SHOTS, '10-defi-reussi.png') });
    await page.click('[data-act=next]'); await page.waitForTimeout(900);
    assert.match(await page.textContent('.daily'), /Réussi en/);
    assert.strictEqual((await stored(page)).daily.streak, 1);
    await page.screenshot({ path: path.join(SHOTS, '11-accueil-defi.png') });

    /* ---------- 4. Réglages, règles, progression, remise à zéro ---------- */
    say('réglages : chaque choix est appliqué et gardé');
    await page.click('#home [data-act=settings]'); await page.waitForTimeout(500);
    await page.click('[data-act=sound]'); await page.click('[data-act=haptics]'); await page.click('[data-act=motion]');
    await page.click('[data-act=theme][data-v=light]'); await page.waitForTimeout(300);
    let st = await stored(page);
    assert.deepStrictEqual([st.sound, st.haptics, st.motion, st.theme], [false, false, 'reduced', 'light']);
    assert.strictEqual(await page.evaluate(() => document.documentElement.dataset.theme), 'light');
    assert.strictEqual(await page.evaluate(() => document.documentElement.dataset.motion), 'reduced');
    assert.strictEqual(await page.getAttribute('[data-act=sound]', 'aria-checked'), 'false');
    await page.screenshot({ path: path.join(SHOTS, '12-reglages-papier.png') });
    await page.reload(); await page.waitForTimeout(900);
    assert.strictEqual(await page.evaluate(() => document.documentElement.dataset.theme), 'light', 'le thème survit au rechargement');
    await page.click('#home [data-act=settings]'); await page.waitForTimeout(400);
    await page.click('[data-act=rules]'); await page.waitForTimeout(400);
    assert.strictEqual(await page.textContent('#sheet-title'), 'Comment jouer');
    assert.strictEqual(await page.locator('.rules li').count(), 7);
    await page.click('.btn[data-act=close-sheet]'); await page.waitForTimeout(400);

    say('progression : les chiffres correspondent à la sauvegarde');
    await page.click('#home [data-act=stats]'); await page.waitForTimeout(400);
    const tiles = await page.locator('.tile-stat b').allTextContents();
    assert.match(tiles[0], /^10 \/ 80/); assert.match(tiles[1], /^30 \/ 240/); assert.strictEqual(tiles[2], '10');
    assert.strictEqual(tiles[3], '1'); assert.strictEqual(tiles[4], '1');
    await page.screenshot({ path: path.join(SHOTS, '13-progression.png') });
    await page.click('.btn[data-act=close-sheet]'); await page.waitForTimeout(400);

    say('remise à zéro : demandée, confirmée, effective');
    await page.click('#home [data-act=settings]'); await page.waitForTimeout(400);
    await page.click('[data-act=reset-ask]'); await page.waitForTimeout(400);
    await page.click('.btn[data-act=close-sheet]'); await page.waitForTimeout(400);
    assert.strictEqual(Object.keys((await stored(page)).best).length, 10, 'Garder ne supprime rien');
    await page.click('#home [data-act=settings]'); await page.waitForTimeout(400);
    await page.click('[data-act=reset-ask]'); await page.waitForTimeout(400);
    await page.click('[data-act=reset-do]'); await page.waitForTimeout(700);
    st = await stored(page);
    assert.strictEqual(Object.keys(st.best).length, 0);
    assert.strictEqual(st.theme, 'light', 'les réglages sont conservés');
    assert.ok(!(await page.isVisible('#chapters')), 'retour au premier écran');
    await ctx.close();

    /* ---------- 5. La fin ---------- */
    say('dernier niveau manquant : écran de fin');
    ({ ctx, page } = await open(390, 844, 'dark', { best: solved(79, 99), first: false, seen: SEEN }));
    await page.evaluate(() => document.querySelector('.lv[data-level="79"]').click()); await page.waitForTimeout(900);
    for (const d of LEVELS[79].sol) { await page.keyboard.press(KEY[d]); await page.waitForTimeout(650); }
    await page.waitForTimeout(2200);
    assert.strictEqual(await page.textContent('#sheet-title'), 'Tout est allumé');
    await page.screenshot({ path: path.join(SHOTS, '14-fin.png') });
    await page.click('#sheet [data-act=home]'); await page.waitForTimeout(900);
    assert.match(await page.textContent('.cta'), /Viser le parfait/);
    await ctx.close();

    /* ---------- 6. Tous les niveaux se chargent et tiennent à l'écran, aux trois largeurs ---------- */
    for (const [w, h] of SIZES) {
      for (const theme of ['dark', 'light']) {
        say(`${w} px, thème ${theme === 'dark' ? 'nuit' : 'papier'} : accueil, plateaux, feuilles`);
        ({ ctx, page } = await open(w, h, theme, { best: solved(80, 99), first: false, seen: SEEN, daily: { done: {}, last: '', streak: 0, top: 0 } }));
        await fits(page, 'accueil ' + w);
        await page.screenshot({ path: path.join(SHOTS, `t${w}-${theme}-accueil.png`) });
        // Cibles tactiles : au moins 44 px.
        const small = await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent && !b.disabled)
          .map((b) => { const r = b.getBoundingClientRect(); return { t: b.className + ' ' + (b.getAttribute('aria-label') || ''), w: Math.round(r.width), h: Math.round(r.height) }; })
          .filter((r) => r.w < 44 || r.h < 44));
        assert.deepStrictEqual(small, [], 'boutons trop petits à ' + w + ' px');
        const ids = theme === 'dark' ? LEVELS.map((l) => l.id) : [1, 20, 45, 60, 80];
        for (const id of ids) {
          await page.evaluate((i) => document.querySelector(`.lv[data-level="${i}"]`).click(), id - 1);
          await page.waitForTimeout(theme === 'dark' && ![1, 35, 80].includes(id) ? 120 : 700);
          const m = await page.evaluate(() => {
            const b = document.getElementById('board').getBoundingClientRect(), bar = document.querySelector('.bar').getBoundingClientRect(), sc = document.querySelector('.score').getBoundingClientRect();
            return { l: b.left, r: b.right, t: b.top, bt: b.bottom, bar: bar.top, sc: sc.bottom, barB: bar.bottom, ih: innerHeight, iw: innerWidth, c: window.__sillage.game.c, sw: document.documentElement.scrollWidth };
          });
          assert.ok(m.l >= 0 && m.r <= m.iw + 0.5, `niveau ${id} : plateau hors écran à ${w} px`);
          assert.ok(m.t >= m.sc - 1 && m.bt <= m.bar + 1, `niveau ${id} : plateau sous les commandes à ${w} px`);
          assert.ok(m.barB <= m.ih + 0.5, `niveau ${id} : commandes hors écran à ${w} px`);
          assert.ok(m.c >= 36, `niveau ${id} : cases trop petites (${m.c} px) à ${w} px`);
          assert.ok(m.sw <= m.iw, `niveau ${id} : débordement horizontal à ${w} px`);
          if ([1, 35, 80].includes(id) || theme === 'light') await page.screenshot({ path: path.join(SHOTS, `t${w}-${theme}-niveau-${id}.png`) });
          await page.evaluate(() => document.querySelector('#game [data-act=home]').click());
          await page.waitForTimeout(theme === 'dark' ? 120 : 500);
        }
        // Feuilles : entièrement visibles.
        await page.waitForTimeout(600);
        for (const act of ['settings', 'stats']) {
          await page.click(`#home [data-act=${act}]`); await page.waitForTimeout(600);
          const r = await page.evaluate(() => { const c = document.querySelector('.sheet-card').getBoundingClientRect(); return { t: c.top, b: c.bottom, ih: innerHeight }; });
          assert.ok(r.t >= 0 && r.b <= r.ih + 0.5, `feuille ${act} hors écran à ${w} px`);
          await page.screenshot({ path: path.join(SHOTS, `t${w}-${theme}-${act}.png`) });
          await page.click('.btn[data-act=close-sheet]'); await page.waitForTimeout(400);
        }
        // Victoire et présentation d'un chapitre.
        await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('sillage.v2')); s.seen = {}; localStorage.setItem('sillage.v2', JSON.stringify(s)); });
        await page.reload(); await page.waitForTimeout(900);
        await page.evaluate(() => document.querySelector('.lv[data-level="40"]').click()); await page.waitForTimeout(1500);
        await page.screenshot({ path: path.join(SHOTS, `t${w}-${theme}-presentation.png`) });
        await page.click('.btn[data-act=close-sheet]'); await page.waitForTimeout(400);
        for (const d of LEVELS[40].sol) { await page.keyboard.press(KEY[d]); await page.waitForTimeout(650); }
        await page.waitForTimeout(1600);
        const r = await page.evaluate(() => { const c = document.querySelector('.sheet-card').getBoundingClientRect(); return { b: c.bottom, ih: innerHeight, title: document.getElementById('sheet-title').textContent }; });
        assert.ok(r.b <= r.ih + 0.5 && /Parfait/.test(r.title));
        await page.screenshot({ path: path.join(SHOTS, `t${w}-${theme}-victoire.png`) });
        await ctx.close();
      }
    }

    /* ---------- 7. Paysage et tablette ---------- */
    say('téléphone à l’horizontale et tablette');
    for (const [w, h, n] of [[844, 390, 'paysage'], [820, 1180, 'tablette']]) {
      ({ ctx, page } = await open(w, h, 'dark', { best: solved(80, 99), first: false, seen: SEEN }));
      await page.evaluate(() => document.querySelector('.lv[data-level="79"]').click()); await page.waitForTimeout(900);
      const c = await page.evaluate(() => window.__sillage.game.c);
      assert.ok(c >= 44, `${n} : cases de ${c} px`);
      await fits(page, n);
      await page.screenshot({ path: path.join(SHOTS, `${n}.png`) });
      await ctx.close();
    }

    /* ---------- 8. Hors ligne ---------- */
    say('hors ligne : tout fonctionne après un premier chargement');
    ({ ctx, page } = await open(390, 844, 'dark', { best: solved(10), first: false, seen: SEEN }));
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForTimeout(1200);
    await ctx.setOffline(true);
    await page.reload(); await page.waitForTimeout(1200);
    assert.ok(await page.isVisible('.cta'), 'accueil hors ligne');
    assert.ok(await page.isVisible('.daily'), 'défi du jour hors ligne');
    await page.evaluate(() => document.querySelector('.lv[data-level="5"]').click()); await page.waitForTimeout(900);
    for (const d of LEVELS[5].sol) { await page.keyboard.press(KEY[d]); await page.waitForTimeout(650); }
    await page.waitForTimeout(1500);
    assert.strictEqual(await page.textContent('#sheet-title'), 'Parfait');
    await ctx.close();

    assert.deepStrictEqual(errors, [], 'erreurs dans la console');
    console.log('\nTout est vert. Captures dans', SHOTS);
  } catch (e) {
    console.error('\nÉCHEC à l’étape « ' + step + ' »\n', e);
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.kill();
  }
})();
