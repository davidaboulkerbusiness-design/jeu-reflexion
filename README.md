# Sillage

Un jeu de réflexion minimaliste pour iPhone. Glisse la pierre, allume toutes les lampes.
40 niveaux, hors ligne, sans compte, sans publicité, sans dépendance.

La mécanique est décrite dans [IDEE.md](IDEE.md).

## Jouer

- **Au doigt** : glisse n'importe où sur l'écran, dans la direction voulue.
- **Au clavier** : flèches ou WASD, `U` pour annuler, `R` pour recommencer, `H` pour l'indice, `Échap` pour revenir aux niveaux.
- Trois étoiles si tu égales le nombre minimal de coups trouvé par le solveur. Les points à côté du compteur montrent les étoiles encore à portée.
- La progression, le son et le thème sont gardés sur l'appareil (`localStorage`).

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

- `npm test` : 94 tests. Le solveur prouve que les 40 niveaux ont une solution et vérifie chaque minimum ;
  une recherche exhaustive indépendante confirme qu'aucune solution plus courte n'existe (niveaux de 9 coups ou moins) ;
  les règles du moteur, l'indice, le cache hors ligne et les textes sont vérifiés aussi.
- `npm run test:e2e` : Playwright, écran de 390 px. Joue les 5 premiers niveaux en glissant, un niveau au clavier,
  un niveau avec de vrais événements tactiles, puis vérifie annuler, recommencer, indice, impasse, étoiles,
  sauvegarde, mode sombre, dernier niveau, petit écran (375 x 667) et hors ligne.
- `npm run generate` : régénère `levels.js` (le résultat dépend du temps de calcul ; le fichier versionné fait foi).

## Fichiers

| Fichier | Rôle |
|---|---|
| `engine.js` | Règles du jeu et solveur, partagés par le navigateur et Node |
| `levels.js` | Les 40 niveaux, leur minimum et leur solution |
| `app.js`, `style.css`, `index.html` | Interface, animations, sons, thèmes |
| `sw.js`, `manifest.webmanifest`, `icons/` | Installation et hors ligne |
| `tools/generate.js` | Générateur de niveaux |
| `test/` | Tests du solveur et essai de bout en bout |
