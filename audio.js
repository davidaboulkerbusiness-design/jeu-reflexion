/* Sillage : paysage sonore, entièrement synthétisé (aucun fichier audio).
   Chaque lanterne allumée joue la note suivante d'une gamme pentatonique : résoudre un niveau,
   c'est monter la gamme. Le reste (souffle, chocs, verre, portails) reste discret. */
(function (root) {
  'use strict';
  var ctx = null, master = null, wet = null, noise = null, on = true;
  var PENTA = [0, 2, 4, 7, 9];
  var BASE = 293.66; // ré 4

  function note(i) { return BASE * Math.pow(2, (Math.floor(i / 5) * 12 + PENTA[i % 5]) / 12); }

  function init() {
    if (ctx) return ctx;
    var C = root.AudioContext || root.webkitAudioContext;
    if (!C) return null;
    try { ctx = new C(); } catch (e) { return null; }
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.2;
    master = ctx.createGain(); master.gain.value = 0.55;
    master.connect(comp); comp.connect(ctx.destination);
    // Réverbération : une réponse impulsionnelle fabriquée à partir de bruit qui s'éteint.
    var len = Math.floor(ctx.sampleRate * 1.7), buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    var conv = ctx.createConvolver(); conv.buffer = buf;
    wet = ctx.createGain(); wet.gain.value = 0.5;
    wet.connect(conv); conv.connect(master);
    // Une seconde de bruit blanc, réutilisée pour le souffle et les éclats.
    var nlen = ctx.sampleRate, nb = ctx.createBuffer(1, nlen, ctx.sampleRate), nd = nb.getChannelData(0);
    for (var j = 0; j < nlen; j++) nd[j] = Math.random() * 2 - 1;
    noise = nb;
    return ctx;
  }
  function ready() {
    if (!on) return null;
    var c = init();
    if (!c) return null;
    if (c.state !== 'running') { try { c.resume(); } catch (e) {} }
    return c;
  }
  // Une voix : oscillateur, enveloppe percussive, envoi optionnel vers la réverbération.
  function voice(o) {
    var c = ready(); if (!c) return;
    var t = c.currentTime + (o.at || 0), osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + (o.glide || o.dur));
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.vol, t + (o.attack || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    osc.connect(g);
    var out = g;
    if (o.lp) { var f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; g.connect(f); out = f; }
    out.connect(master);
    if (o.wet) { var s = c.createGain(); s.gain.value = o.wet; out.connect(s); s.connect(wet); }
    osc.start(t); osc.stop(t + o.dur + 0.05);
  }
  function burst(o) {
    var c = ready(); if (!c) return;
    var t = c.currentTime + (o.at || 0), src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = noise; src.loop = true;
    f.type = o.type || 'bandpass'; f.Q.value = o.q || 0.9;
    f.frequency.setValueAtTime(o.f, t);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + o.dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.vol, t + (o.attack || 0.004));
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
    src.connect(f); f.connect(g); g.connect(master);
    if (o.wet) { var s = c.createGain(); s.gain.value = o.wet; g.connect(s); s.connect(wet); }
    src.start(t, Math.random() * 0.5); src.stop(t + o.dur + 0.05);
  }
  function pluck(i, vol, at) {
    var f = note(i);
    voice({ f: f, vol: vol, dur: 0.75, wet: 0.5, at: at, lp: 4200 });
    voice({ f: f * 2, vol: vol * 0.28, dur: 0.32, type: 'triangle', at: at, wet: 0.3 });
    voice({ f: f * 3.01, vol: vol * 0.08, dur: 0.14, at: at });
  }

  var api = {
    set: function (v) { on = !!v; },
    unlock: function () { ready(); },
    // n : nombre de lanternes allumées après la bascule.
    lamp: function (lit, n) {
      if (lit) pluck(Math.max(0, n - 1) % 15, 0.2);
      else {
        voice({ f: note(Math.max(0, n) % 15) * 0.5, to: note(Math.max(0, n) % 15) * 0.42, vol: 0.13, dur: 0.22, type: 'triangle', lp: 900, wet: 0.2 });
      }
    },
    // Souffle de la glissade : d'autant plus présent que la course est longue.
    slide: function (ms, cells) {
      var d = Math.max(0.09, ms / 1000 - 0.2), k = Math.min(1, cells / 4);
      burst({ f: 520, to: 1500 + 500 * k, vol: 0.022 + 0.03 * k, dur: d, attack: d * 0.45, q: 0.7 });
    },
    impact: function (strength, kind) {
      if (kind === 'anchor') {
        voice({ f: 330, to: 196, vol: 0.14, dur: 0.16, type: 'triangle', lp: 1400, wet: 0.25 });
        voice({ f: 1320, vol: 0.03, dur: 0.05 });
        return;
      }
      voice({ f: 150 + 30 * strength, to: 52, vol: 0.2 + 0.22 * strength, dur: 0.14, glide: 0.1, wet: 0.12 });
      burst({ f: 1800, vol: 0.05 * strength, dur: 0.03, type: 'highpass' });
    },
    bump: function () { voice({ f: 96, to: 58, vol: 0.2, dur: 0.1, type: 'triangle' }); },
    warp: function () {
      voice({ f: 392, to: 880, vol: 0.07, dur: 0.3, glide: 0.2, wet: 0.8 });
      voice({ f: 587, to: 1319, vol: 0.045, dur: 0.34, glide: 0.24, wet: 0.8, at: 0.03 });
    },
    crack: function () {
      burst({ f: 4200, vol: 0.13, dur: 0.07, type: 'highpass', wet: 0.3 });
      for (var i = 0; i < 3; i++) voice({ f: 2600 + Math.random() * 2600, vol: 0.035, dur: 0.06 + Math.random() * 0.05, at: 0.015 * i + Math.random() * 0.02, wet: 0.5 });
    },
    undo: function () { voice({ f: 494, to: 311, vol: 0.09, dur: 0.14, lp: 1800, wet: 0.2 }); },
    tap: function () { voice({ f: 880, vol: 0.045, dur: 0.05, type: 'triangle' }); },
    open: function () { voice({ f: 587, to: 784, vol: 0.05, dur: 0.14, wet: 0.3 }); },
    hint: function () { pluck(7, 0.1); pluck(9, 0.08, 0.11); },
    // Victoire : un arpège d'autant plus long qu'il y a d'étoiles.
    win: function (stars) {
      var seq = stars >= 3 ? [0, 2, 4, 5, 7, 9, 10] : stars === 2 ? [0, 2, 4, 5, 7] : [0, 2, 4];
      seq.forEach(function (n, i) { pluck(n, 0.17, 0.085 * i); });
      if (stars >= 3) {
        var at = 0.085 * seq.length + 0.04;
        [5, 7, 9, 12].forEach(function (n) { voice({ f: note(n), vol: 0.07, dur: 1.5, attack: 0.03, at: at, wet: 0.9 }); });
      }
    },
    note: note
  };
  root.SillageSound = api;
})(typeof self !== 'undefined' ? self : this);
