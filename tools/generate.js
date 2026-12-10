/* Générateur de niveaux : tire des grilles au hasard, les passe au solveur,
   garde pour chaque case de la progression la plus intéressante.
   Usage : node tools/generate.js <groupe 1..8>   puis   node tools/generate.js assemble */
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

// Chaque case : taille, ingrédients, fourchette du nombre minimal de coups.
const S = (w, h, min, o) => Object.assign({ w, h, min, walls: [0, 0], lamps: [3, 5], lit: [0, 0], anchors: 0, glass: 0, portals: 0, stones: 1, need: {} }, o);
const GROUPS = [
  [ // 1. Allumer
    null,
    S(4, 4, [2, 2], { lamps: [3, 4] }),
    S(4, 4, [3, 3], { lamps: [4, 5] }),
    S(5, 4, [4, 4], { lamps: [5, 6] }),
    S(5, 5, [5, 5], { lamps: [6, 8] }),
  ],
  [ // 2. Murs, et lampes qui se rallument
    S(5, 5, [4, 4], { walls: [3, 5], lamps: [4, 6] }),
    S(5, 5, [5, 5], { walls: [3, 5], lamps: [5, 7], need: { twice: 1 } }),
    S(5, 5, [5, 6], { walls: [3, 5], lamps: [6, 8], need: { twice: 1 } }),
    S(6, 5, [6, 7], { walls: [4, 6], lamps: [6, 8], need: { twice: 1 } }),
    S(6, 6, [7, 8], { walls: [4, 7], lamps: [7, 9], need: { twice: 1 } }),
  ],
  [ // 3. Lampes déjà allumées
    S(5, 5, [4, 5], { walls: [3, 5], lamps: [5, 7], lit: [2, 3] }),
    S(5, 5, [5, 6], { walls: [3, 5], lamps: [6, 8], lit: [2, 4] }),
    S(6, 5, [6, 7], { walls: [4, 6], lamps: [7, 9], lit: [3, 5] }),
    S(6, 6, [7, 8], { walls: [4, 7], lamps: [8, 10], lit: [3, 5] }),
    S(6, 6, [8, 9], { walls: [4, 7], lamps: [8, 11], lit: [4, 6] }),
  ],
  [ // 4. Ancres
    S(5, 5, [4, 5], { walls: [2, 4], lamps: [5, 7], anchors: 1, need: { anchor: 1 } }),
    S(6, 5, [5, 6], { walls: [3, 5], lamps: [6, 8], anchors: 2, need: { anchor: 1 } }),
    S(6, 6, [6, 7], { walls: [3, 6], lamps: [7, 9], lit: [0, 2], anchors: 2, need: { anchor: 2 } }),
    S(6, 6, [7, 8], { walls: [3, 6], lamps: [8, 10], lit: [1, 3], anchors: 3, need: { anchor: 2 } }),
    S(6, 6, [8, 10], { walls: [3, 6], lamps: [8, 11], lit: [1, 4], anchors: 3, need: { anchor: 2 } }),
  ],
  [ // 5. Portails
    S(5, 5, [4, 5], { walls: [2, 4], lamps: [5, 7], portals: 1, need: { portal: 1 } }),
    S(6, 5, [5, 6], { walls: [3, 5], lamps: [6, 8], portals: 1, need: { portal: 1 } }),
    S(6, 6, [6, 7], { walls: [4, 6], lamps: [7, 9], lit: [0, 2], portals: 1, need: { portal: 2 } }),
    S(6, 6, [7, 9], { walls: [4, 6], lamps: [8, 10], lit: [1, 3], portals: 2, need: { portal: 2 } }),
    S(6, 6, [9, 11], { walls: [4, 7], lamps: [8, 11], lit: [1, 4], portals: 2, need: { portal: 3 } }),
  ],
  [ // 6. Verre fragile
    S(5, 5, [4, 5], { walls: [2, 4], lamps: [5, 7], glass: 2, need: { glass: 1 } }),
    S(6, 5, [5, 6], { walls: [3, 5], lamps: [6, 8], glass: 3, need: { glass: 1 } }),
    S(6, 6, [6, 8], { walls: [3, 6], lamps: [7, 9], lit: [0, 2], glass: 3, need: { glass: 2 } }),
    S(6, 6, [8, 9], { walls: [3, 6], lamps: [8, 10], lit: [1, 3], glass: 4, need: { glass: 2 } }),
    S(6, 6, [9, 11], { walls: [3, 6], lamps: [8, 11], lit: [1, 4], glass: 4, need: { glass: 3 } }),
  ],
  [ // 7. Deux pierres
    S(5, 5, [4, 5], { walls: [2, 4], lamps: [5, 7], stones: 2, need: { both: 1 } }),
    S(6, 5, [5, 7], { walls: [3, 5], lamps: [6, 8], stones: 2, need: { both: 1 } }),
    S(6, 6, [7, 8], { walls: [3, 6], lamps: [7, 9], lit: [0, 2], stones: 2, need: { both: 1 } }),
    S(6, 6, [8, 10], { walls: [4, 6], lamps: [8, 10], lit: [1, 3], stones: 2, need: { both: 1 } }),
    S(6, 6, [10, 12], { walls: [4, 7], lamps: [8, 11], lit: [1, 4], stones: 2, need: { both: 1 } }),
  ],
  [ // 8. Tout ensemble
    S(6, 6, [8, 9], { walls: [3, 6], lamps: [8, 10], lit: [1, 3], anchors: 1, portals: 1, need: { anchor: 1, portal: 1 } }),
    S(6, 6, [9, 10], { walls: [3, 6], lamps: [8, 10], lit: [1, 3], glass: 2, portals: 1, need: { glass: 1, portal: 1 } }),
    S(7, 6, [10, 12], { walls: [4, 7], lamps: [9, 11], lit: [1, 4], anchors: 2, glass: 2, stones: 2, need: { anchor: 1, glass: 1, both: 1 } }),
    S(7, 7, [11, 13], { walls: [5, 8], lamps: [9, 12], lit: [2, 4], anchors: 2, glass: 2, portals: 1, need: { anchor: 1, glass: 1, portal: 1 } }),
    S(7, 7, [13, 16], { walls: [5, 8], lamps: [10, 12], lit: [2, 5], anchors: 2, glass: 3, portals: 1, stones: 2, need: { anchor: 1, glass: 1, portal: 1, both: 1 } }),
  ],
];

