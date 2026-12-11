/* Générateur de niveaux de Sillage (deuxième version).

   Chaque chapitre commence par un niveau d'introduction dessiné à la main, puis neuf niveaux
   tirés au hasard et triés sur le volet. Un candidat n'est gardé que si :
   - le solveur lui trouve une solution dont la longueur tombe dans la fourchette visée ;
   - cette solution se sert vraiment de l'idée du chapitre ;
   - aucun élément n'est décoratif (toute lampe, ancre, vitre ou portail sert dans une partie possible) ;
   - la pierre peut parcourir l'essentiel du plateau.
   Parmi les candidats, on préfère les grilles symétriques, celles dont la solution oblige à
   éteindre des lampes pour mieux les rallumer, et celles qu'on ne gagne pas en jouant au hasard.

   Usage : node tools/generate.js chapitre <1..8>
           node tools/generate.js jour <tranche 0..3>
           node tools/generate.js assemble */
'use strict';
const fs = require('fs');
const path = require('path');
const E = require('../engine.js');
const OUT = path.join(__dirname, 'out');

function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const ri = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));

/* ---------- Niveaux d'introduction, dessinés à la main ---------- */
const INTROS = {
  1: ['.....', '@ooo.', '.....'],                 // un geste suffit
  2: ['.....', '@..#.', '..o..', '..o..', '.....'], // le mur sert d'arrêt
  3: ['.....', '@oOo.', '.....', '.#...'],        // la braise s'éteint, il faut la rallumer
  4: ['..o..', '@.x..', '..o..', '..o..'],        // l'ancre arrête toujours
  5: ['@.A.#', '.....', 'A.oo.', '.....'],        // le portail ne ralentit pas
  6: ['.....', 'o@fo.', '.....'],                 // le verre impose un ordre
  7: ['...o.', '@...@', '...o.'],                 // deux pierres se bloquent
};

/* ---------- Plan des chapitres ---------- */
const S = (w, h, min, o) => Object.assign({ w, h, min, walls: [0, 0], lamps: [3, 5], lit: [0, 0], anchors: 0, glass: 0, portals: 0, stones: 1, need: {} }, o);
// Neuf marches par chapitre : tailles et longueurs de solution croissantes.
function ramp(sizes, mins, base, needOf) {
  return mins.map((m, i) => {
    const [w, h] = sizes[i], area = w * h, t = i / (mins.length - 1);
    const o = base(t, area, i);
    o.need = Object.assign({}, o.need, needOf ? needOf(t, i) : {});
    return S(w, h, [m, m + 1], o);
  });
}
const SZ_A = [[4, 4], [4, 4], [5, 4], [5, 4], [5, 5], [5, 5], [5, 5], [6, 5], [6, 5]];
const SZ_B = [[5, 4], [5, 5], [5, 5], [5, 5], [6, 5], [6, 5], [6, 6], [6, 6], [6, 6]];
const SZ_C = [[5, 5], [5, 5], [6, 5], [6, 5], [6, 6], [6, 6], [6, 6], [7, 6], [7, 6]];
const SZ_D = [[6, 5], [6, 6], [6, 6], [6, 6], [7, 6], [7, 6], [7, 7], [7, 7], [7, 7]];
const dens = (area, lo, hi) => [Math.round(area * lo), Math.round(area * hi)];

