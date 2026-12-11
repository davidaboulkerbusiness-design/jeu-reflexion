# Sillage

Un jeu de réflexion minimaliste pour iPhone. Glisse la pierre, allume toutes les lanternes.
80 niveaux en huit chapitres, un défi nouveau chaque jour, hors ligne, sans compte, sans publicité, sans dépendance.

La mécanique est décrite dans [IDEE.md](IDEE.md). Le diagnostic et la liste des améliorations de la deuxième
version sont dans [AMBITION.md](AMBITION.md).

## Jouer

- **Au doigt** : glisse n'importe où sur l'écran, dans la direction voulue. Les gestes peuvent s'enchaîner sans attendre la fin de la glissade.
- **Au clavier** : flèches ou WASD, `U` pour annuler, `R` pour recommencer, `H` pour l'indice, `Échap` pour revenir aux niveaux.
- Trois étoiles si tu égales le nombre minimal de coups trouvé par le solveur. Les points à côté du compteur montrent les étoiles encore à portée.
- **Indice** : une pierre fantôme joue le prochain bon coup. S'il n'y a plus d'issue, le jeu le dit.
- **Défi du jour** : un niveau par date, avec une série de jours consécutifs.
- **Reprise** : la partie en cours est enregistrée à chaque geste.
- **Réglages** : sons, vibrations, animations réduites, thème auto, nuit ou papier, règles, remise à zéro.
- Tout est gardé sur l'appareil (`localStorage`). Rien n'est envoyé nulle part.

## Installer sur iPhone

Le jeu est un site statique. Il doit être servi en HTTPS pour s'installer et marcher hors ligne
(GitHub Pages convient, c'est gratuit sur un dépôt public). Ouvre l'adresse dans Safari, puis
Partager, « Sur l'écran d'accueil ».

## Développer

```bash
npm start
```

```bash
npm test
```

```bash
npm run test:e2e
```

- `npm test` : 164 tests. Le solveur prouve que les 80 niveaux et les 366 défis du jour ont une solution, vérifie chaque
  minimum et rejoue chaque solution enregistrée ; les règles du moteur, l'indice, l'absence de doublons,
  le cache hors ligne et les textes sont vérifiés aussi.
- `npm run test:e2e` : Playwright, écrans de 320, 375 et 390 px, thèmes nuit et papier. Premier lancement au doigt
  (vrais événements tactiles), niveaux joués, clavier, annuler, recommencer, indice, impasse, gestes enchaînés, reprise,
  défi du jour, réglages, progression, remise à zéro, écran de fin, les 80 plateaux à chaque largeur,
  cibles tactiles de 44 px, paysage, tablette et hors ligne.
- `npm run generate` : régénère `levels.js` et `daily.js` (le résultat dépend du temps de calcul ; les fichiers versionnés font foi).
- `npm run icons` : régénère les icônes PNG à partir de `icons/icon.svg`.

## Fichiers

| Fichier | Rôle |
|---|---|
| `engine.js` | Règles du jeu et solveur, partagés par le navigateur et Node |
| `levels.js` | Les 80 niveaux, leur minimum et leur solution |
| `daily.js` | Les 366 défis du jour |
| `app.js`, `style.css`, `index.html` | Interface, plateau, écrans, réglages |
| `fx.js` | Canevas d'effets : sillage, étincelles, poussière, braises |
| `audio.js` | Sons synthétisés (Web Audio), aucun fichier sonore |
| `haptics.js` | Retours tactiles, quand l'appareil les permet |
| `sw.js`, `manifest.webmanifest`, `icons/` | Installation et hors ligne |
| `tools/generate.js`, `tools/icons.js` | Générateur de niveaux, production des icônes |
| `test/` | Tests du solveur et essai de bout en bout |