function candidate(c, r) {
  const { w, h } = c, g = new Array(w * h).fill('.');
  const free = () => { for (let n = 0; n < 200; n++) { const i = ri(r, 0, w * h - 1); if (g[i] === '.') return i; } return -1; };
  const put = (ch) => { const i = free(); if (i >= 0) g[i] = ch; return i; };
  for (let n = ri(r, c.walls[0], c.walls[1]); n > 0; n--) put('#');
  for (let p = 0; p < c.portals; p++) {
    const ch = 'AB'[p], a = put(ch);
    for (let n = 0; n < 100; n++) {
      const b = free();
      if (b >= 0 && b % w !== a % w && ((b / w) | 0) !== ((a / w) | 0)) { g[b] = ch; break; }
      if (n === 99) return null;
    }
  }
  for (let n = 0; n < c.anchors; n++) put('x');
  for (let n = 0; n < c.glass; n++) put('f');
  for (let n = 0; n < c.stones; n++) put('@');
  const nl = ri(r, c.lamps[0], c.lamps[1]), lit = Math.min(ri(r, c.lit[0], c.lit[1]), nl - 2);
  for (let n = 0; n < nl; n++) put(n < lit ? 'O' : 'o');
  const rows = [];
  for (let y = 0; y < h; y++) rows.push(g.slice(y * w, y * w + w).join(''));
  return rows;
}