const CHAPTERS = [
  // 1. Allumer : aucune autre chose que des lampes.
  ramp(SZ_A, [2, 2, 3, 3, 4, 4, 5, 5, 6], (t, a) => ({ lamps: dens(a, 0.16, 0.3) })),
  // 2. Murs.
  ramp(SZ_B, [3, 4, 4, 5, 6, 6, 7, 8, 9], (t, a) => ({ walls: dens(a, 0.08, 0.18), lamps: dens(a, 0.16, 0.28) }),
    (t) => (t > 0.3 ? { twice: 1 } : {})),
  // 3. Braises : des lampes brillent déjà.
  ramp(SZ_B, [4, 4, 5, 6, 7, 7, 8, 9, 10], (t, a) => ({ walls: dens(a, 0.08, 0.18), lamps: dens(a, 0.2, 0.3), lit: [2, 3 + Math.round(t * 3)] }),
    () => ({ dips: 1 })),
  // 4. Ancres.
  ramp(SZ_C, [4, 5, 5, 6, 7, 8, 9, 10, 11], (t, a) => ({ walls: dens(a, 0.05, 0.14), lamps: dens(a, 0.18, 0.28), lit: [0, Math.round(t * 3)], anchors: 1 + Math.round(t * 2) }),
    (t) => ({ anchor: t > 0.4 ? 2 : 1 })),
  // 5. Portails.
  ramp(SZ_C, [4, 5, 5, 6, 7, 8, 9, 10, 11], (t, a) => ({ walls: dens(a, 0.06, 0.16), lamps: dens(a, 0.18, 0.28), lit: [0, Math.round(t * 3)], portals: t > 0.55 ? 2 : 1 }),
    (t) => ({ portal: t > 0.4 ? 2 : 1 })),
  // 6. Verre.
  ramp(SZ_C, [4, 5, 5, 6, 7, 8, 9, 10, 12], (t, a) => ({ walls: dens(a, 0.05, 0.14), lamps: dens(a, 0.18, 0.28), lit: [0, Math.round(t * 3)], glass: 2 + Math.round(t * 2) }),
    (t) => ({ glass: t > 0.4 ? 2 : 1 })),
  // 7. Duo.
  ramp(SZ_C, [4, 5, 6, 6, 7, 8, 9, 11, 13], (t, a) => ({ walls: dens(a, 0.06, 0.16), lamps: dens(a, 0.18, 0.28), lit: [0, Math.round(t * 3)], stones: 2 }),
    () => ({ both: 2 })),
  // 8. Tout ensemble : dix niveaux générés, les ingrédients se combinent deux à deux puis tous.
  [
    S(5, 5, [5, 6], { walls: [1, 3], lamps: [5, 7], anchors: 1, portals: 1, need: { anchor: 1, portal: 1 } }),
    S(6, 5, [6, 7], { walls: [2, 4], lamps: [6, 8], lit: [0, 2], glass: 2, anchors: 1, need: { glass: 1, anchor: 1 } }),
    S(6, 6, [7, 8], { walls: [2, 5], lamps: [7, 9], lit: [1, 3], glass: 2, portals: 1, need: { glass: 1, portal: 1 } }),
    S(6, 6, [8, 9], { walls: [2, 5], lamps: [7, 10], lit: [1, 3], anchors: 1, stones: 2, need: { anchor: 1, both: 2 } }),
    S(6, 6, [9, 10], { walls: [2, 5], lamps: [8, 10], lit: [1, 3], portals: 1, stones: 2, need: { portal: 1, both: 2 } }),
    S(7, 6, [10, 11], { walls: [3, 6], lamps: [8, 11], lit: [1, 4], anchors: 2, glass: 2, portals: 1, need: { anchor: 1, glass: 1, portal: 1 } }),
    S(7, 6, [11, 12], { walls: [3, 6], lamps: [9, 11], lit: [1, 4], glass: 3, stones: 2, need: { glass: 1, both: 2 } }),
    S(7, 7, [12, 14], { walls: [4, 8], lamps: [9, 12], lit: [2, 4], anchors: 2, glass: 2, portals: 1, need: { anchor: 1, glass: 1, portal: 1 } }),
    S(7, 7, [14, 16], { walls: [4, 8], lamps: [10, 12], lit: [2, 5], anchors: 2, glass: 2, portals: 2, need: { anchor: 1, glass: 1, portal: 2 } }),
    S(7, 7, [16, 20], { walls: [4, 8], lamps: [10, 13], lit: [2, 5], anchors: 2, glass: 3, portals: 1, stones: 2, need: { anchor: 1, glass: 1, portal: 1, both: 2 } }),
  ],
];

// Défi du jour : taille moyenne, ingrédients variés selon le jour.
function dailyConfig(day) {
  const r = rng(day * 7919 + 13);
  const kinds = [
    { anchors: 1, need: { anchor: 1 } },
    { portals: 1, need: { portal: 1 } },
    { glass: 2, need: { glass: 1 } },
    { stones: 2, need: { both: 1 } },
    { anchors: 1, portals: 1, need: { anchor: 1, portal: 1 } },
    { glass: 2, anchors: 1, need: { glass: 1, anchor: 1 } },
    { lit: [3, 5], need: { dips: 1 } },
  ];
  const k = kinds[ri(r, 0, kinds.length - 1)], big = r() < 0.5;
  return S(6, big ? 6 : 5, [7, 10], Object.assign({ walls: big ? [3, 6] : [2, 5], lamps: big ? [7, 10] : [6, 8], lit: [0, 3] }, k));
}

