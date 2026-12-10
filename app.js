/* Sillage : interface. */
(function () {
  'use strict';
  var E = window.Sillage, LEVELS = window.SillageLevels.LEVELS, GROUPS = window.SillageLevels.GROUPS;
  var $ = function (id) { return document.getElementById(id); };
  var STORE = 'sillage.v1';
  var DIR_NAME = { U: 'vers le haut', D: 'vers le bas', L: 'vers la gauche', R: 'vers la droite' };

  /* ---------- Sauvegarde ---------- */
  var save = { best: {}, sound: true, theme: 'auto' };
  try { var raw = JSON.parse(localStorage.getItem(STORE)); if (raw) for (var k in raw) save[k] = raw[k]; } catch (e) {}
  function persist() { try { localStorage.setItem(STORE, JSON.stringify(save)); } catch (e) {} }
  function starsOf(lv) { var b = save.best[lv.id]; return b ? E.stars(b, lv.min) : 0; }
  // On peut avoir jusqu'à trois niveaux d'avance sur ceux qu'on a réussis.
  function unlocked(idx) {
    var done = 0;
    for (var i = 0; i < idx; i++) if (save.best[LEVELS[i].id]) done++;
    return done >= idx - 2;
  }

  /* ---------- Thème ---------- */
  var mq = window.matchMedia('(prefers-color-scheme: dark)');
  function isDark() { return save.theme === 'dark' || (save.theme === 'auto' && mq.matches); }
  function applyTheme() {
    var dark = isDark();
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name=theme-color]').content = dark ? '#15161f' : '#f3efe6';
    var sun = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.400 1.400M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400"/></svg>';
    var moon = '<svg viewBox="0 0 24 24"><path d="M20 14.500A8 8 0 0 1 9.500 4a8 8 0 1 0 10.500 10.500z"/></svg>';
    document.querySelectorAll('[data-act=theme]').forEach(function (b) {
      b.innerHTML = dark ? sun : moon;
      b.setAttribute('aria-label', dark ? 'Passer en mode clair' : 'Passer en mode sombre');
    });
    var on = '<svg viewBox="0 0 24 24"><path d="M4 10v4h3l5 4V6L7 10z"/><path d="M16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11"/></svg>';
    var off = '<svg viewBox="0 0 24 24"><path d="M4 10v4h3l5 4V6L7 10z"/><path d="M16 9.500l5 5M21 9.500l-5 5"/></svg>';
    document.querySelectorAll('[data-act=sound]').forEach(function (b) {
      b.innerHTML = save.sound ? on : off;
      b.setAttribute('aria-label', save.sound ? 'Couper les sons' : 'Activer les sons');
      b.setAttribute('aria-pressed', String(save.sound));
    });
  }
  mq.addEventListener && mq.addEventListener('change', applyTheme);

  /* ---------- Sons ---------- */
  var ac = null;
  function audio() {
    if (!save.sound) return null;
    try {
      if (!ac) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ac = new C(); }
      if (ac.state === 'suspended') ac.resume();
    } catch (e) { return null; }
    return ac;
  }
  function tone(freq, dur, vol, type, delay) {
    var a = audio(); if (!a) return;
    var t = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  var SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];
  var sfx = {
    on: function (n) { tone(SCALE[Math.min(n, SCALE.length - 1)], 0.22, 0.05, 'sine'); },
    off: function () { tone(294, 0.16, 0.04, 'sine'); },
    stop: function () { tone(110, 0.09, 0.05, 'triangle'); },
    bump: function () { tone(82, 0.08, 0.045, 'triangle'); },
    warp: function () { tone(740, 0.18, 0.03, 'sine'); tone(1110, 0.2, 0.02, 'sine', 0.05); },
    crack: function () { tone(190, 0.07, 0.03, 'square'); },
    undo: function () { tone(392, 0.08, 0.03, 'sine'); },
    win: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.5, 0.05, 'sine', i * 0.09); }); }
  };

  /* ---------- Accueil ---------- */
  function showHome() {
    cancelAnim();
    $('game').hidden = true; $('home').hidden = false;
    var total = 0, html = '', firstOpen = -1;
    LEVELS.forEach(function (lv, i) { if (firstOpen < 0 && !save.best[lv.id]) firstOpen = i; });
    GROUPS.forEach(function (g, gi) {
      html += '<section class="chapter"><h3>' + (gi + 1) + ' · ' + g.name + '</h3><div class="grid">';
      LEVELS.forEach(function (lv, i) {
        if (lv.g !== gi + 1) return;
        var st = starsOf(lv), open = unlocked(i); total += st;
        html += '<button class="lv' + (open ? '' : ' locked') + (i === firstOpen ? ' current' : '') + '" data-level="' + i + '"' +
          (open ? '' : ' disabled') + ' aria-label="Niveau ' + lv.id + (open ? ', ' + st + ' étoiles sur 3' : ', verrouillé') + '">' +
          '<span>' + lv.id + '</span><span class="stars">' + dots(st) + '</span></button>';
      });
      html += '</div></section>';
    });
    $('levels').innerHTML = html;
    $('total-stars').textContent = total;
    var target = document.querySelector('.lv[data-level="' + (lastPlayed >= 0 ? lastPlayed : firstOpen) + '"]');
    if (target && (lastPlayed > 9 || (lastPlayed < 0 && firstOpen > 9))) target.scrollIntoView({ block: 'center' });
    else window.scrollTo(0, 0);
  }
  function dots(n) { var s = ''; for (var i = 0; i < 3; i++) s += '<i' + (i < n ? ' class="on"' : '') + '></i>'; return s; }

  /* ---------- Partie ---------- */
  var lastPlayed = -1;
  var cur = -1, L = null, state = null, history = [], cells = [], stoneEls = [], anim = null, hintEl = null;

  function startLevel(idx) {
    cancelAnim();
    cur = idx; lastPlayed = idx; var lv = LEVELS[idx];
    L = E.parse(lv.rows); state = L.init; history = [];
    $('home').hidden = true; $('game').hidden = false; $('win').hidden = true;
    $('lvl-name').textContent = 'Niveau ' + lv.id;
    $('lvl-group').textContent = GROUPS[lv.g - 1].name;
    $('rule').textContent = GROUPS[lv.g - 1].rule;
    $('min').textContent = lv.min;
    buildBoard(); render(); say('');
    window.scrollTo(0, 0);
    if (idx === 0 && !save.best[lv.id]) { arrow(lv.sol[0]); say('Glisse le doigt vers la droite, n\u2019importe où.'); }
  }

  function buildBoard() {
    var b = $('board'); b.innerHTML = ''; cells = []; stoneEls = []; hintEl = null;
    b.style.setProperty('--w', L.w); b.style.setProperty('--h', L.h);
    for (var i = 0; i < L.w * L.h; i++) {
      var c = document.createElement('div'), t = L.type[i], cls = 'cell';
      if (t === E.WALL) cls += ' wall'; else if (t === E.LAMP) cls += ' lamp';
      else if (t === E.ANCHOR) cls += ' anchor'; else if (t === E.GLASS) cls += ' glass';
      else if (t === E.PORTAL) cls += ' portal ' + L.portalName[i];
      c.className = cls;
      c.style.setProperty('--x', i % L.w); c.style.setProperty('--y', (i / L.w) | 0);
      c.appendChild(document.createElement('b'));
      b.appendChild(c); cells.push(c);
    }
    L.init.stones.forEach(function () {
      var s = document.createElement('div'); s.className = 'stone';
      s.appendChild(document.createElement('b')); b.appendChild(s); stoneEls.push(s);
    });
  }

  function place(el, x, y, scale) {
    el.style.transform = 'translate(' + (x * 100) + '%,' + (y * 100) + '%)' + (scale !== undefined && scale !== 1 ? ' scale(' + scale + ')' : '');
  }
  function render(ease) {
    for (var i = 0; i < cells.length; i++) {
      if (L.type[i] === E.LAMP) cells[i].classList.toggle('on', !!((state.lamps >> L.lampIdx[i]) & 1));
      if (L.type[i] === E.GLASS) cells[i].classList.toggle('broken', !!((state.broken >> L.glassIdx[i]) & 1));
    }
    state.stones.forEach(function (p, i) {
      stoneEls[i].classList.toggle('ease', !!ease);
      place(stoneEls[i], p % L.w, (p / L.w) | 0);
    });
    counter();
  }
  // Compteur de coups, étoiles encore à portée, record.
  function counter() {
    var lv = LEVELS[cur], n = history.length, st = E.stars(Math.max(n, lv.min), lv.min);
    $('moves').textContent = n;
    $('moves-word').textContent = n > 1 ? 'coups' : 'coup';
    $('live-stars').innerHTML = dots(st);
    $('live-stars').setAttribute('aria-label', st + (st > 1 ? ' étoiles encore possibles' : ' étoile encore possible'));
    $('best').textContent = save.best[lv.id] ? 'record ' + save.best[lv.id] : '';
    document.querySelector('[data-act=undo]').disabled = n === 0;
  }
  function say(t) { $('msg').textContent = t; }
  function clearHint() { if (hintEl) { hintEl.remove(); hintEl = null; } }

  function cancelAnim() {
    if (!anim) return;
    cancelAnimationFrame(anim.raf); var done = anim.done; anim = null; done();
  }

  function swipe(dir) {
    if (cur < 0 || $('game').hidden || !$('win').hidden) return;
    cancelAnim(); clearHint(); say('');
    var ns = E.move(L, state, dir, true);
    if (!ns) {
      var b = $('board'), d = E.DIRS[dir];
      b.style.setProperty('--sx', d[0] * 7 + 'px'); b.style.setProperty('--sy', d[1] * 7 + 'px');
      b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
      sfx.bump(); return;
    }
    history.push(state);
    var paths = ns.paths; state = { stones: ns.stones, lamps: ns.lamps, broken: ns.broken };
    counter();
    animate(paths);
  }

  /* Fait glisser les pierres case par case ; les lampes basculent au passage. */
  function animate(paths) {
    var t0 = performance.now(), lit = 0, maxDur = 0;
    for (var b = 0; b < 31; b++) if ((history[history.length - 1].lamps >> b) & 1) lit++;
    var runs = paths.map(function (p, i) {
      var n = p.steps.length, dur = n ? 90 + n * 48 : 0;
      if (dur > maxDur) maxDur = dur;
      stoneEls[i].classList.remove('ease');
      return { p: p, n: n, dur: dur, fired: 0, el: stoneEls[i] };
    });
    function fire(ev) {
      if (ev.brk !== undefined) { cells[ev.brk].classList.add('broken'); sfx.crack(); }
      if (ev.via !== undefined) sfx.warp();
      if (ev.lamp !== undefined) {
        var on = cells[ev.lamp].classList.toggle('on');
        if (on) { sfx.on(lit); lit++; } else { lit--; sfx.off(); }
      }
    }
    function frame(now) {
      var t = Math.max(0, now - t0);
      runs.forEach(function (r) {
        if (!r.n) return;
        var u = Math.min(1, t / r.dur), e = 1 - Math.pow(1 - u, 1.8), f = e * r.n;
        var k = Math.min(r.n - 1, Math.floor(f)), frac = u >= 1 ? 1 : f - k;
        while (r.fired < r.n && (f >= r.fired + 0.55 || u >= 1)) fire(r.p.steps[r.fired++]);
        var a = k === 0 ? r.p.from : r.p.steps[k - 1].to, ev = r.p.steps[k];
        var target = ev.via !== undefined ? ev.via : ev.to, scale = 1;
        if (ev.via !== undefined) scale = 1 - 0.85 * frac;
        else if (k > 0 && r.p.steps[k - 1].via !== undefined) scale = 0.15 + 0.85 * frac;
        var ax = a % L.w, ay = (a / L.w) | 0, bx = target % L.w, by = (target / L.w) | 0;
        place(r.el, ax + (bx - ax) * frac, ay + (by - ay) * frac, scale);
      });
      if (t < maxDur) anim.raf = requestAnimationFrame(frame); else { var d = anim.done; anim = null; d(); }
    }
    anim = {
      raf: requestAnimationFrame(frame),
      done: function () {
        runs.forEach(function (r) { while (r.fired < r.n) fire(r.p.steps[r.fired++]); });
        render(); sfx.stop();
        if (E.won(L, state)) finish();
      }
    };
  }

  function finish() {
    var lv = LEVELS[cur], n = history.length, st = E.stars(n, lv.min);
    if (!save.best[lv.id] || n < save.best[lv.id]) { save.best[lv.id] = n; persist(); }
    counter();
    $('win-stars').innerHTML = dots(st);
    $('win-text').textContent = n + (n > 1 ? ' coups' : ' coup') + ' · ' +
      (n <= lv.min ? 'le minimum, parfait' : 'minimum ' + lv.min);
    var last = cur === LEVELS.length - 1, total = 0;
    LEVELS.forEach(function (l) { total += starsOf(l); });
    $('win-title').textContent = last ? 'Dernier niveau réussi' : 'Niveau réussi';
    if (last) $('win-text').textContent += ' · ' + total + ' étoiles sur 120';
    $('next-btn').textContent = last ? 'Niveaux' : 'Suivant';
    setTimeout(function () { if (cur >= 0 && E.won(L, state)) { $('win').hidden = false; sfx.win(); } }, 380);
  }

  function undo() {
    if (!history.length || !$('win').hidden) return;
    cancelAnim(); clearHint(); say('');
    state = history.pop(); render(true); sfx.undo();
  }
  function restart() {
    cancelAnim(); clearHint(); say('');
    $('win').hidden = true;
    if (history.length) { state = L.init; history = []; render(true); sfx.undo(); }
  }
  function hint() {
    if (!$('win').hidden) return;
    cancelAnim(); clearHint();
    var res = E.solve(L, state, 300000);
    if (!res || !res.moves) { say('Impasse. Annule un coup ou recommence.'); return; }
    var dir = res.moves[0];
    arrow(dir);
    say('Indice : glisse ' + DIR_NAME[dir] + '. Encore ' + res.moves.length + (res.moves.length > 1 ? ' coups.' : ' coup.'));
    tone(880, 0.12, 0.03, 'sine');
  }
  function arrow(dir) {
    clearHint();
    var d = E.DIRS[dir], rot = { R: 0, D: 90, L: 180, U: 270 }[dir];
    hintEl = document.createElement('div'); hintEl.id = 'hint-arrow';
    hintEl.style.setProperty('--dx', d[0]); hintEl.style.setProperty('--dy', d[1]);
    hintEl.innerHTML = '<svg viewBox="0 0 24 24" style="rotate:' + rot + 'deg"><path d="M4 12h15M13 6l6 6-6 6"/></svg>';
    hintEl.dataset.dir = dir;
    $('board').appendChild(hintEl);
  }
  function next() {
    if (cur < LEVELS.length - 1 && unlocked(cur + 1)) startLevel(cur + 1); else { cur = -1; showHome(); }
  }

  /* ---------- Entrées ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    audio();
    if (b.dataset.level !== undefined) { startLevel(+b.dataset.level); return; }
    switch (b.dataset.act) {
      case 'home': cur = -1; showHome(); break;
      case 'undo': undo(); break;
      case 'restart': restart(); break;
      case 'hint': hint(); break;
      case 'next': next(); break;
      case 'sound': save.sound = !save.sound; persist(); applyTheme(); if (save.sound) tone(660, 0.15, 0.05); break;
      case 'theme': save.theme = isDark() ? 'light' : 'dark'; persist(); applyTheme(); break;
    }
  });

  // Glisser : n'importe où sur l'écran de jeu, le geste part dès 26 px.
  var drag = null, game = $('game');
  game.addEventListener('pointerdown', function (e) {
    if (e.target.closest('button') || !$('win').hidden) return;
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; audio();
  });
  game.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return;
    drag = null;
    swipe(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U'));
  });
  ['pointerup', 'pointercancel'].forEach(function (n) { game.addEventListener(n, function () { drag = null; }); });
  game.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });

  var KEYS = { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R', w: 'U', s: 'D', a: 'L', d: 'R' };
  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey || $('game').hidden) return;
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (!$('win').hidden) {
      if (k === 'Enter' || k === ' ') { e.preventDefault(); next(); }
      else if (k === 'r') restart();
      else if (k === 'Escape') { cur = -1; showHome(); }
      return;
    }
    if (KEYS[k]) { e.preventDefault(); audio(); swipe(KEYS[k]); }
    else if (k === 'u' || k === 'z' || k === 'Backspace') { e.preventDefault(); undo(); }
    else if (k === 'r') restart();
    else if (k === 'h' || k === 'i') hint();
    else if (k === 'Escape') { cur = -1; showHome(); }
  });

  /* ---------- Démarrage ---------- */
  applyTheme(); showHome();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
  window.__sillage = { get state() { return state; }, get level() { return cur; }, save: save };
})();