// Rejoue la solution et mesure ce qu'elle utilise.
function analyse(L, sol) {
  let s = L.init;
  const cross = {}, a = { anchor: 0, portal: 0, glass: 0, both: 0, twice: 0 };
  for (const d of sol) {
    s = E.move(L, s, d, true);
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

// Part des parties jouées au hasard qui gagnent : un bon niveau ne se résout pas par chance.
function luck(L, m) {
  let win = 0;
  for (let t = 0; t < 300; t++) {
    let s = L.init;
    for (let i = 0; i < m * 4; i++) {
      const n = E.move(L, s, E.DIR_KEYS[(Math.random() * 4) | 0]);
      if (n) s = n;
      if (E.won(L, s)) { win++; break; }
    }
  }
  return win / 300;
}

function build(gi, si, c) {
  const r = rng(Math.imul(gi * 40 + si + 1, 2654435761) ^ 0x5bd1e995);
  const budget = (gi >= 4 ? 9000 : 4000), t0 = Date.now();
  let best = null, tries = 0;
  while (Date.now() - t0 < budget) {
    tries++;
    const rows = candidate(c, r);
    if (!rows) continue;
    const L = E.parse(rows);
    if (E.won(L, L.init)) continue;
    const res = E.solve(L, L.init, 60000);
    if (!res || !res.moves) continue;
    const m = res.moves.length;
    if (m > c.min[1]) continue;
    const a = analyse(L, res.moves);
    let ok = true;
    for (const k in c.need) if (a[k] < c.need[k]) ok = false;
    if (!ok) continue;
    // Le premier coup ne doit pas être évident : on préfère plusieurs départs possibles.
    const starts = E.DIR_KEYS.filter((d) => E.move(L, L.init, d)).length;
    const score = Math.min(m, c.min[1]) * 100 + a.extra * 6 + a.twice * 4 + starts * 3 + Math.min(20, res.states / 500);
    let score2 = score;
    if (!best || score > best.score - 60) score2 -= luck(L, m) * 200; else continue;
    if (!best || score2 > best.score) best = { rows, min: m, sol: res.moves, score: score2, states: res.states };
  }
  if (!best) throw new Error('Aucun candidat pour ' + gi + '.' + si);
  console.log(`g${gi + 1} n${si + 1} : min ${best.min} (visé ${c.min}) états ${best.states} essais ${tries}`);
  return { rows: best.rows, min: best.min, sol: best.sol };
}

function runGroup(gi) {
  const out = GROUPS[gi].map((c, si) => {
    if (!c) return { rows: ['.....', '@ooo.', '.....'], min: 1, sol: 'R' };
    return build(gi, si, c);
  });
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, `g${gi + 1}.json`), JSON.stringify(out));
}

function assemble() {
  const all = [];
  for (let g = 1; g <= 8; g++) {
    const arr = JSON.parse(fs.readFileSync(path.join(OUT, `g${g}.json`)));
    arr.sort((a, b) => a.min - b.min);
    arr.forEach((l) => all.push({ id: all.length + 1, g, rows: l.rows, min: l.min, sol: l.sol }));
  }
  const body = all.map((l) => '    ' + JSON.stringify(l)).join(',\n');
  const src = `/* Niveaux de Sillage. Fichier produit par tools/generate.js :
   chaque niveau a été résolu par le solveur, min est le nombre minimal de coups. */
(function (root) {
  'use strict';
  var GROUPS = [
    { name: 'Allumer', rule: 'Glisse. La pierre file tout droit et allume les lampes qu\\u2019elle traverse.' },
    { name: 'Murs', rule: 'Les murs arrêtent la pierre. Repasser sur une lampe l\\u2019éteint.' },
    { name: 'Braises', rule: 'Certaines lampes brillent déjà. Évite-les, ou traverse-les deux fois.' },
    { name: 'Ancres', rule: 'Une ancre retient la pierre : elle s\\u2019y arrête toujours.' },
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
}

const arg = process.argv[2];
if (arg === 'assemble') assemble();
else runGroup(parseInt(arg, 10) - 1);