/* ---------- Tirage d'un candidat ---------- */
function candidate(c, r) {
  const { w, h } = c, g = new Array(w * h).fill('.');
  // Symétrie du décor : aucune, miroir gauche-droite, miroir haut-bas, demi-tour.
  const sym = [0, 1, 1, 2, 2, 3, 3][ri(r, 0, 6)];
  const twin = (i) => {
    const x = i % w, y = (i / w) | 0;
    if (sym === 1) return y * w + (w - 1 - x);
    if (sym === 2) return (h - 1 - y) * w + x;
    if (sym === 3) return (h - 1 - y) * w + (w - 1 - x);
    return -1;
  };
  const free = () => { for (let n = 0; n < 200; n++) { const i = ri(r, 0, w * h - 1); if (g[i] === '.') return i; } return -1; };
  const put = (ch) => { const i = free(); if (i >= 0) g[i] = ch; return i; };
  // Pose en miroir : renvoie le nombre de cases posées.
  const putSym = (ch, ch2) => {
    const i = free(); if (i < 0) return 0;
    g[i] = ch;
    const t = twin(i);
    if (t >= 0 && t !== i && g[t] === '.') { g[t] = ch2 || ch; return 2; }
    return 1;
  };
  for (let n = ri(r, c.walls[0], c.walls[1]); n > 0;) n -= putSym('#') || 1;
  for (let p = 0; p < c.portals; p++) {
    const ch = 'AB'[p], a = put(ch);
    let ok = false;
    for (let n = 0; n < 100 && !ok; n++) {
      const b = free();
      if (b >= 0 && b % w !== a % w && ((b / w) | 0) !== ((a / w) | 0)) { g[b] = ch; ok = true; }
    }
    if (!ok) return null;
  }
  for (let n = c.anchors; n > 0;) n -= putSym('x') || 1;
  for (let n = c.glass; n > 0;) n -= putSym('f') || 1;
  for (let n = 0; n < c.stones; n++) put('@');
  const nl = ri(r, c.lamps[0], c.lamps[1]);
  let lit = Math.min(ri(r, c.lit[0], c.lit[1]), nl - 2);
  for (let n = nl; n > 0;) {
    const on = lit > 0 && r() < 0.5;
    const k = putSym(on ? 'O' : 'o', 'o') || 1;
    if (on) lit--;
    n -= k;
  }
  const rows = [];
  for (let y = 0; y < h; y++) rows.push(g.slice(y * w, y * w + w).join(''));
  return { rows, sym };
}

/* ---------- Mesures ---------- */
function bits(n) { let c = 0; while (n) { c += n & 1; n >>>= 1; } return c; }

// Rejoue la solution et mesure ce qu'elle utilise.
function analyse(L, sol) {
  let s = L.init;
  const cross = {}, a = { anchor: 0, portal: 0, glass: 0, both: 0, twice: 0, dips: 0 };
  for (const d of sol) {
    const before = bits(s.lamps);
    s = E.move(L, s, d, true);
    if (bits(s.lamps) < before) a.dips++;
    let movers = 0;
    for (const p of s.paths) {
      if (p.steps.length) movers++;
      p.steps.forEach((ev, i) => {
        if (ev.lamp !== undefined) cross[ev.lamp] = (cross[ev.lamp] || 0) + 1;
        if (ev.via !== undefined) a.portal++;
        if (ev.brk !== undefined) a.glass++;
        if (L.type[ev.to] === E.ANCHOR && i === p.steps.length - 1) a.anchor++;
      });
    }
    if (movers === 2) a.both++;
  }
  for (const k in cross) if (cross[k] >= 2) a.twice++;
  a.extra = Object.values(cross).reduce((t, n) => t + (n - 1), 0);
  return a;
}

// Explore les positions atteignables : quelles cases et quels éléments servent vraiment.
function explore(L, cap) {
  const seen = new Set([E.key(L, L.init)]), q = [L.init];
  const cells = new Set(L.init.stones), used = new Set();
  for (let h = 0; h < q.length && q.length < cap; h++) {
    for (const d of E.DIR_KEYS) {
      const n = E.move(L, q[h], d, true);
      if (!n) continue;
      for (const p of n.paths) p.steps.forEach((ev, i) => {
        cells.add(ev.to);
        if (ev.lamp !== undefined) used.add(ev.lamp);
        if (ev.via !== undefined) { used.add(ev.via); used.add(ev.to); cells.add(ev.via); }
        if (ev.brk !== undefined) used.add(ev.brk);
        if (L.type[ev.to] === E.ANCHOR && i === p.steps.length - 1) used.add(ev.to);
      });
      const k = E.key(L, n);
      if (!seen.has(k)) { seen.add(k); q.push({ stones: n.stones, lamps: n.lamps, broken: n.broken }); }
    }
  }
  let floor = 0, special = 0, usedSpecial = 0;
  for (let i = 0; i < L.type.length; i++) {
    if (L.type[i] !== E.WALL) floor++;
    if (L.type[i] >= E.LAMP) { special++; if (used.has(i)) usedSpecial++; }
  }
  return { states: q.length, coverage: cells.size / floor, allUsed: usedSpecial === special };
}

