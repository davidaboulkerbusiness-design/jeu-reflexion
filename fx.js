/* Sillage : effets dessinés (le sillage de la pierre, étincelles, braises).
   Un seul canevas par plateau, posé entre les cases et les pierres.
   La boucle d'animation ne tourne que tant qu'il reste quelque chose à dessiner. */
(function (root) {
  'use strict';

  function FX() {
    this.cv = document.createElement('canvas');
    this.cv.className = 'fx';
    this.cv.setAttribute('aria-hidden', 'true');
    this.ctx = this.cv.getContext('2d');
    this.trails = []; this.parts = []; this.rings = [];
    this.raf = 0; this.enabled = true; this.c = 60; this.m = 60;
    this.rgb = '255,190,90'; this.light = false;
    this.tick = this.tick.bind(this);
  }

  // Pose le canevas dans le plateau et l'ajuste à sa taille.
  FX.prototype.attach = function (boardEl, c, w, h) {
    if (this.cv.parentNode !== boardEl) boardEl.appendChild(this.cv);
    var dpr = Math.min(root.devicePixelRatio || 1, 2.5), m = Math.round(c * 0.9);
    this.c = c; this.m = m; this.dpr = dpr;
    var W = w * c + 2 * m, H = h * c + 2 * m;
    this.cv.width = Math.round(W * dpr); this.cv.height = Math.round(H * dpr);
    this.cv.style.width = W + 'px'; this.cv.style.height = H + 'px';
    this.cv.style.left = -m + 'px'; this.cv.style.top = -m + 'px';
    this.W = W; this.H = H;
    this.theme();
  };
  FX.prototype.theme = function () {
    var cs = getComputedStyle(document.documentElement);
    this.rgb = (cs.getPropertyValue('--trail') || '255,190,90').trim();
    this.light = document.documentElement.dataset.theme === 'light';
  };
  FX.prototype.clear = function () {
    this.trails = []; this.parts = []; this.rings = [];
    if (this.ctx && this.W) { this.ctx.setTransform(1, 0, 0, 1, 0, 0); this.ctx.clearRect(0, 0, this.cv.width, this.cv.height); }
  };
  FX.prototype.px = function (v) { return (v + 0.5) * this.c + this.m; };
  FX.prototype.kick = function () { if (!this.raf && this.enabled) this.raf = requestAnimationFrame(this.tick); };

  /* Le sillage : la pierre dépose des points, chacun s'efface en 0,9 s. */
  FX.prototype.trailStart = function () { var t = { pts: [], life: 900 }; this.trails.push(t); return t; };
  FX.prototype.trailPoint = function (t, x, y) {
    if (!this.enabled) return;
    var p = t.pts, last = p[p.length - 1], X = this.px(x), Y = this.px(y);
    if (last && Math.abs(last.x - X) + Math.abs(last.y - Y) < 1.5) return;
    p.push({ x: X, y: Y, t: performance.now() });
    this.kick();
  };

  /* Particules. */
  FX.prototype.emit = function (x, y, n, o) {
    if (!this.enabled) return;
    var X = this.px(x), Y = this.px(y), c = this.c;
    for (var i = 0; i < n; i++) {
      var a = (o.angle === undefined ? Math.random() * Math.PI * 2 : o.angle + (Math.random() - 0.5) * (o.spread || 1));
      var sp = (o.speed || 1) * c * (0.5 + Math.random());
      this.parts.push({
        x: X + Math.cos(a) * c * (o.r0 || 0.1), y: Y + Math.sin(a) * c * (o.r0 || 0.1),
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp + (o.lift || 0) * c,
        g: (o.gravity || 0) * c, drag: o.drag === undefined ? 3 : o.drag,
        life: (o.life || 600) * (0.6 + Math.random() * 0.7), age: 0,
        size: (o.size || 0.045) * c * (0.6 + Math.random() * 0.8), rgb: o.rgb || this.rgb, a: o.alpha || 1
      });
    }
    this.kick();
  };
  FX.prototype.ring = function (x, y, o) {
    if (!this.enabled) return;
    o = o || {};
    this.rings.push({ x: this.px(x), y: this.px(y), age: 0, life: o.life || 520, r0: (o.r0 || 0.2) * this.c, r1: (o.r1 || 0.95) * this.c, rgb: o.rgb || this.rgb, w: (o.w || 0.05) * this.c });
    this.kick();
  };
  // Effets nommés, appelés par le plateau.
  FX.prototype.spark = function (x, y) {
    this.emit(x, y, 9, { speed: 1.7, life: 520, size: 0.05, r0: 0.2 });
  };
  FX.prototype.puff = function (x, y) {
    this.emit(x, y, 5, { speed: 0.5, life: 520, size: 0.06, lift: -0.5, drag: 2, rgb: this.light ? '90,80,60' : '190,200,230', alpha: 0.45 });
  };
  FX.prototype.dust = function (x, y, dx, dy, strength) {
    var back = Math.atan2(-dy, -dx);
    this.emit(x + dx * 0.34, y + dy * 0.34, Math.round(5 + 5 * strength), { angle: back, spread: 2.5, speed: 0.9 + strength, life: 380, size: 0.036, r0: 0.05, rgb: this.light ? '110,95,70' : '225,228,245', alpha: 0.6 });
  };
  FX.prototype.shards = function (x, y) {
    this.emit(x, y, 11, { speed: 1.5, life: 560, size: 0.05, gravity: 3.2, drag: 1.5, rgb: this.light ? '120,140,180' : '225,240,255', alpha: 0.9 });
  };
  FX.prototype.warp = function (x, y, rgb) {
    this.ring(x, y, { r0: 0.5, r1: 0.1, life: 300, rgb: rgb, w: 0.07 });
  };
  FX.prototype.unwarp = function (x, y, rgb) {
    this.ring(x, y, { r0: 0.1, r1: 0.8, life: 420, rgb: rgb, w: 0.07 });
    this.emit(x, y, 7, { speed: 1.2, life: 420, size: 0.04, rgb: rgb });
  };
  FX.prototype.embers = function (x, y, n) {
    this.emit(x, y, n || 7, { speed: 1.3, life: 1250, size: 0.05, lift: -1.7, gravity: -0.5, drag: 1.4, r0: 0.15 });
    this.ring(x, y, { r1: 1.5, life: 800 });
  };

  FX.prototype.tick = function (now) {
    this.raf = 0;
    var ctx = this.ctx, dpr = this.dpr, dt = Math.min(40, now - (this.last || now));
    this.last = now;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, this.W, this.H);
    ctx.globalCompositeOperation = this.light ? 'source-over' : 'lighter';
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    var alive = false, i, j;

    for (i = this.trails.length - 1; i >= 0; i--) {
      var tr = this.trails[i], p = tr.pts;
      while (p.length && now - p[0].t > tr.life) p.shift();
      if (!p.length) { if (tr.done) this.trails.splice(i, 1); else alive = alive || false; continue; }
      alive = true;
      // Tronçons bout à bout, sans recouvrement : pas de surbrillance aux jonctions.
      ctx.lineCap = 'butt';
      for (j = 1; j < p.length; j++) {
        var k = 1 - (now - p[j].t) / tr.life;
        if (k <= 0) continue;
        ctx.strokeStyle = 'rgba(' + this.rgb + ',' + ((this.light ? 0.42 : 0.5) * k * k).toFixed(3) + ')';
        ctx.lineWidth = this.c * (0.05 + 0.2 * k);
        ctx.beginPath(); ctx.moveTo(p[j - 1].x, p[j - 1].y); ctx.lineTo(p[j].x, p[j].y); ctx.stroke();
      }
      ctx.lineCap = 'round';
    }
    for (i = this.rings.length - 1; i >= 0; i--) {
      var r = this.rings[i]; r.age += dt;
      var u = r.age / r.life;
      if (u >= 1) { this.rings.splice(i, 1); continue; }
      alive = true;
      var e = 1 - Math.pow(1 - u, 2.2);
      ctx.strokeStyle = 'rgba(' + r.rgb + ',' + ((this.light ? 0.4 : 0.6) * (1 - u)).toFixed(3) + ')';
      ctx.lineWidth = r.w * (1 - u * 0.6);
      ctx.beginPath(); ctx.arc(r.x, r.y, Math.max(0.5, r.r0 + (r.r1 - r.r0) * e), 0, 6.2832); ctx.stroke();
    }
    var s = dt / 1000;
    for (i = this.parts.length - 1; i >= 0; i--) {
      var q = this.parts[i]; q.age += dt;
      var v = q.age / q.life;
      if (v >= 1) { this.parts.splice(i, 1); continue; }
      alive = true;
      var damp = Math.max(0, 1 - q.drag * s);
      q.vx *= damp; q.vy = q.vy * damp + q.g * s;
      q.x += q.vx * s; q.y += q.vy * s;
      ctx.fillStyle = 'rgba(' + q.rgb + ',' + (q.a * (1 - v) * (1 - v)).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(q.x, q.y, q.size * (1 - v * 0.5), 0, 6.2832); ctx.fill();
    }
    if (alive) this.raf = requestAnimationFrame(this.tick); else this.last = 0;
  };

  root.SillageFX = FX;
})(typeof self !== 'undefined' ? self : this);
