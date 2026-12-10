/* Règles du moteur et garanties du solveur, vérifiées indépendamment de la génération. */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const E = require('../engine.js');
const { LEVELS } = require('../levels.js');

test('étoiles : 3 au minimum, 2 juste au-dessus, 1 sinon', () => {
  assert.strictEqual(E.stars(5, 5), 3);
  assert.strictEqual(E.stars(4, 5), 3);
  assert.strictEqual(E.stars(6, 5), 2);
  assert.strictEqual(E.stars(7, 5), 2);
  assert.strictEqual(E.stars(8, 5), 1);
  assert.strictEqual(E.stars(2, 1), 2);
  assert.strictEqual(E.stars(4, 1), 1);
  assert.strictEqual(E.stars(22, 16), 2); // marge de 40 % sur les longs niveaux
  assert.strictEqual(E.stars(24, 16), 1);
});

test('un geste sans effet renvoie null et ne modifie jamais l’état de départ', () => {
  const L = E.parse(['@o.', '...']);
  assert.strictEqual(E.move(L, L.init, 'L'), null);
  assert.strictEqual(E.move(L, L.init, 'U'), null);
  const before = JSON.stringify(L.init);
  const s = E.move(L, L.init, 'R');
  assert.strictEqual(JSON.stringify(L.init), before);
  assert.deepStrictEqual(s.stones, [2]);
  assert.strictEqual(s.lamps, 1);
});

test('une lampe bascule à chaque passage, y compris celle où la pierre s’arrête', () => {
  const L = E.parse(['@oO']);
  let s = E.move(L, L.init, 'R');
  assert.strictEqual(s.lamps, 0b01, 'la première s’allume, la seconde s’éteint');
  s = E.move(L, s, 'L');
  assert.strictEqual(s.lamps, 0b00, 'au retour, seule la première est retraversée');
  assert.ok(!E.won(L, s));
});

test('ancre : la pierre s’arrête dessus puis peut repartir', () => {
  const L = E.parse(['@.x.o']);
  let s = E.move(L, L.init, 'R');
  assert.deepStrictEqual(s.stones, [2]);
  s = E.move(L, s, 'R');
  assert.deepStrictEqual(s.stones, [4]);
  assert.ok(E.won(L, s));
});

test('portail : sortie par le jumeau dans la même direction, lampes allumées des deux côtés', () => {
  const L = E.parse(['@oA.', '....', 'A.o.']);
  const s = E.move(L, L.init, 'R', true);
  assert.deepStrictEqual(s.stones, [11]);
  assert.strictEqual(s.lamps, 0b11);
  assert.strictEqual(s.paths[0].steps.filter((e) => e.via !== undefined).length, 1);
});

test('portail : si le jumeau est occupé, il se comporte comme du sol', () => {
  const L = E.parse(['@A.#', '....', '.A#.']);
  // Une pierre est posée sur le jumeau, coincée contre un mur.
  const s = E.move(L, { stones: [0, 9], lamps: 0, broken: 0 }, 'R');
  assert.deepStrictEqual(s.stones, [2, 9]);
});

test('verre : se brise quand la pierre le quitte, même après un arrêt dessus', () => {
  let L = E.parse(['@f.']);
  let s = E.move(L, L.init, 'R');
  assert.strictEqual(s.broken, 1);
  assert.strictEqual(E.move(L, s, 'L'), null, 'le trou bloque le retour');
  L = E.parse(['@f#']);
  s = E.move(L, L.init, 'R');
  assert.deepStrictEqual(s.stones, [1]);
  assert.strictEqual(s.broken, 0, 'intact tant que la pierre est dessus');
  s = E.move(L, s, 'L');
  assert.strictEqual(s.broken, 1);
});

test('deux pierres : elles glissent ensemble et se bloquent, quel que soit leur ordre', () => {
  const L = E.parse(['@.@.', '....']);
  assert.deepStrictEqual(E.move(L, L.init, 'R').stones, [2, 3]);
  assert.deepStrictEqual(E.move(L, L.init, 'L').stones, [0, 1]);
  assert.deepStrictEqual(E.move(L, L.init, 'D').stones, [4, 6]);
  const swapped = { stones: [2, 0], lamps: 0, broken: 0 };
  assert.deepStrictEqual(E.move(L, swapped, 'R').stones, [3, 2]);
  assert.strictEqual(E.key(L, swapped), E.key(L, L.init), 'les pierres sont interchangeables pour le solveur');
});

test('le solveur signale une position sans issue', () => {
  assert.strictEqual(E.solve(E.parse(['@.#o'])), null);
  const L = E.parse(['.@f.', 'o###']);
  assert.strictEqual(E.solve(L).moves, 'LD');
  const stuck = E.move(L, L.init, 'R'); // le verre se brise derrière la pierre : plus de retour
  assert.deepStrictEqual(stuck.stones, [3]);
  assert.strictEqual(E.solve(L, stuck), null);
});

// Preuve indépendante du minimum : aucune suite plus courte ne gagne (essai exhaustif).
for (const lv of LEVELS.filter((l) => l.min <= 9)) {
  test(`niveau ${lv.id} : aucune solution en moins de ${lv.min} coups (force brute)`, () => {
    const L = E.parse(lv.rows);
    const dfs = (s, depth) => {
      if (E.won(L, s)) return true;
      if (depth === 0) return false;
      for (const d of E.DIR_KEYS) { const n = E.move(L, s, d); if (n && dfs(n, depth - 1)) return true; }
      return false;
    };
    assert.strictEqual(dfs(L.init, lv.min - 1), false);
    assert.strictEqual(dfs(L.init, lv.min), true);
  });
}

test('indice : depuis n’importe quelle position jouable, suivre les indices mène à la victoire', () => {
  let seed = 42;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (const lv of LEVELS) {
    const L = E.parse(lv.rows);
    let s = L.init;
    for (let i = 0; i < 6; i++) { const n = E.move(L, s, E.DIR_KEYS[(rnd() * 4) | 0]); if (n && !E.won(L, n)) s = n; }
    let res = E.solve(L, s);
    if (!res) continue; // impasse (verre brisé) : l'indice l'annonce, voir l'essai de bout en bout
    let left = res.moves.length, guard = 0;
    while (!E.won(L, s) && guard++ < 100) {
      res = E.solve(L, s);
      assert.strictEqual(res.moves.length, left, `niveau ${lv.id} : chaque indice rapproche d'un coup`);
      s = E.move(L, s, res.moves[0]); left--;
    }
    assert.ok(E.won(L, s), `niveau ${lv.id}`);
  }
});

test('indice assez rapide pour un téléphone : moins de 1,5 s sur le pire niveau', () => {
  const t0 = Date.now();
  for (const lv of LEVELS) assert.ok(E.solve(E.parse(lv.rows)).moves);
  assert.ok(Date.now() - t0 < 1500);
});