// Part des parties jouées au hasard qui gagnent : un bon niveau ne se résout pas par chance.
function luck(L, m, r) {
  let win = 0;
  for (let t = 0; t < 240; t++) {
    let s = L.init;
    for (let i = 0; i < m * 4; i++) {
      const n = E.move(L, s, E.DIR_KEYS[(r() * 4) | 0]);
      if (n) s = n;
      if (E.won(L, s)) { win++; break; }
    }
  }
  return win / 240;
}

// Nombre de premiers coups qui restent sur une solution optimale.
function goodStarts(L, m) {
  let n = 0;
  for (const d of E.DIR_KEYS) {
    const s = E.move(L, L.init, d);
    if (!s) continue;
    if (E.won(L, s)) { if (m === 1) n++; continue; }
    const res = E.solve(L, s, 60000);
    if (res && res.moves && res.moves.length === m - 1) n++;
  }
  return n;
}

// Part des éléments placés au même endroit dans deux plateaux de même taille.
function alike(ra, rb) {
  const a = ra.join(''), b = rb.join('');
  if (a.length !== b.length || ra.length !== rb.length) return 0;
  let same = 0;
  for (let k = 0; k < a.length; k++) if (a[k] === b[k] && a[k] !== '.') same++;
  return same / Math.max(a.replace(/\./g, '').length, b.replace(/\./g, '').length);
}
function build(c, seed, budget, avoid) {
  const r = rng(seed), t0 = Date.now();
  let best = null, tries = 0;
  while (Date.now() - t0 < budget) {
    tries++;
    const cand = candidate(c, r);
    if (!cand) continue;
    let L;
    try { L = E.parse(cand.rows); } catch (e) { continue; }
    if (E.won(L, L.init)) continue;
    const res = E.solve(L, L.init, 60000);
    if (!res || !res.moves) continue;
    const m = res.moves.length;
    if (m > c.min[1] || m < c.min[0] - 2) continue;
    // Deux niveaux d'un même chapitre ne se résolvent jamais par la même suite de gestes.
    if (avoid && avoid.has(res.moves)) continue;
    if (avoid && avoid.rows && avoid.rows.some((p) => alike(p, cand.rows) >= 0.5)) continue;
    const a = analyse(L, res.moves);
    let ok = true;
    for (const k in c.need) if (a[k] < c.need[k]) ok = false;
    if (!ok) continue;
    let score = Math.min(m, c.min[1]) * 100 + Math.min(a.dips, 3) * 28 + Math.min(a.extra, 6) * 4 + (cand.sym ? 26 : 0);
    if (best && score < best.score - 90) continue;
    const ex = explore(L, 20000);
    if (!ex.allUsed || ex.coverage < 0.62) continue;
    score += ex.coverage * 30 - luck(L, m, r) * 260 + (goodStarts(L, m) === 1 ? 14 : 0);
    if (!best || score > best.score) best = { rows: cand.rows, min: m, sol: res.moves, score, states: ex.states, sym: cand.sym };
  }
  if (!best) throw new Error('Aucun candidat pour la graine ' + seed);
  best.tries = tries;
  return best;
}

/* ---------- Commandes ---------- */
function runChapter(ci) {
  const out = [];
  if (INTROS[ci + 1]) {
    const L = E.parse(INTROS[ci + 1]), res = E.solve(L);
    out.push({ rows: INTROS[ci + 1], min: res.moves.length, sol: res.moves, intro: true });
  }
  const avoid = new Set(out.map((o) => o.sol));
  avoid.rows = out.map((o) => o.rows);
  CHAPTERS[ci].forEach((c, si) => {
    const b = build(c, Math.imul(ci * 40 + si + 1, 2654435761) ^ 0x2f6b1d, ci >= 3 ? 14000 : 8000, avoid);
    avoid.add(b.sol); avoid.rows.push(b.rows);
    console.log(`chapitre ${ci + 1} marche ${si + 1} : ${b.min} coups (visé ${c.min}) sym ${b.sym} états ${b.states} essais ${b.tries}`);
    out.push({ rows: b.rows, min: b.min, sol: b.sol });
  });
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, `c${ci + 1}.json`), JSON.stringify(out));
}

