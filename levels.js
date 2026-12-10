/* Niveaux de Sillage. Fichier produit par tools/generate.js :
   chaque niveau a été résolu par le solveur, min est le nombre minimal de coups. */
(function (root) {
  'use strict';
  var GROUPS = [
    { name: 'Allumer', rule: 'Glisse. La pierre file tout droit et allume les lampes qu\u2019elle traverse.' },
    { name: 'Murs', rule: 'Les murs arrêtent la pierre. Repasser sur une lampe l\u2019éteint.' },
    { name: 'Braises', rule: 'Certaines lampes brillent déjà. Évite-les, ou traverse-les deux fois.' },
    { name: 'Ancres', rule: 'Une ancre retient la pierre : elle s\u2019y arrête toujours.' },
    { name: 'Portails', rule: 'Un portail avale la pierre et la relâche par son jumeau, sans la ralentir.' },
    { name: 'Verre', rule: 'Le verre ne supporte qu\u2019un passage. Ensuite, c\u2019est un trou.' },
    { name: 'Duo', rule: 'Deux pierres, un seul geste. Elles glissent ensemble et se bloquent l\u2019une l\u2019autre.' },
    { name: 'Tout ensemble', rule: 'Tout se mélange. Prends ton temps.' }
  ];
  var LEVELS = [
    {"id":1,"g":1,"rows":[".....","@ooo.","....."],"min":1,"sol":"R"},
    {"id":2,"g":1,"rows":["....","o@oo","....","...."],"min":2,"sol":"LR"},
    {"id":3,"g":1,"rows":["....","oo@.","....","o.oo"],"min":3,"sol":"LDR"},
    {"id":4,"g":1,"rows":[".....","#@...",".o.#.",".....","oooo."],"min":4,"sol":"DRLR"},
    {"id":5,"g":1,"rows":["#..#o",".@...",".o..o",".o...","ooo.."],"min":5,"sol":"DRLRU"},
    {"id":6,"g":2,"rows":[".@...","oooo.",".#.#.","....#","....."],"min":4,"sol":"DRLR"},
    {"id":7,"g":2,"rows":["..#..","...@.","...o.","##.o.","o..oo"],"min":5,"sol":"DUDRL"},
    {"id":8,"g":2,"rows":[".o...","..#..","@o#..",".o..#","ooo#."],"min":6,"sol":"RDUDRL"},
    {"id":9,"g":2,"rows":["#.#o#.","#.....",".ooo#.",".o.o.@","...o.#"],"min":7,"sol":"LURLRDU"},
    {"id":10,"g":2,"rows":[".o@o##","oo.o..","...##.",".##.#.",".....o","oo.o.."],"min":8,"sol":"RLDRULRL"},
    {"id":11,"g":3,"rows":[".O#..",".o..#",".o#..","#Oo@#","....."],"min":5,"sol":"LDUDU"},
    {"id":12,"g":3,"rows":["...#.","o.@oO",".#...","..#Oo","#.#.O"],"min":6,"sol":"RLRDUD"},
    {"id":13,"g":3,"rows":["###o.o","..O...","...O.@","...O.o",".#O..o"],"min":7,"sol":"DUDULRD"},
    {"id":14,"g":3,"rows":["O#...#",".#.o.#","..OoO.",".#.@.#","..O.O.","o.o#.."],"min":8,"sol":"ULDUDLRU"},
    {"id":15,"g":3,"rows":["o..O..","..O#o.","....@#","O...O.","..#..O","oo#..."],"min":9,"sol":"ULDUDRLUR"},
    {"id":16,"g":4,"rows":["@...#",".....",".....","...o#","xoooo"],"min":5,"sol":"RDLRL"},
    {"id":17,"g":4,"rows":["..#..o","#..##.","o@oo.o",".x.#.o","...oox"],"min":6,"sol":"RDUDLU"},
    {"id":18,"g":4,"rows":[".....#",".##.#.","xO....","o#x.o.","ooo.@o","o.O..#"],"min":7,"sol":"URDLUDU"},
    {"id":19,"g":4,"rows":[".##.@O","x.#...","o..o..","o...#.","o.Ox.#",".oOx.."],"min":8,"sol":"DLDURDLU"},
    {"id":20,"g":4,"rows":["O.o#.x","O.@.o#","O.....","oxx...",".O#..#","o.##.."],"min":10,"sol":"LRLUDURDLL"},
    {"id":21,"g":5,"rows":["A..oo","oo@A.","o.#..","o....","..#.."],"min":5,"sol":"RLDUD"},
    {"id":22,"g":5,"rows":["o.o.oA",".A.ooo","..@o..","..##.o","..#..."],"min":6,"sol":"RURLRD"},
    {"id":23,"g":5,"rows":[".ooo.o","#..o..","...o..",".o..#A","..#o#o",".@#A.."],"min":7,"sol":"URDRUDU"},
    {"id":24,"g":5,"rows":[".#B..o",".#...@","#.O.A.","#...O.","ooA.oO",".o.oB."],"min":7,"sol":"LDUULDR"},
    {"id":25,"g":5,"rows":["A#..O.","O....B","o#.#.o","O.#@oA","B.oo..","O..o.."],"min":9,"sol":"DURDLRUDD"},
    {"id":26,"g":6,"rows":[".@.o#","#...f",".o...","#.#..","oooof"],"min":5,"sol":"DRLRU"},
    {"id":27,"g":6,"rows":["....#o",".@f..o","#f..fo","#o.oo.",".o.#.."],"min":6,"sol":"DURLRU"},
    {"id":28,"g":6,"rows":["...#.o",".#.#Oo",".#.f@.","..#.fo","fo..oo",".#..o."],"min":8,"sol":"DULRLRDU"},
    {"id":29,"g":6,"rows":[".o.o.o","#f#.fo","......",".o.o.f",".@.oO.","..#f.."],"min":9,"sol":"URDLULRDU"},
    {"id":30,"g":6,"rows":[".#..o.",".ff.oo","ffo@O#","##O...","...Oo.",".#.o.."],"min":11,"sol":"URDLDRUDUDL"},
    {"id":31,"g":7,"rows":["#..#o",".....","@oooo","@..oo","...##"],"min":5,"sol":"RUDLR"},
    {"id":32,"g":7,"rows":["o...o.","o...@.",".....#","o.oo@#","..oo.#"],"min":7,"sol":"UDLUDRL"},
    {"id":33,"g":7,"rows":["...oo.","...o..",".O.@.#","o@....",".o...#",".oo.#."],"min":8,"sol":"UDURLDRL"},
    {"id":34,"g":7,"rows":["..##..","O...o.","o.#..o","oo..O.","oo###.","@..@.."],"min":10,"sol":"ULUDRULDUD"},
    {"id":35,"g":7,"rows":[".o.Ooo","oO...O","#....o",".@###.","#.O.##","..@..."],"min":12,"sol":"URLURLRDRULR"},
    {"id":36,"g":8,"rows":["..o..A","....#.",".#xoOo",".#..A.","#@...o","oo.o.o"],"min":9,"sol":"DRUDLRULU"},
    {"id":37,"g":8,"rows":[".#.A..",".ooo.O",".oo.#.",".o.OO.","#.@f..","#A..f."],"min":10,"sol":"URULRUDURL"},
    {"id":38,"g":8,"rows":[".O.....","#.Ox..o","..@Ox.@","o#o.ooO",".f..##o",".#...f."],"min":12,"sol":"RDRLUDLURDRD"},
    {"id":39,"g":8,"rows":[".x.O.xo","..###.O","#o.....","oOooo.O","@o..#..",".f.f#A.","..#o..A"],"min":13,"sol":"URUDLUDLDRUDU"},
    {"id":40,"g":8,"rows":[".o...f@",".f#.o.x","oo#...o",".o.#OA.","...O@#.","fO..o#x","....A#."],"min":16,"sol":"DRLULDRUULDRDUDL"}
  ];
  var api = { GROUPS: GROUPS, LEVELS: LEVELS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SillageLevels = api;
})(typeof self !== 'undefined' ? self : this);
