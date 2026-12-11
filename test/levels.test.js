/* Chaque niveau doit être prouvé résoluble par le solveur,
   et le minimum enregistré doit être exactement celui que le solveur trouve. */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const E = require('../engine.js');
const { LEVELS, GROUPS } = require('../levels.js');

test('80 niveaux répartis en 8 chapitres de 10', () => {
  assert.strictEqual(LEVELS.length, 80);
  assert.strictEqual(GROUPS.length, 8);
  for (let g = 1; g <= 8; g++) assert.strictEqual(LEVELS.filter((l) => l.g === g).length, 10);
  LEVELS.forEach((l, i) => assert.strictEqual(l.id, i + 1));
});

for (const lv of LEVELS) {
  test(`niveau ${lv.id} : résoluble, minimum ${lv.min}`, () => {
    const L = E.parse(lv.rows);
    assert.ok(!E.won(L, L.init), 'le niveau ne doit pas être déjà gagné');
    const res = E.solve(L);
    assert.ok(res && res.moves, `le niveau ${lv.id} n'a pas de solution`);
    assert.strictEqual(res.moves.length, lv.min, 'le minimum enregistré ne correspond pas');
    // La solution enregistrée, rejouée coup par coup, doit gagner.
    assert.strictEqual(lv.sol.length, lv.min);
    let s = L.init;
    for (const d of lv.sol) { s = E.move(L, s, d); assert.ok(s, 'coup sans effet dans la solution'); }
    assert.ok(E.won(L, s), 'la solution enregistrée ne gagne pas');
  });
}

test('chaque groupe introduit son idée', () => {
  const has = (lv, re) => re.test(lv.rows.join(''));
  const by = (g) => LEVELS.filter((l) => l.g === g);
  assert.ok(by(1).every((l) => !has(l, /[^.@o]/)), 'groupe 1 : rien que des lampes, pas même un mur');
  assert.ok(by(2).every((l) => !has(l, /[OxfAB]/)), 'groupe 2 : seulement des murs en plus');
  assert.ok(by(2).every((l) => has(l, /#/)));
  assert.ok(by(3).every((l) => has(l, /O/)));
  assert.ok(by(4).every((l) => has(l, /x/)));
  assert.ok(by(5).every((l) => has(l, /A/)));
  assert.ok(by(6).every((l) => has(l, /f/)));
  assert.ok(by(7).every((l) => (l.rows.join('').match(/@/g) || []).length === 2));
});

test('la difficulté monte : le minimum ne baisse jamais dans un groupe', () => {
  for (let i = 1; i < LEVELS.length; i++) {
    if (LEVELS[i].g === LEVELS[i - 1].g) assert.ok(LEVELS[i].min >= LEVELS[i - 1].min);
  }
  assert.ok(LEVELS[79].min >= 14 && LEVELS[0].min === 1);
});

test('un niveau sans solution est bien détecté', () => {
  const L = E.parse(['@.#o']);
  assert.strictEqual(E.solve(L), null);
});

test('règles : portail, ancre, verre, deux pierres', () => {
  let L = E.parse(['@A..', '...#', '.A.o']);
  let s = E.move(L, L.init, 'R');
  assert.deepStrictEqual(s.stones, [11]); assert.strictEqual(s.lamps, 1);
  L = E.parse(['@.x.o']);
  assert.deepStrictEqual(E.move(L, L.init, 'R').stones, [2]);
  L = E.parse(['@f.']);
  s = E.move(L, L.init, 'R'); assert.strictEqual(s.broken, 1);
  assert.strictEqual(E.move(L, s, 'L'), null, 'le verre brisé bloque le retour');
  L = E.parse(['@.@.']);
  assert.deepStrictEqual(E.move(L, L.init, 'R').stones, [2, 3]);
});

test('aucun niveau n’est la copie d’un autre', () => {
  for (let i = 0; i < LEVELS.length; i++) for (let j = i + 1; j < LEVELS.length; j++) {
    const a = LEVELS[i].rows.join(''), b = LEVELS[j].rows.join('');
    if (a.length !== b.length || LEVELS[i].rows.length !== LEVELS[j].rows.length) continue;
    let same = 0;
    for (let k = 0; k < a.length; k++) if (a[k] === b[k] && a[k] !== '.') same++;
    const marks = Math.max(a.replace(/\./g, '').length, b.replace(/\./g, '').length);
    // Dans un même chapitre, deux plateaux ne partagent jamais la moitié de leurs éléments ; ailleurs, jamais tout.
    const limit = LEVELS[i].g === LEVELS[j].g ? 0.5 : 0.9;
    assert.ok(same / marks < limit, `niveaux ${LEVELS[i].id} et ${LEVELS[j].id} trop semblables`);
  }
});

test('dans un chapitre, aucune solution ne se répète', () => {
  for (let g = 1; g <= 8; g++) {
    const sols = LEVELS.filter((l) => l.g === g).map((l) => l.sol);
    assert.strictEqual(new Set(sols).size, sols.length, 'chapitre ' + g);
  }
});

test('une paire de portails ne sert qu’une fois par geste : pas de boucle sans fin', () => {
  // Deux paires face à face se renverraient la pierre indéfiniment.
  const L = E.parse(['@A.B', '.B.A']);
  const s = E.move(L, L.init, 'R');
  assert.ok(s, 'le geste doit se terminer');
});

test('366 défis du jour, tous prouvés par le solveur', () => {
  const { DAILY } = require('../daily.js');
  assert.strictEqual(DAILY.length, 366);
  const seen = new Set();
  DAILY.forEach((d, i) => {
    const rows = d[0].split('/'), L = E.parse(rows);
    assert.ok(!E.won(L, L.init));
    const res = E.solve(L);
    assert.ok(res && res.moves, 'jour ' + i + ' sans solution');
    assert.strictEqual(res.moves.length, d[1], 'jour ' + i + ' : minimum faux');
    let st = L.init;
    for (const c of d[2]) { st = E.move(L, st, c); assert.ok(st); }
    assert.ok(E.won(L, st), 'jour ' + i + ' : la solution ne gagne pas');
    assert.ok(!seen.has(d[0]), 'jour ' + i + ' en double'); seen.add(d[0]);
  });
});