function runDaily(slice) {
  const out = [];
  for (let day = slice; day < 366; day += 4) {
    const b = build(dailyConfig(day), day * 104729 + 31, 2600);
    out.push({ day, rows: b.rows, min: b.min, sol: b.sol });
  }
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, `d${slice}.json`), JSON.stringify(out));
  console.log('défis du jour, tranche', slice, ':', out.length);
}

function assemble() {
  const all = [];
  for (let c = 1; c <= 8; c++) {
    const arr = JSON.parse(fs.readFileSync(path.join(OUT, `c${c}.json`)));
    const intro = arr.filter((l) => l.intro), rest = arr.filter((l) => !l.intro);
    rest.sort((a, b) => a.min - b.min);
    intro.concat(rest).forEach((l) => all.push({ id: all.length + 1, g: c, rows: l.rows, min: l.min, sol: l.sol }));
  }
  const body = all.map((l) => '    ' + JSON.stringify(l)).join(',\n');
  const src = `/* Niveaux de Sillage. Fichier produit par tools/generate.js :
   chaque niveau a été résolu par le solveur, min est le nombre minimal de coups.
   Le premier niveau des chapitres 1 à 7 est dessiné à la main. */
(function (root) {
  'use strict';
  var GROUPS = [
    { name: 'Allumer', rule: 'Glisse. La pierre file tout droit et allume les lanternes qu\\u2019elle traverse.' },
    { name: 'Murs', rule: 'Un mur arrête la pierre. Repasser sur une lanterne l\\u2019éteint.' },
    { name: 'Braises', rule: 'Certaines lanternes brillent déjà. Évite-les, ou traverse-les deux fois.' },
    { name: 'Ancres', rule: 'Une ancre retient la pierre\\u00a0: elle s\\u2019y arrête toujours.' },
    { name: 'Portails', rule: 'Un portail avale la pierre et la relâche par son jumeau, sans la ralentir.' },
    { name: 'Verre', rule: 'Le verre ne supporte qu\\u2019un passage. Ensuite, c\\u2019est un trou.' },
    { name: 'Duo', rule: 'Deux pierres, un seul geste. Elles glissent ensemble et se bloquent l\\u2019une l\\u2019autre.' },
    { name: 'Tout ensemble', rule: 'Tout se mélange. Prends ton temps.' }
  ];
  var LEVELS = [
${body}
  ];
  var api = { GROUPS: GROUPS, LEVELS: LEVELS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SillageLevels = api;
})(typeof self !== 'undefined' ? self : this);
`;
  fs.writeFileSync(path.join(__dirname, '..', 'levels.js'), src);
  console.log('levels.js écrit :', all.length, 'niveaux');

  if (fs.existsSync(path.join(OUT, 'd0.json'))) {
    const days = [];
    for (let s = 0; s < 4; s++) days.push(...JSON.parse(fs.readFileSync(path.join(OUT, `d${s}.json`))));
    days.sort((a, b) => a.day - b.day);
    const lines = days.map((d) => `    ["${d.rows.join('/')}",${d.min},"${d.sol}"]`).join(',\n');
    fs.writeFileSync(path.join(__dirname, '..', 'daily.js'), `/* Défis du jour de Sillage : un niveau par jour de l'année (366), produit par tools/generate.js.
   Chaque entrée : [lignes séparées par /, nombre minimal de coups, solution du solveur]. */
(function (root) {
  'use strict';
  var DAILY = [
${lines}
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = { DAILY: DAILY };
  else root.SillageDaily = DAILY;
})(typeof self !== 'undefined' ? self : this);
`);
    console.log('daily.js écrit :', days.length, 'défis');
  }
}

const [cmd, arg] = process.argv.slice(2);
if (cmd === 'assemble') assemble();
else if (cmd === 'chapitre') runChapter(parseInt(arg, 10) - 1);
else if (cmd === 'jour') runDaily(parseInt(arg, 10));
else { console.error('Usage : chapitre <1..8> | jour <0..3> | assemble'); process.exit(1); }
