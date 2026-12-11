/* Sillage : interface. */
(function () {
  'use strict';
  var E = window.Sillage, LEVELS = window.SillageLevels.LEVELS, GROUPS = window.SillageLevels.GROUPS;
  var $ = function (id) { return document.getElementById(id); };
  var doc = document.documentElement;
  var STORE = 'sillage.v2';
  var HUES = [228, 206, 262, 188, 284, 214, 338, 246];
  var PER = LEVELS.length / GROUPS.length;

  var ICON = {
    back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>',
    undo: '<svg viewBox="0 0 24 24"><path d="M9 6L4 11l5 5"/><path d="M4 11h10a5 5 0 0 1 0 10h-3"/></svg>',
    restart: '<svg viewBox="0 0 24 24"><path d="M4.500 12a7.500 7.500 0 1 0 2.600-5.700"/><path d="M4 4v5h5"/></svg>',
    hint: '<svg viewBox="0 0 24 24"><path d="M9.500 18h5M10.500 21h3"/><path d="M12 3a6 6 0 0 0-3.800 10.600c.7.600 1 1.300 1.100 2.400h5.400c.1-1.100.4-1.800 1.100-2.400A6 6 0 0 0 12 3z"/></svg>',
    chart: '<svg viewBox="0 0 24 24"><path d="M5 20V11M12 20V4M19 20v-6"/></svg>',
    next: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
    share: '<svg viewBox="0 0 24 24"><path d="M12 15V4M8 7.500L12 3.500l4 4"/><path d="M6 11.500H5.500A1.500 1.500 0 0 0 4 13v6a1.500 1.500 0 0 0 1.500 1.500h13A1.500 1.500 0 0 0 20 19v-6a1.500 1.500 0 0 0-1.500-1.500H18"/></svg>'
  };

  /* ---------- Sauvegarde ---------- */
  var save = { best: {}, sound: true, haptics: true, theme: 'auto', motion: 'auto', first: true,
    seen: {}, resume: null, daily: { done: {}, last: '', streak: 0, top: 0 }, stats: { moves: 0, hints: 0 } };
  try { var raw = JSON.parse(localStorage.getItem(STORE)); if (raw) for (var k in raw) save[k] = raw[k]; } catch (e) {}

  /* ---------- Défi du jour ----------
     Un niveau par jour de l'année, le même pour tout le monde, choisi par la date de l'appareil. */
  var DAILY = window.SillageDaily || [];
  var MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  var CUM = [0, 31, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335];   // année bissextile : le 29 février a son niveau
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dayKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function dayLabel(d) { return d.getDate() + (d.getDate() === 1 ? 'er' : '') + ' ' + MONTHS[d.getMonth()]; }
  function dailyLevel() {
    var d = new Date(), i = CUM[d.getMonth()] + d.getDate() - 1, e = DAILY[i];
    if (!e) return null;
    return { id: 'j' + dayKey(d), key: dayKey(d), g: 1 + i % 8, rows: e[0].split('/'), min: e[1], sol: e[2], daily: true, label: dayLabel(d) };
  }
  // La série tient tant qu'on a réussi le défi d'aujourd'hui ou celui d'hier.
  function streak() {
    var s = save.daily, y = new Date(); y.setDate(y.getDate() - 1);
    return s.last === dayKey(new Date()) || s.last === dayKey(y) ? s.streak : 0;
  }
  function plural(n, one, many) { return n + ' ' + (n > 1 ? many : one); }
  function persist() { try { localStorage.setItem(STORE, JSON.stringify(save)); } catch (e) {} }
  function starsOf(lv) { var b = save.best[lv.id]; return b ? E.stars(b, lv.min) : 0; }
  // On peut avoir jusqu'à trois niveaux d'avance sur ceux qu'on a réussis.
  function unlocked(idx) {
    var done = 0;
    for (var i = 0; i < idx; i++) if (save.best[LEVELS[i].id]) done++;
    return done >= idx - 2;
  }
  function firstOpen() {
    for (var i = 0; i < LEVELS.length; i++) if (!save.best[LEVELS[i].id]) return i;
    return -1;
  }

  /* ---------- Thème et mouvement ---------- */
  var mqLight = window.matchMedia('(prefers-color-scheme: light)');
  var mqMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  function isLight() { return save.theme === 'light' || (save.theme === 'auto' && mqLight.matches); }
  function calm() { return save.motion === 'reduced' || (save.motion === 'auto' && mqMotion.matches); }
  function applyTheme() {
    doc.dataset.theme = isLight() ? 'light' : 'dark';
    doc.dataset.motion = calm() ? 'reduced' : 'full';
    var bg = getComputedStyle(doc).getPropertyValue('--bg1').trim();
    var meta = document.querySelector('meta[name=theme-color]');
    if (meta && bg) meta.content = bg;
    if (typeof game !== 'undefined' && game && game.fx) { game.fx.theme(); game.fx.enabled = !calm(); }
  }
  function setHue(g) { doc.style.setProperty('--h', HUES[(g - 1) % HUES.length]); applyTheme(); }
  if (mqLight.addEventListener) { mqLight.addEventListener('change', applyTheme); mqMotion.addEventListener('change', applyTheme); }

  /* ---------- Sons et retours tactiles ---------- */
  var Sound = window.SillageSound, Haptic = window.SillageHaptics;
  function applyFeel() { Sound.set(save.sound); Haptic.set(save.haptics); }

  /* ---------- Plateau : composant réutilisable ---------- */
  function Board(el, opts) {
    this.el = el; this.opts = opts || {};
    this.cells = []; this.stones = []; this.anim = null; this.history = [];
    this.fx = window.SillageFX ? new window.SillageFX() : null;
  }
  var PORTAL_RGB = { A: '183,155,255', B: '79,224,204' };
  Board.prototype.load = function (rows, state, history) {
    this.cancel();
    var L = this.L = E.parse(rows), el = this.el, self = this;
    this.state = state || L.init; this.history = history || []; this.dirs = [];
    el.innerHTML = ''; this.cells = []; this.stones = [];
    for (var i = 0; i < L.w * L.h; i++) {
      var c = document.createElement('div'), t = L.type[i], cls = 'cell', inner = '<i class="tile"></i>';
      if (t === E.WALL) cls += ' wall';
      else if (t === E.LAMP) { cls += ' lamp'; inner += '<i class="glow"></i><i class="core"></i><i class="ring"></i>'; }
      else if (t === E.ANCHOR) { cls += ' anchor'; inner += '<i class="mark"></i>'; }
      else if (t === E.GLASS) cls += ' glass';
      else if (t === E.PORTAL) { cls += ' portal ' + L.portalName[i]; inner += '<i class="mark"></i>'; }
      c.className = cls; c.innerHTML = inner;
      c.style.setProperty('--x', i % L.w); c.style.setProperty('--y', (i / L.w) | 0);
      c.style.setProperty('--d', (-(i * 0.37) % 3.2).toFixed(2) + 's');
      el.appendChild(c); this.cells.push(c);
    }
    L.init.stones.forEach(function () {
      var s = document.createElement('div'); s.className = 'stone';
      s.innerHTML = '<i class="shadow"></i><i class="body"></i>';
      el.appendChild(s); self.stones.push(s);
    });
    if (this.fx) this.fx.clear();
    this.layout(); this.render();
  };
  // La taille des cases s'adapte à la place disponible.
  Board.prototype.layout = function () {
    if (!this.L) return;
    var st = this.el.parentNode, L = this.L;
    var c = Math.floor(Math.min(st.clientWidth / L.w, st.clientHeight / L.h, this.opts.maxCell || (window.innerWidth >= 700 && window.innerHeight >= 700 ? 96 : 78)));
    if (c < 8) return;
    this.c = c;
    this.el.style.width = c * L.w + 'px'; this.el.style.height = c * L.h + 'px';
    this.el.style.setProperty('--c', c + 'px');
    if (this.fx) { this.fx.enabled = !calm(); this.fx.attach(this.el, c, L.w, L.h); }
    this.place();
  };
  Board.prototype.put = function (el, x, y, sx, sy) {
    el.style.transform = 'translate(' + (x * this.c).toFixed(2) + 'px,' + (y * this.c).toFixed(2) + 'px)';
    var b = el.lastChild;
    b.style.transform = (sx === undefined || (sx === 1 && sy === 1)) ? '' : 'scale(' + sx.toFixed(3) + ',' + sy.toFixed(3) + ')';
  };
  Board.prototype.place = function () {
    var L = this.L, self = this;
    this.state.stones.forEach(function (p, i) { self.put(self.stones[i], p % L.w, (p / L.w) | 0); });
  };
  Board.prototype.render = function (ease) {
    var L = this.L, s = this.state;
    for (var i = 0; i < this.cells.length; i++) {
      if (L.type[i] === E.LAMP) this.cells[i].classList.toggle('on', !!((s.lamps >> L.lampIdx[i]) & 1));
      if (L.type[i] === E.GLASS) this.cells[i].classList.toggle('broken', !!((s.broken >> L.glassIdx[i]) & 1));
    }
    this.stones.forEach(function (el) { el.classList.toggle('ease', !!ease); });
    this.place();
  };
  Board.prototype.lit = function (s) { var n = 0, v = (s || this.state).lamps; while (v) { n += v & 1; v >>>= 1; } return n; };
  Board.prototype.cancel = function () {
    this.queue = [];
    if (!this.anim) return;
    cancelAnimationFrame(this.anim.raf); var done = this.anim.done; this.anim = null; done(true);
  };
  Board.prototype.hook = function (name, a, b, c) { if (this.opts[name]) return this.opts[name](a, b, c); };
  /* Un geste. Si une glissade est en cours, il attend son tour et la glissade s'accélère :
     on peut enchaîner les coups sans que le jeu en perde un. */
  Board.prototype.move = function (dir) {
    if (this.anim) {
      if (!this.queue) this.queue = [];
      if (this.queue.length < 3) this.queue.push(dir);
      this.anim.speed = 3;
      return true;
    }
    var ns = E.move(this.L, this.state, dir, true);
    if (!ns) { this.bump(dir); return false; }
    this.history.push(this.state); this.dirs.push(dir);
    this.state = { stones: ns.stones, lamps: ns.lamps, broken: ns.broken };
    this.hook('onMove', dir);
    this.animate(ns.paths, dir);
    return true;
  };
  // Coup impossible : la pierre s'écrase un instant contre l'obstacle.
  Board.prototype.bump = function (dir) {
    var d = E.DIRS[dir], ax = d[0] ? 'X' : 'Y';
    this.stones.forEach(function (el) {
      var b = el.lastChild;
      if (!b.animate) return;
      b.animate([
        { transform: 'none' },
        { transform: 'translate(' + d[0] * 9 + '%,' + d[1] * 9 + '%) scale' + ax + '(.84)' },
        { transform: 'translate(' + d[0] * -3 + '%,' + d[1] * -3 + '%) scale' + ax + '(1.05)' },
        { transform: 'none' }
      ], { duration: calm() ? 1 : 240, easing: 'ease-out' });
    });
    this.nudge(d[0] * 2.5, d[1] * 2.5);
    this.hook('onBump', dir);
  };
  Board.prototype.nudge = function (x, y) {
    var el = this.el;
    el.style.setProperty('--nx', x.toFixed(1) + 'px'); el.style.setProperty('--ny', y.toFixed(1) + 'px');
    el.classList.remove('nudge'); void el.offsetWidth; el.classList.add('nudge');
  };
  Board.prototype.undo = function () {
    if (!this.history.length) return false;
    this.cancel(); this.state = this.history.pop(); this.dirs.pop(); this.render(true); return true;
  };
  Board.prototype.reset = function () {
    this.cancel(); this.state = this.L.init; this.history = []; this.dirs = []; this.render(true);
  };
  // Rejoue sans animation une suite de gestes enregistrée (reprise d'une partie).
  Board.prototype.restore = function (dirs) {
    for (var i = 0; i < dirs.length; i++) {
      var ns = E.move(this.L, this.state, dirs[i]);
      if (!ns) break;
      this.history.push(this.state); this.dirs.push(dirs[i]);
      this.state = { stones: ns.stones, lamps: ns.lamps, broken: ns.broken };
    }
    this.render();
  };
  // Bascule visuelle d'une lanterne, avec son onde.
  Board.prototype.toggleLamp = function (cell) {
    var el = this.cells[cell], on = el.classList.toggle('on'), ring = el.lastChild;
    ring.className = 'ring'; void ring.offsetWidth; ring.className = 'ring ' + (on ? 'go' : 'out');
    return on;
  };

  /* Victoire : une vague de lumière part de la pierre et gagne les lanternes, de proche en proche. */
  Board.prototype.celebrate = function () {
    var self = this, L = this.L, fx = this.fx, p = this.state.stones[0], px = p % L.w, py = (p / L.w) | 0, lamps = [];
    for (var i = 0; i < L.type.length; i++) if (L.type[i] === E.LAMP) {
      var x = i % L.w, y = (i / L.w) | 0;
      lamps.push({ i: i, x: x, y: y, d: Math.sqrt((x - px) * (x - px) + (y - py) * (y - py)) });
    }
    lamps.sort(function (a, b) { return a.d - b.d; });
    var still = calm(), step = Math.min(70, 520 / Math.max(1, lamps.length));
    clearTimeout(this.cheerTimer);
    lamps.forEach(function (l, k) {
      var el = self.cells[l.i];
      el.classList.remove('cheer'); el.style.setProperty('--wd', (still ? 0 : k * step) + 'ms');
      void el.offsetWidth; el.classList.add('cheer');
      if (fx && !still) setTimeout(function () { if (self.L === L && E.won(L, self.state)) fx.embers(l.x, l.y, 6); }, k * step);
    });
    this.cheerTimer = setTimeout(function () { lamps.forEach(function (l) { if (self.cells[l.i]) self.cells[l.i].classList.remove('cheer'); }); }, lamps.length * step + 1100);
    return lamps.length * step;
  };

  /* La glissade. La pierre prend son élan, file à vitesse constante en s'étirant,
     puis s'écrase contre l'obstacle et rebondit. Les lanternes basculent à son passage. */
  var ACC = 0.34;                                  // part du trajet passée à accélérer
  function glide(u) { return u < ACC ? u * u / (ACC * (2 - ACC)) : (2 * u - ACC) / (2 - ACC); }
  function glideSpeed(u) { return u < ACC ? u / ACC : 1; }
  function settle(u) { return 1 - Math.pow(1 - u, 2.4); }  // arrivée douce (ancre)
  var IMPACT = 230;                                // durée du rebond, en ms

  Board.prototype.animate = function (paths, dir) {
    var self = this, L = this.L, fx = this.fx, d = E.DIRS[dir], horiz = d[0] !== 0;
    var cx = function (c) { return c % L.w; }, cy = function (c) { return (c / L.w) | 0; };
    var lit = this.lit(this.history[this.history.length - 1]);
    var still = calm(), total = 0, longest = 0;
    var runs = paths.map(function (p, i) {
      var n = p.steps.length, el = self.stones[i];
      el.classList.remove('ease');
      if (!n) return { n: 0 };
      var end = p.steps[n - 1].to, soft = L.type[end] === E.ANCHOR;
      var dur = still ? 1 : 110 + 64 * Math.pow(n, 0.86);
      // L'écrasement se fait contre l'obstacle : on ancre la déformation de ce côté.
      el.lastChild.style.transformOrigin = soft ? '50% 50%' : (50 + d[0] * 50) + '% ' + (50 + d[1] * 50) + '%';
      total = Math.max(total, dur + (still ? 0 : IMPACT)); longest = Math.max(longest, n);
      return { p: p, n: n, dur: dur, fired: 0, el: el, end: end, soft: soft, hit: false, seg: 0,
        strength: Math.min(1, 0.35 + n / 6), trail: fx ? fx.trailStart() : null };
    });
    this.hook('onSlide', total, longest);

    function fire(ev) {
      if (ev.brk !== undefined) {
        self.cells[ev.brk].classList.add('broken'); self.hook('onFx', 'crack', ev.brk);
        if (fx) fx.shards(cx(ev.brk), cy(ev.brk));
      }
      if (ev.via !== undefined) {
        self.hook('onFx', 'warp', ev.via, ev.to);
        if (fx) { var rgb = PORTAL_RGB[L.portalName[ev.via]]; fx.warp(cx(ev.via), cy(ev.via), rgb); fx.unwarp(cx(ev.to), cy(ev.to), rgb); }
      }
      if (ev.lamp !== undefined) {
        var on = self.toggleLamp(ev.lamp);
        lit += on ? 1 : -1;
        self.hook('onFx', on ? 'on' : 'off', ev.lamp, lit);
        if (fx) { if (on) fx.spark(cx(ev.lamp), cy(ev.lamp)); else fx.puff(cx(ev.lamp), cy(ev.lamp)); }
      }
    }
    function impact(r) {
      r.hit = true;
      while (r.fired < r.n) fire(r.p.steps[r.fired++]);
      if (r.trail) r.trail.done = true;
      if (r.soft) { self.hook('onImpact', r.strength * 0.5, 'anchor', r.end); return; }
      if (fx) fx.dust(cx(r.end), cy(r.end), d[0], d[1], r.strength);
      self.nudge(d[0] * 3.2 * r.strength, d[1] * 3.2 * r.strength);
      self.hook('onImpact', r.strength, 'wall', r.end);
    }
    function draw(t) {
      runs.forEach(function (r) {
        if (!r.n) return;
        if (t >= r.dur) {
          if (!r.hit) impact(r);
          // Rebond amorti : la pierre s'écrase dans l'axe du choc puis reprend sa forme.
          var w = Math.min(1, (t - r.dur) / IMPACT), k = (r.soft ? 0.1 : 0.24) * r.strength * Math.exp(-4.2 * w) * Math.cos(9.5 * w) * (1 - w);
          var along = 1 - k, across = 1 + k * 0.55;
          self.put(r.el, cx(r.end), cy(r.end), horiz ? along : across, horiz ? across : along);
          return;
        }
        var u = t / r.dur, f = (r.soft ? settle(u) : glide(u)) * r.n;
        var i = Math.min(r.n - 1, Math.floor(f)), frac = f - i;
        while (r.fired < r.n && f >= r.fired + 0.5) fire(r.p.steps[r.fired++]);
        var a = i === 0 ? r.p.from : r.p.steps[i - 1].to, ev = r.p.steps[i];
        var target = ev.via !== undefined ? ev.via : ev.to;
        var px = cx(a) + (cx(target) - cx(a)) * frac, py = cy(a) + (cy(target) - cy(a)) * frac;
        // Étirement dans le sens de la course, proportionnel à la vitesse.
        var v = r.soft ? 1 - u : glideSpeed(u), st = 1 + 0.2 * v * Math.min(1, r.n / 3), sq = 1 - 0.1 * v * Math.min(1, r.n / 3);
        var sx = horiz ? st : sq, sy = horiz ? sq : st;
        if (ev.via !== undefined) { var s1 = 1 - 0.9 * frac; sx *= s1; sy *= s1; }            // avalée par le portail
        else if (i > 0 && r.p.steps[i - 1].via !== undefined) { var s2 = 0.1 + 0.9 * frac; sx *= s2; sy *= s2; } // recrachée
        self.put(r.el, px, py, sx, sy);
        if (r.trail) {
          if (i > 0 && r.p.steps[i - 1].via !== undefined && r.seg !== i) { r.trail.done = true; r.trail = fx.trailStart(); r.seg = i; }
          if (ev.via === undefined || frac < 0.6) fx.trailPoint(r.trail, px, py);
        }
      });
    }
    var vt = 0, last = 0;
    function frame(now) {
      var a = self.anim; if (!a) return;
      vt += last ? Math.min(50, now - last) * a.speed : 0; last = now;
      draw(vt);
      if (vt < total) a.raf = requestAnimationFrame(frame);
      else { self.anim = null; a.done(); }
    }
    this.anim = {
      speed: 1,
      raf: requestAnimationFrame(frame),
      done: function (cancelled) {
        runs.forEach(function (r) {
          if (!r.n) return;
          if (!r.hit) { if (cancelled) { while (r.fired < r.n) fire(r.p.steps[r.fired++]); if (r.trail) r.trail.done = true; } else impact(r); }
          r.el.lastChild.style.transformOrigin = '';
        });
        self.render();
        self.hook('onSettle', dir);
        if (E.won(L, self.state)) { self.queue = []; self.hook('onWin'); return; }
        if (!cancelled && self.queue && self.queue.length) self.move(self.queue.shift());
      }
    };
  };

  /* ---------- Feuilles ---------- */
  var sheetClose = null, sheetTimer = 0, lastFocus = null;
  function openSheet(html, opt) {
    opt = opt || {};
    clearTimeout(sheetTimer);
    var sh = $('sheet');
    lastFocus = document.activeElement;
    $('sheet-body').innerHTML = html;
    sh.className = 'sheet' + (opt.soft ? ' soft' : '');
    sh.hidden = false; sheetClose = opt.onClose || null;
    sh.dataset.kind = opt.kind || '';
    sh.querySelector('.sheet-card').scrollTop = 0;
    var f = sh.querySelector('[autofocus]') || sh.querySelector('.sheet-card');
    setTimeout(function () { try { f.focus({ preventScroll: true }); } catch (e) {} }, 60);
  }
  function closeSheet(silent) {
    var sh = $('sheet');
    if (sh.hidden) return;
    var cb = sheetClose; sheetClose = null;
    sh.classList.add('closing');
    sheetTimer = setTimeout(function () { sh.hidden = true; sh.classList.remove('closing'); }, calm() ? 0 : 190);
    if (lastFocus && lastFocus.focus) try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
    if (cb && !silent) cb();
  }
  function sheetOpen(kind) { var sh = $('sheet'); return !sh.hidden && !sh.classList.contains('closing') && (!kind || sh.dataset.kind === kind); }

  /* ---------- Accueil ---------- */
  var lastPlayed = -1, parsed = {};
  function parseLevel(lv) { return parsed[lv.id] || (parsed[lv.id] = E.parse(lv.rows)); }
  function dots(n) { var s = ''; for (var i = 0; i < 3; i++) s += '<i' + (i < n ? ' class="on"' : '') + '></i>'; return s; }

  // Couleurs réellement calculées par le navigateur, pour dessiner sur un canevas.
  function palette(el) {
    var probe = document.createElement('span'), out = {};
    probe.style.display = 'none'; el.appendChild(probe);
    ['tile', 'wall-a', 'lamp', 'lamp-off', 'stone-b', 'anchor', 'pa', 'pb', 'glass-line', 'glow'].forEach(function (n) {
      probe.style.color = 'var(--' + n + ')';
      out[n] = getComputedStyle(probe).color;
    });
    el.removeChild(probe);
    return out;
  }
  // Miniature d'un niveau : son vrai plateau, lanternes allumées s'il est réussi.
  function drawThumb(cv, lv, lit, pal) {
    var L = parseLevel(lv), size = cv.clientWidth || 48, dpr = Math.min(window.devicePixelRatio || 1, 3);
    cv.width = cv.height = Math.round(size * dpr);
    var g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    var c = Math.min(size / L.w, size / L.h), ox = (size - c * L.w) / 2, oy = (size - c * L.h) / 2, T = Math.PI * 2;
    function rr(x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
    for (var i = 0; i < L.type.length; i++) {
      var x = ox + (i % L.w) * c, y = oy + ((i / L.w) | 0) * c, t = L.type[i], mx = x + c / 2, my = y + c / 2;
      rr(x + c * 0.07, y + c * 0.07, c * 0.86, c * 0.86, c * 0.24);
      g.fillStyle = t === E.WALL ? pal['wall-a'] : pal.tile; g.fill();
      if (t === E.LAMP) {
        if (lit) {
          g.fillStyle = pal.glow; g.globalAlpha = 0.45; g.beginPath(); g.arc(mx, my, c * 0.46, 0, T); g.fill(); g.globalAlpha = 1;
          g.fillStyle = pal.lamp; g.beginPath(); g.arc(mx, my, c * 0.25, 0, T); g.fill();
        } else {
          g.strokeStyle = pal['lamp-off']; g.lineWidth = Math.max(1, c * 0.09); g.beginPath(); g.arc(mx, my, c * 0.17, 0, T); g.stroke();
        }
      } else if (t === E.ANCHOR) {
        g.strokeStyle = pal.anchor; g.lineWidth = Math.max(1, c * 0.07); g.beginPath(); g.arc(mx, my, c * 0.26, 0, T); g.stroke();
      } else if (t === E.PORTAL) {
        g.strokeStyle = L.portalName[i] === 'A' ? pal.pa : pal.pb; g.lineWidth = Math.max(1.2, c * 0.13);
        g.beginPath(); g.arc(mx, my, c * 0.24, 0, T); g.stroke();
      } else if (t === E.GLASS) {
        rr(x + c * 0.12, y + c * 0.12, c * 0.76, c * 0.76, c * 0.2); g.strokeStyle = pal['glass-line']; g.lineWidth = Math.max(1, c * 0.06); g.stroke();
      }
    }
    L.init.stones.forEach(function (p) {
      g.fillStyle = pal['stone-b']; g.beginPath(); g.arc(ox + (p % L.w + 0.5) * c, oy + (((p / L.w) | 0) + 0.5) * c, c * 0.3, 0, T); g.fill();
    });
  }
  function renderHome() {
    var html = '', open = firstOpen();
    GROUPS.forEach(function (g, gi) {
      var got = 0, tiles = '';
      LEVELS.forEach(function (lv, i) {
        if (lv.g !== gi + 1) return;
        var st = starsOf(lv), ok = unlocked(i); got += st;
        tiles += '<button class="lv' + (ok ? '' : ' locked') + (st ? ' done' : '') + (st === 3 ? ' perfect' : '') + (i === open ? ' current' : '') +
          '" data-level="' + i + '"' + (ok ? '' : ' disabled') +
          ' aria-label="Niveau ' + lv.id + (ok ? (st ? ', ' + st + (st > 1 ? ' étoiles' : ' étoile') + ' sur 3' : ', à jouer') : ', verrouillé') + '">' +
          '<canvas class="thumb" aria-hidden="true"></canvas><span class="lv-foot"><b>' + lv.id + '</b><span class="stars">' + dots(st) + '</span></span></button>';
      });
      html += '<section class="chapter" style="--h:' + HUES[gi] + '"><div class="chapter-head"><span class="num">' + (gi + 1) + '</span><h2>' + g.name +
        '</h2><span class="count"><b>' + got + '</b> / ' + PER * 3 + '</span></div><div class="levels">' + tiles + '</div></section>';
    });
    $('chapters').innerHTML = html;
    renderMain(open);
    drawThumbs();
  }
  function drawThumbs() {
    var cv = document.querySelector('.daily .thumb'), dl = cv && dailyLevel();
    if (dl) drawThumb(cv, dl, !!save.daily.done[dl.key], palette(cv.parentNode));
    // Le premier chapitre tout de suite, les suivants un par image : l'accueil s'affiche sans attendre 80 dessins.
    var secs = Array.prototype.slice.call(document.querySelectorAll('#chapters .chapter')), run = ++thumbRun;
    function one(sec) {
      var pal = palette(sec);
      sec.querySelectorAll('.lv').forEach(function (b) {
        var lv = LEVELS[+b.dataset.level];
        drawThumb(b.firstChild, lv, !!save.best[lv.id], pal);
      });
    }
    function rest(i) {
      if (run !== thumbRun || i >= secs.length) return;
      one(secs[i]); requestAnimationFrame(function () { rest(i + 1); });
    }
    if (secs.length) { one(secs[0]); requestAnimationFrame(function () { rest(1); }); }
  }
  var thumbRun = 0;
  // Le bouton principal : reprendre là où l'on en est. Dessous, le défi du jour.
  function renderMain(open) {
    var done = 0, perfect = 0; LEVELS.forEach(function (l) { if (save.best[l.id]) done++; if (starsOf(l) === 3) perfect++; });
    var html, r = save.resume, dl = dailyLevel(), ri = -1;
    if (r && r.moves && typeof r.id === 'number') ri = r.id - 1;
    function cta(attr, main, sub) { return '<button class="cta" ' + attr + '><span class="cta-main">' + main + '</span><span class="cta-sub">' + sub + '</span>' + ICON.next + '</button>'; }
    if (ri >= 0 && LEVELS[ri] && unlocked(ri)) {
      html = cta('data-level="' + ri + '"', 'Reprendre', 'Niveau ' + LEVELS[ri].id + ' · ' + plural(r.moves.length, 'coup joué', 'coups joués'));
    } else if (open >= 0) {
      html = cta('data-level="' + open + '"', done ? 'Continuer' : 'Commencer', 'Niveau ' + LEVELS[open].id + ' · ' + GROUPS[LEVELS[open].g - 1].name);
    } else if (perfect < LEVELS.length) {
      var t = 0; while (starsOf(LEVELS[t]) === 3) t++;
      html = cta('data-level="' + t + '"', 'Viser le parfait', 'Niveau ' + LEVELS[t].id + ' · ' + plural(LEVELS.length - perfect, 'niveau à parfaire', 'niveaux à parfaire'));
    } else html = '<p class="allclear">Les ' + LEVELS.length + ' niveaux sont parfaits.</p>';
    if (dl) {
      var got = save.daily.done[dl.key], st = streak();
      var state = got ? 'Réussi en ' + plural(got, 'coup', 'coups') : (r && r.id === dl.id && r.moves ? 'En cours · ' + plural(r.moves.length, 'coup joué', 'coups joués') : 'Parfait en ' + plural(dl.min, 'coup', 'coups'));
      html += '<button class="daily' + (got ? ' done' : '') + '" data-act="daily" style="--h:' + HUES[dl.g - 1] + '">' +
        '<canvas class="thumb" aria-hidden="true"></canvas>' +
        '<span class="daily-text"><span class="daily-k">Défi du jour</span><span class="daily-d">' + dl.label + '</span><span class="daily-s">' + state +
        (got ? ' <span class="stars">' + dots(E.stars(got, dl.min)) + '</span>' : '') + '</span></span>' +
        (st ? '<span class="streak" aria-label="Série de ' + plural(st, 'jour', 'jours') + '"><b>' + st + '</b>' + (st > 1 ? 'jours' : 'jour') + '</span>' : '') + '</button>';
    }
    $('home-main').innerHTML = html;
    var cv = document.querySelector('.daily .thumb');
    if (cv) drawThumb(cv, dl, !!save.daily.done[dl.key], palette(cv.parentNode));
  }
  /* Le haut de l'accueil est un petit plateau vivant : une pierre, cinq lanternes.
     Au premier lancement, c'est lui qui apprend le geste ; ensuite il s'allume tout seul. */
  var heroQuiet = true, heroTimer = 0;
  var hero = new Board($('hero-board'), {
    maxCell: 52,
    onMove: function () { hideHand(); },
    onSlide: function (ms, n) { if (!heroQuiet) Sound.slide(ms, n); },
    onBump: function () { if (!heroQuiet) { Sound.bump(); Haptic.bump(); } },
    onFx: function (kind, cell, n) { if (!heroQuiet) Sound.lamp(kind === 'on', n); },
    onImpact: function (st, kind) { if (!heroQuiet) { Sound.impact(st, kind); Haptic.impact(st); } },
    onSettle: function () { $('hero').classList.toggle('lit', E.won(hero.L, hero.state)); },
    onWin: function () {
      if (!save.first) return;
      // Premier geste réussi : on entre dans le jeu.
      $('tagline').style.opacity = 0;
      heroTimer = setTimeout(function () { save.first = false; persist(); startLevel(0); }, 900);
    }
  });
  function heroReset() {
    clearTimeout(heroTimer);
    $('home').classList.toggle('first', !!save.first);
    $('hero').classList.remove('lit');
    $('tagline').style.opacity = '';
    $('tagline').textContent = save.first ? 'Glisse vers la droite.' : 'Glisse la pierre. Allume toutes les lanternes.';
    hero.load(['@ooooo.']);
    heroQuiet = true;
    if (save.first) showHand(hero, 'R');
    else heroTimer = setTimeout(function () { if (!$('home').hidden && !hero.history.length) hero.move('R'); }, 650);
  }
  // Main fantôme : un doigt translucide refait le geste attendu, jusqu'au premier coup.
  var handEl = null;
  function showHand(board, dir) {
    hideHand();
    var L = board.L, p = board.state.stones[0], d = E.DIRS[dir], c = board.c, span = 2.4;
    var x = p % L.w, y = (p / L.w) | 0;
    handEl = document.createElement('div'); handEl.className = 'hand';
    handEl.style.setProperty('--x0', (x + d[0] * 0.2) * c + 'px'); handEl.style.setProperty('--y0', (y + d[1] * 0.2) * c + 'px');
    handEl.style.setProperty('--x1', (x + d[0] * span) * c + 'px'); handEl.style.setProperty('--y1', (y + d[1] * span) * c + 'px');
    board.el.appendChild(handEl);
  }
  function hideHand() { if (handEl) { handEl.remove(); handEl = null; } }

  function showHome() {
    game.cancel(); closeSheet(true); stopDemo(); hideHand();
    cur = -1; level = null;
    $('game').hidden = true; $('home').hidden = false;
    setHue(1);
    heroReset();
    renderHome();
    var idx = lastPlayed >= 0 ? lastPlayed : -1;
    var target = idx >= 0 ? document.querySelector('.lv[data-level="' + idx + '"]') : null;
    if (target && idx >= 5) target.scrollIntoView({ block: 'center' }); else window.scrollTo(0, 0);
  }

  /* ---------- Partie ---------- */
  var cur = -1, level = null;
  var game = new Board($('board'), {
    onMove: function () { hideHand(); clearHint(); say(''); counter(); save.stats.moves++; remember(); },
    onSlide: function (ms, cells) { Sound.slide(ms, cells); },
    onBump: function () { Sound.bump(); Haptic.bump(); },
    onFx: function (kind, cell, n) {
      if (kind === 'on') Sound.lamp(true, n); else if (kind === 'off') Sound.lamp(false, n);
      else if (kind === 'warp') Sound.warp(); else if (kind === 'crack') Sound.crack();
    },
    onImpact: function (strength, kind) { Sound.impact(strength, kind); Haptic.impact(strength); },
    onSettle: function () {
      // Pour les lecteurs d'écran : l'état du plateau après chaque geste.
      var total = game.L.lampIdx ? game.L.type.filter(function (t) { return t === E.LAMP; }).length : 0;
      announce('Coup ' + game.history.length + '. ' + plural(game.lit(), 'lanterne allumée', 'lanternes allumées') + ' sur ' + total + '.');
    },
    onWin: function () { finish(); }
  });

  // La partie en cours est enregistrée à chaque geste : on la retrouve telle quelle.
  function remember() {
    save.resume = level && game.dirs.length && !E.won(game.L, game.state) ? { id: level.id, moves: game.dirs.join('') } : null;
    persist();
  }
  function startLevel(idx) { lastPlayed = idx; play(LEVELS[idx], idx); }
  function startDaily() { var dl = dailyLevel(); if (dl) play(dl, -1); }
  function play(lv, idx) {
    closeSheet(true); clearTimeout(heroTimer); hideHand(); hero.cancel();
    cur = idx; level = lv;
    $('home').hidden = true; $('game').hidden = false;
    setHue(level.g);
    $('lvl-name').textContent = level.daily ? level.label : 'Niveau ' + level.id;
    $('lvl-group').textContent = level.daily ? 'Défi du jour' : GROUPS[level.g - 1].name;
    $('min').textContent = level.min;
    game.load(level.rows);
    var r = save.resume, back = r && r.id === level.id && r.moves;
    if (back) game.restore(r.moves);
    counter(); say(back ? 'Partie reprise où tu l’avais laissée.' : level.daily ? 'Un seul niveau aujourd’hui, le même pour tout le monde.' : GROUPS[level.g - 1].rule);
    window.scrollTo(0, 0);
    stopDemo();
    if (level.daily || back) return;
    if (level.g > 1 && !save.seen[level.g]) introduce(level.g);
    else guide();
  }
  // La main fantôme montre le premier geste du premier niveau des deux premiers chapitres.
  function guide() {
    if (level && !level.daily && level.g <= 2 && (cur % PER) === 0 && !save.best[level.id] && !game.dirs.length) showHand(game, level.sol[0]);
  }

  /* Chaque nouvel élément est présenté une fois, par une petite scène qui se joue toute seule. */
  var DEMOS = {
    2: { rows: ['@o.#.'], moves: 'R' },
    3: { rows: ['@oOo.'], moves: 'R' },
    4: { rows: ['@oxo.'], moves: 'RR' },
    5: { rows: ['@oA..', '..Ao#'], moves: 'R' },
    6: { rows: ['@fo.#'], moves: 'RL' },
    7: { rows: ['@o..#', '@.o..'], moves: 'R' },
    8: { rows: ['@Ax.#', 'A.fo.'], moves: 'RR' }
  };
  var demoTimer = 0;
  function stopDemo() { clearTimeout(demoTimer); demoTimer = 0; }
  function introduce(g) {
    var grp = GROUPS[g - 1], demo = DEMOS[g];
    openSheet('<p class="eyebrow">Chapitre ' + g + '</p><h2 id="sheet-title">' + grp.name + '</h2>' +
      '<div class="stage demo-stage"><div class="board" id="demo-board" aria-hidden="true"></div></div>' +
      '<p class="lead">' + grp.rule + '</p>' +
      '<div class="row"><button class="btn primary" data-act="close-sheet" autofocus>Compris</button></div>',
      { kind: 'intro', onClose: function () { stopDemo(); save.seen[g] = 1; persist(); guide(); } });
    var b = new Board($('demo-board'), { maxCell: 46 }), i = 0;
    function step() {
      if (!sheetOpen('intro') || !document.body.contains(b.el)) return;
      if (i === 0) b.load(demo.rows);
      if (i < demo.moves.length) { b.move(demo.moves[i]); i++; demoTimer = setTimeout(step, 1000); }
      else { i = 0; demoTimer = setTimeout(step, 1500); }
    }
    b.load(demo.rows);
    demoTimer = setTimeout(step, 650);
  }
  // Compteur de coups et étoiles encore à portée.
  function counter() {
    var n = game.history.length, st = E.stars(Math.max(n, level.min), level.min);
    document.querySelector('.score').classList.remove('won');
    $('moves').textContent = n;
    $('live-stars').innerHTML = dots(st);
    document.querySelector('[data-act=undo]').disabled = n === 0;
  }
  function say(t) { $('msg').textContent = t; }
  var hintEls = [];
  function clearHint() { hintEls.forEach(function (el) { el.remove(); }); hintEls = []; }
  // L'indice se montre : une pierre fantôme joue le prochain coup, deux fois, puis s'efface.
  function ghost(dir) {
    var L = game.L, c = game.c, ns = E.move(L, game.state, dir, true);
    if (!ns) return;
    ns.paths.forEach(function (p) {
      if (!p.steps.length) return;
      var el = document.createElement('div'); el.className = 'stone ghost';
      el.innerHTML = '<i class="shadow"></i><i class="body"></i>';
      var at = function (cell) { return 'translate(' + (cell % L.w) * c + 'px,' + ((cell / L.w) | 0) * c + 'px)'; };
      var frames = [{ transform: at(p.from), opacity: 0, offset: 0 }, { transform: at(p.from), opacity: 0.6, offset: 0.12 }], n = p.steps.length;
      p.steps.forEach(function (ev, i) {
        var o = 0.12 + 0.6 * (i + 1) / n;
        if (ev.via !== undefined) {
          frames.push({ transform: at(ev.via), opacity: 0.6, offset: o - 0.02 }, { transform: at(ev.via), opacity: 0, offset: o - 0.01 }, { transform: at(ev.to), opacity: 0.6, offset: o });
        } else frames.push({ transform: at(ev.to), opacity: 0.6, offset: o });
      });
      frames.push({ transform: at(p.steps[n - 1].to), opacity: 0, offset: 1 });
      game.el.appendChild(el); hintEls.push(el);
      if (!el.animate || calm()) { el.style.transform = at(p.steps[n - 1].to); el.style.opacity = 0.5; return; }
      el.style.opacity = 0;
      var a = el.animate(frames, { duration: 900 + 90 * n, iterations: 2, easing: 'ease-in-out' });
      a.onfinish = function () { el.remove(); };
    });
  }

  function swipe(dir) {
    if (!level || $('game').hidden || sheetOpen()) return;
    game.move(dir);
  }
  function finish() {
    var n = game.history.length, st = E.stars(n, level.min), lv = level, wasOpen = firstOpen();
    var book = lv.daily ? save.daily.done : save.best, key = lv.daily ? lv.key : lv.id;
    var prev = book[key], record = !!prev && n < prev;
    if (!prev || n < prev) book[key] = n;
    if (lv.daily && save.daily.last !== lv.key) {
      save.daily.streak = streak() + 1; save.daily.last = lv.key;
      save.daily.top = Math.max(save.daily.top || 0, save.daily.streak);
    }
    save.resume = null; persist();
    var last = lv.daily || cur === LEVELS.length - 1 || !unlocked(cur + 1);
    var finale = !lv.daily && wasOpen >= 0 && firstOpen() < 0;   // le dernier niveau manquant vient de tomber
    var extra = lv.daily ? '<br><span class="record">Série de ' + plural(streak(), 'jour', 'jours') + '</span>' : record ? '<br><span class="record">Nouveau record</span>' : '';
    var wave = game.celebrate();
    Sound.win(st); Haptic.win();
    document.querySelector('.score').classList.add('won');
    setTimeout(function () {
      if (level !== lv || !E.won(game.L, game.state)) return;
      if (finale) { showFinale(); return; }
      openSheet(
        '<div class="stars big">' + dots(st) + '</div>' +
        '<h2 id="sheet-title">' + (st === 3 ? 'Parfait' : lv.daily ? 'Défi réussi' : 'Niveau réussi') + '</h2>' +
        '<p class="lead">' + plural(n, 'coup', 'coups') + (st === 3 ? ', le minimum.' : '. Le parfait est en ' + lv.min + '.') + extra + '</p>' +
        '<div class="row"><button class="btn square" data-act="restart" aria-label="Rejouer">' + ICON.restart + '</button>' +
        '<button class="btn square" data-act="share" aria-label="Partager">' + ICON.share + '</button>' +
        '<button class="btn primary" data-act="next" autofocus>' + (last ? 'Accueil' : 'Suivant') + '</button></div>',
        { soft: true, kind: 'win', onClose: function () { game.reset(); counter(); } });
    }, calm() ? 250 : 520 + wave);
  }
  function undo() {
    if (sheetOpen()) return;
    clearHint();
    if (game.undo()) { Sound.undo(); counter(); say(''); remember(); }
  }
  function restart() {
    clearHint(); closeSheet(true);
    if (game.history.length || E.won(game.L, game.state)) { game.reset(); Sound.undo(); }
    counter(); say(''); remember();
  }
  /* Partage : un texte seul, sans lien, par la feuille de partage du téléphone ou le presse-papiers. */
  function share(btn) {
    if (!level) return;
    var n = game.history.length, st = E.stars(n, level.min);
    var text = 'Sillage · ' + (level.daily ? 'Défi du ' + level.label : 'Niveau ' + level.id) + ' · ' + plural(n, 'coup', 'coups') +
      ' (parfait : ' + level.min + ') ' + '●●●'.slice(0, st) + '○○○'.slice(0, 3 - st);
    function copied(ok) { if (btn) { btn.classList.add('ok'); btn.setAttribute('aria-label', ok ? 'Copié' : 'Partage impossible'); } announce(ok ? 'Résultat copié.' : 'Partage impossible sur cet appareil.'); }
    if (navigator.share) { navigator.share({ text: text }).catch(function () {}); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { copied(true); }, function () { copied(false); });
    else copied(false);
  }
  function announce(t) { var l = $('live'); l.textContent = ''; setTimeout(function () { l.textContent = t; }, 30); }
  /* La vraie fin : le dernier niveau manquant vient d'être réussi. */
  function showFinale() {
    var stars = 0; LEVELS.forEach(function (l) { stars += starsOf(l); });
    var left = LEVELS.length * 3 - stars;
    openSheet('<p class="eyebrow">Fin</p><h2 id="sheet-title">Tout est allumé</h2>' +
      '<div class="finale" aria-hidden="true">' + new Array(GROUPS.length + 1).join('<i></i>') + '</div>' +
      '<p class="lead">Les ' + LEVELS.length + ' niveaux sont réussis, en ' + stars + ' étoiles sur ' + LEVELS.length * 3 + '.<br>' +
      (left ? 'Il en reste ' + left + ' à gagner, et un défi nouveau chaque jour.' : 'Rien ne manque. Il reste un défi nouveau chaque jour.') + '</p>' +
      '<div class="row"><button class="btn primary" data-act="home" autofocus>Accueil</button></div>',
      { kind: 'finale', onClose: function () { game.reset(); counter(); } });
  }
  function hint() {
    if (sheetOpen()) return;
    game.cancel(); clearHint();
    var res = E.solve(game.L, game.state, 300000);
    if (!res || !res.moves) { say('Impasse. Annule un coup ou recommence.'); return; }
    var dir = res.moves[0], names = { U: 'vers le haut', D: 'vers le bas', L: 'vers la gauche', R: 'vers la droite' };
    save.stats.hints++; persist();
    say('Indice : glisse ' + names[dir] + '. Encore ' + res.moves.length + (res.moves.length > 1 ? ' coups.' : ' coup.'));
    Sound.hint(); ghost(dir);
  }
  function next() {
    closeSheet(true);
    if (level && !level.daily && cur < LEVELS.length - 1 && unlocked(cur + 1)) startLevel(cur + 1); else showHome();
  }

  /* ---------- Réglages, règles, progression ---------- */
  function sw(act, label, on, note) {
    return '<button class="set" role="switch" aria-checked="' + (on ? 'true' : 'false') + '" data-act="' + act + '"><span class="set-l">' + label +
      (note ? '<small>' + note + '</small>' : '') + '</span><i class="switch"></i></button>';
  }
  function openSettings(keep) {
    var seg = [['auto', 'Auto'], ['dark', 'Nuit'], ['light', 'Papier']].map(function (t) {
      return '<button data-act="theme" data-v="' + t[0] + '" aria-pressed="' + (save.theme === t[0]) + '">' + t[1] + '</button>';
    }).join('');
    var html = '<h2 id="sheet-title">Réglages</h2><div class="sets">' +
      sw('sound', 'Sons', save.sound) +
      sw('haptics', 'Vibrations', save.haptics, Haptic.supported === 'vibration' ? '' : 'Sur iPhone, selon la version du système') +
      sw('motion', 'Animations réduites', save.motion === 'reduced' || (save.motion === 'auto' && mqMotion.matches)) +
      '<div class="set"><span class="set-l">Thème</span><span class="seg" role="group" aria-label="Thème">' + seg + '</span></div>' +
      '<button class="set link" data-act="rules"><span class="set-l">Comment jouer</span>' + ICON.next + '</button>' +
      '<button class="set link danger" data-act="reset-ask"><span class="set-l">Effacer la progression</span></button>' +
      '</div><div class="row"><button class="btn primary" data-act="close-sheet">Fermer</button></div>';
    if (keep && sheetOpen('settings')) { var card = document.querySelector('.sheet-card'), y = card.scrollTop; $('sheet-body').innerHTML = html; card.scrollTop = y; }
    else openSheet(html, { kind: 'settings' });
  }
  function openRules() {
    var items = GROUPS.slice(0, 7).map(function (g, i) { return '<li style="--h:' + HUES[i] + '"><b>' + g.name + '</b><span>' + g.rule + '</span></li>'; }).join('');
    openSheet('<h2 id="sheet-title">Comment jouer</h2><ul class="rules">' + items + '</ul>' +
      '<p class="lead small">Moins de coups, plus d’étoiles : trois pour le minimum, deux quand tu en es proche, une au-delà.</p>' +
      '<div class="row"><button class="btn primary" data-act="close-sheet" autofocus>Fermer</button></div>', { kind: 'rules' });
  }
  function askReset() {
    openSheet('<h2 id="sheet-title">Effacer la progression</h2>' +
      '<p class="lead">Les étoiles, les défis réussis et la série seront perdus. Cette action ne peut pas être annulée.</p>' +
      '<div class="row"><button class="btn" data-act="close-sheet" autofocus>Garder</button><button class="btn danger" data-act="reset-do">Effacer</button></div>', { kind: 'reset' });
  }
  function doReset() {
    save.best = {}; save.seen = {}; save.resume = null; save.first = true;
    save.daily = { done: {}, last: '', streak: 0, top: 0 }; save.stats = { moves: 0, hints: 0 };
    persist(); lastPlayed = -1; showHome(); window.scrollTo(0, 0);
  }
  function openStats() {
    var done = 0, stars = 0, perfect = 0, bars = '';
    GROUPS.forEach(function (g, gi) {
      var got = 0, n = 0;
      LEVELS.forEach(function (l) { if (l.g !== gi + 1) return; var s = starsOf(l); n++; got += s; stars += s; if (s) done++; if (s === 3) perfect++; });
      bars += '<li style="--h:' + HUES[gi] + '"><span>' + g.name + '</span><i><b style="width:' + Math.round(100 * got / (n * 3)) + '%"></b></i><em>' + got + ' / ' + n * 3 + '</em></li>';
    });
    var days = Object.keys(save.daily.done).length;
    function tile(v, l) { return '<div class="tile-stat"><b>' + v + '</b><span>' + l + '</span></div>'; }
    openSheet('<h2 id="sheet-title">Progression</h2><div class="tiles">' +
      tile(done + '<small> / ' + LEVELS.length + '</small>', 'Niveaux réussis') + tile(stars + '<small> / ' + LEVELS.length * 3 + '</small>', 'Étoiles') +
      tile(perfect, perfect > 1 ? 'Niveaux parfaits' : 'Niveau parfait') + tile(days, days > 1 ? 'Défis du jour' : 'Défi du jour') +
      tile(streak(), 'Série en cours') + tile(save.daily.top || 0, 'Meilleure série') +
      tile(save.stats.moves, 'Coups joués') + tile(save.stats.hints, save.stats.hints > 1 ? 'Indices demandés' : 'Indice demandé') +
      '</div><ul class="bars">' + bars + '</ul>' +
      '<div class="row"><button class="btn primary" data-act="close-sheet" autofocus>Fermer</button></div>', { kind: 'stats' });
  }

  /* Changement d'écran. Quand le navigateur le permet, la miniature se transforme en plateau (et l'inverse). */
  function swap(fn, from, back) {
    if (!document.startViewTransition || calm()) { fn(); return; }
    if (from) from.style.viewTransitionName = 'board';
    var named = null;
    var t = document.startViewTransition(function () {
      if (from) from.style.viewTransitionName = '';
      fn();
      if (back) { named = back(); if (named) named.style.viewTransitionName = 'board'; }
    });
    var clean = function () { if (named) named.style.viewTransitionName = ''; };
    t.finished.then(clean, clean);
  }
  function goHome() {
    var was = level;
    swap(showHome, null, function () {
      if (!was) return null;
      return was.daily ? document.querySelector('.daily .thumb') : document.querySelector('.lv[data-level="' + (was.id - 1) + '"] .thumb');
    });
  }

  /* ---------- Entrées ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act], [data-level]'); if (!b) return;
    Sound.unlock();
    if (b.dataset.level !== undefined) { Sound.tap(); swap(function () { startLevel(+b.dataset.level); }, b.querySelector('.thumb')); return; }
    switch (b.dataset.act) {
      case 'home': goHome(); break;
      case 'undo': undo(); break;
      case 'restart': restart(); break;
      case 'hint': hint(); break;
      case 'next': swap(next); break;
      case 'daily': Sound.tap(); swap(startDaily, b.querySelector('.thumb')); break;
      case 'share': share(b); break;
      case 'settings': openSettings(); break;
      case 'close-sheet': closeSheet(); break;
      case 'sound': save.sound = !save.sound; persist(); applyFeel(); if (save.sound) Sound.tap(); openSettings(true); break;
      case 'haptics': save.haptics = !save.haptics; persist(); applyFeel(); if (save.haptics) Haptic.light(); openSettings(true); break;
      case 'motion': save.motion = calm() ? 'full' : 'reduced'; persist(); applyTheme(); openSettings(true); break;
      case 'theme': save.theme = b.dataset.v; persist(); applyTheme(); if (!$('home').hidden) drawThumbs(); openSettings(true); break;
      case 'rules': openRules(); break;
      case 'stats': openStats(); break;
      case 'reset-ask': askReset(); break;
      case 'reset-do': doReset(); break;
    }
  });

  // Glisser : n'importe où sur l'écran de jeu, le geste part dès 24 px.
  var drag = null, gameEl = $('game');
  gameEl.addEventListener('pointerdown', function (e) {
    if (e.target.closest('button')) return;
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; Sound.unlock();
  });
  gameEl.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    drag = null;
    swipe(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U'));
  });
  ['pointerup', 'pointercancel'].forEach(function (n) { gameEl.addEventListener(n, function () { drag = null; }); });
  // Le petit plateau de l'accueil se joue aussi, à l'horizontale (le défilement vertical reste libre).
  var hdrag = null, heroEl = $('hero');
  heroEl.addEventListener('pointerdown', function (e) { hdrag = { x: e.clientX, y: e.clientY, id: e.pointerId }; Sound.unlock(); });
  heroEl.addEventListener('pointermove', function (e) {
    if (!hdrag || e.pointerId !== hdrag.id) return;
    var dx = e.clientX - hdrag.x, dy = e.clientY - hdrag.y;
    if (Math.abs(dy) > 18 && Math.abs(dy) > Math.abs(dx)) { hdrag = null; return; }
    if (Math.abs(dx) < 22) return;
    hdrag = null; heroQuiet = false; clearTimeout(heroTimer);
    hero.move(dx > 0 ? 'R' : 'L');
  });
  ['pointerup', 'pointercancel'].forEach(function (n) { heroEl.addEventListener(n, function () { hdrag = null; }); });
  gameEl.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });

  var KEYS = { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R', w: 'U', s: 'D', a: 'L', d: 'R' };
  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (sheetOpen()) {
      if (k === 'Escape') { e.preventDefault(); closeSheet(); }
      else if (sheetOpen('win') && k === 'r') restart();
      return;
    }
    if (!$('home').hidden) {
      if (k === 'ArrowRight' || k === 'ArrowLeft') { Sound.unlock(); heroQuiet = false; clearTimeout(heroTimer); hero.move(KEYS[k]); }
      return;
    }
    if ($('game').hidden) return;
    if (KEYS[k]) { e.preventDefault(); Sound.unlock(); swipe(KEYS[k]); }
    else if (k === 'u' || k === 'z' || k === 'Backspace') { e.preventDefault(); undo(); }
    else if (k === 'r') restart();
    else if (k === 'h' || k === 'i') hint();
    else if (k === 'Escape') goHome();
  });

  var resizeTimer = 0;
  window.addEventListener('resize', function () {
    game.layout(); hero.layout();
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { if (!$('home').hidden) drawThumbs(); }, 150);
  });

  /* ---------- Démarrage ---------- */
  document.querySelectorAll('[data-act=home]').forEach(function (b) { b.innerHTML = ICON.back; });
  document.querySelectorAll('[data-act=settings]').forEach(function (b) { b.innerHTML = ICON.gear; });
  document.querySelectorAll('[data-act=stats]').forEach(function (b) { b.innerHTML = ICON.chart; });
  ['undo', 'restart', 'hint'].forEach(function (a) { document.querySelector('.bar [data-act=' + a + '] i').innerHTML = ICON[a]; });
  applyTheme(); applyFeel(); showHome();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
  window.__sillage = { game: game, save: save, get level() { return level; } };
})();
