/* Sillage : moteur de jeu et solveur. Partagé par le navigateur et Node. */
(function (root) {
  'use strict';

  var DIRS = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
  var DIR_KEYS = ['U', 'R', 'D', 'L'];
  var FLOOR = 0, WALL = 1, LAMP = 2, ANCHOR = 3, GLASS = 4, PORTAL = 5;

  /* Légende des niveaux :
     #  mur          .  sol         @  pierre
     o  lampe éteinte   O  lampe allumée
     x  ancre        f  verre fragile
     A, B  portails (par paires) */
  function parse(rows) {
    var h = rows.length, w = rows[0].length;
    var type = new Array(w * h), lampIdx = {}, glassIdx = {}, portalTo = {}, portalName = {};
    var stones = [], lamps = 0, nLamps = 0, nGlass = 0, seen = {};
    for (var y = 0; y < h; y++) {
      if (rows[y].length !== w) throw new Error('Ligne de largeur inégale');
      for (var x = 0; x < w; x++) {
        var ch = rows[y][x], i = y * w + x;
        type[i] = FLOOR;
        if (ch === '#') type[i] = WALL;
        else if (ch === 'o' || ch === 'O') {
          type[i] = LAMP; lampIdx[i] = nLamps;
          if (ch === 'O') lamps |= (1 << nLamps);
          nLamps++;
        } else if (ch === 'x') type[i] = ANCHOR;
        else if (ch === 'f') { type[i] = GLASS; glassIdx[i] = nGlass++; }
        else if (ch === '@') stones.push(i);
        else if (ch === 'A' || ch === 'B') {
          type[i] = PORTAL; portalName[i] = ch;
          if (seen[ch] !== undefined) { portalTo[i] = seen[ch]; portalTo[seen[ch]] = i; }
          else seen[ch] = i;
        } else if (ch !== '.') throw new Error('Symbole inconnu : ' + ch);
      }
    }
    return {
      w: w, h: h, type: type, lampIdx: lampIdx, glassIdx: glassIdx,
      portalTo: portalTo, portalName: portalName,
      nLamps: nLamps, nGlass: nGlass, full: nLamps >= 31 ? -1 : (1 << nLamps) - 1,
      init: { stones: stones, lamps: lamps, broken: 0 }
    };
  }

  /* Applique un geste. Renvoie le nouvel état, ou null si rien ne bouge.
     Si trace est vrai, l'état porte aussi .paths (pour l'animation). */
  function move(L, s, dir, trace) {
    var d = DIRS[dir], dx = d[0], dy = d[1], w = L.w, h = L.h, type = L.type;
    var stones = s.stones.slice(), lamps = s.lamps, broken = s.broken;
    var order = [], k;
    for (k = 0; k < stones.length; k++) order.push(k);
    // La pierre la plus avancée dans le sens du geste part la première.
    order.sort(function (a, b) {
      var pa = (stones[a] % w) * dx + ((stones[a] / w) | 0) * dy;
      var pb = (stones[b] % w) * dx + ((stones[b] / w) | 0) * dy;
      return pb - pa;
    });
    var moved = false, paths = trace ? [] : null;
    for (var oi = 0; oi < order.length; oi++) {
      var i = order[oi], x = stones[i] % w, y = (stones[i] / w) | 0;
      var steps = [], from = stones[i], guard = 0, usedPortals = '';
      while (guard++ < 256) {
        var nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) break;
        var n = ny * w + nx, t = type[n];
        if (t === WALL) break;
        if (t === GLASS && (broken >> L.glassIdx[n]) & 1) break;
        if (occupied(stones, n, i)) break;
        var cur = y * w + x, ev = trace ? { to: n } : null;
        if (type[cur] === GLASS) { broken |= (1 << L.glassIdx[cur]); if (ev) ev.brk = cur; }
        if (t === PORTAL) {
          // Une paire de portails ne sert qu'une fois par geste : ensuite c'est du sol.
          // Sans cette règle, deux paires peuvent se renvoyer la pierre sans fin.
          var out = L.portalTo[n], pn = L.portalName[n];
          if (out !== undefined && usedPortals.indexOf(pn) < 0 && !occupied(stones, out, i)) {
            usedPortals += pn;
            if (ev) { ev.via = n; ev.to = out; }
            n = out;
          }
        }
        if (type[n] === LAMP) { lamps ^= (1 << L.lampIdx[n]); if (ev) ev.lamp = n; }
        stones[i] = n; x = n % w; y = (n / w) | 0;
        if (ev) steps.push(ev);
        moved = true;
        if (type[n] === ANCHOR) break;
      }
      if (trace) paths[i] = { from: from, steps: steps };
    }
    if (!moved) return null;
    var ns = { stones: stones, lamps: lamps, broken: broken };
    if (trace) ns.paths = paths;
    return ns;
  }

  function occupied(stones, cell, self) {
    for (var j = 0; j < stones.length; j++) if (j !== self && stones[j] === cell) return true;
    return false;
  }

  function won(L, s) { return s.lamps === L.full; }

  function key(L, s) {
    var st = s.stones, sk;
    if (st.length === 1) sk = st[0];
    else { var a = st[0], b = st[1]; sk = a < b ? a * 64 + b : b * 64 + a; }
    return (sk * (1 << L.nGlass) + s.broken) * (L.full + 1) + s.lamps;
  }

  /* Recherche en largeur : renvoie la plus courte suite de gestes,
     { moves: 'RDLU', states: n }, ou null s'il n'existe aucune solution. */
  function solve(L, start, maxStates) {
    start = start || L.init;
    maxStates = maxStates || 400000;
    if (won(L, start)) return { moves: '', states: 1 };
    var seen = new Map(), q = [start], par = [-1], via = [''];
    seen.set(key(L, start), 0);
    for (var head = 0; head < q.length; head++) {
      var s = q[head];
      for (var di = 0; di < 4; di++) {
        var dk = DIR_KEYS[di], ns = move(L, s, dk, false);
        if (!ns) continue;
        var kk = key(L, ns);
        if (seen.has(kk)) continue;
        seen.set(kk, q.length); q.push(ns); par.push(head); via.push(dk);
        if (won(L, ns)) {
          var out = '', c = q.length - 1;
          while (c > 0) { out = via[c] + out; c = par[c]; }
          return { moves: out, states: q.length };
        }
        if (q.length > maxStates) return { moves: null, states: q.length, overflow: true };
      }
    }
    return null;
  }

  function stars(moves, min) {
    if (moves <= min) return 3;
    if (moves <= min + Math.max(2, Math.ceil(min * 0.4))) return 2;
    return 1;
  }

  var api = {
    DIRS: DIRS, DIR_KEYS: DIR_KEYS, parse: parse, move: move, won: won, solve: solve, stars: stars, key: key,
    FLOOR: FLOOR, WALL: WALL, LAMP: LAMP, ANCHOR: ANCHOR, GLASS: GLASS, PORTAL: PORTAL
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Sillage = api;
})(typeof self !== 'undefined' ? self : this);
