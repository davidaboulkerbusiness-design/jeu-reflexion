/* Sillage : retours tactiles.
   Android et les navigateurs qui l'implémentent : navigator.vibrate.
   iPhone : Safari n'implémente pas navigator.vibrate. Depuis Safari 17.4, basculer un
   interrupteur (input type=checkbox switch) produit un léger retour tactile ; on clique donc
   un interrupteur invisible. Ce contournement n'est pas garanti par Apple et peut cesser de
   fonctionner : le jeu ne dépend jamais de lui. */
(function (root) {
  'use strict';
  var on = true, label = null;
  var canVibrate = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

  function iosTick() {
    try {
      if (!label) {
        label = document.createElement('label');
        label.setAttribute('aria-hidden', 'true');
        label.style.cssText = 'position:fixed;left:-99px;top:-99px;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden';
        var input = document.createElement('input');
        input.type = 'checkbox'; input.setAttribute('switch', ''); input.tabIndex = -1;
        label.appendChild(input);
        document.body.appendChild(label);
      }
      label.click();
    } catch (e) {}
  }
  function fire(pattern, ticks) {
    if (!on) return;
    if (canVibrate) { try { navigator.vibrate(pattern); } catch (e) {} return; }
    for (var i = 0; i < ticks; i++) setTimeout(iosTick, i * 90);
  }
  root.SillageHaptics = {
    set: function (v) { on = !!v; },
    supported: canVibrate ? 'vibration' : 'interrupteur',
    light: function () { fire(8, 1); },
    impact: function (strength) { fire(strength > 0.7 ? 18 : 10, 1); },
    bump: function () { fire([6, 40, 6], 1); },
    win: function () { fire([14, 70, 14, 70, 26], 3); }
  };
})(typeof self !== 'undefined' ? self : this);
