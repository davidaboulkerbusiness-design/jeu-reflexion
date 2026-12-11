# Ambition : de « ça marche » à « c'est incroyable »

Ce document fixe le cap de la deuxième version de Sillage. Il contient un diagnostic honnête
de la première version, puis la liste classée des améliorations, puis le journal de ce qui a été fait.

## 1. Ce qui fait la qualité des meilleurs jeux de réflexion minimalistes

### Ce que j'ai pu vérifier à une source

Je n'ai pas pu jouer moi-même aux jeux primés : je ne cite donc que ce que disent des pages publiques,
consultées par recherche le 11 décembre 2026.

- **Des commandes qu'on découvre sans lire.** Les pages d'Apple sur les Apple Design Awards mettent
  en avant, pour des jeux récompensés, des commandes par glissement assez évidentes pour qu'on se
  concentre sur le jeu plutôt que sur des instructions (catégories Interaction et Inclusivité, pages
  [2024](https://developer.apple.com/design/awards/2024), [2025](https://developer.apple.com/design/awards/2025/)
  et [palmarès 2023](https://www.pocketgamer.biz/apples-design-awards-winners-2023/)).
- **Des cibles tactiles d'au moins 44 x 44 points.** C'est la recommandation des
  [conseils de design d'Apple](https://developer.apple.com/design/tips).
- **Des retours tactiles courts, liés à un événement précis, et désactivables.** La page
  [Playing haptics](https://developer.apple.com/design/human-interface-guidelines/playing-haptics)
  demande qu'on puisse les couper et que le jeu reste agréable sans eux.
- **Le mouvement ne doit jamais être le seul porteur d'une information**, parce que tout le monde ne
  peut pas ou ne veut pas le percevoir : page
  [Motion](https://developer.apple.com/design/human-interface-guidelines/motion).
- **Sur le web, les retours tactiles sont fragiles sur iPhone.** Safari n'implémente pas
  `navigator.vibrate` ; un contournement par interrupteur caché existe depuis Safari 17.4
  ([note WebKit](https://lists.webkit.org/pipermail/webkit-changes/2023-December/294748.html)),
  mais une source isolée affirme qu'il a été retiré dans une version récente d'iOS. Je n'ai pas pu
  le confirmer : c'est à vérifier sur un vrai iPhone.
- **Les transitions entre écrans** sont possibles nativement dans Safari depuis la version 18
  ([notes WebKit](https://webkit.org/blog/15865/webkit-features-in-safari-18/)).

### Ce qui relève de mon jugement de concepteur

Le reste de cette analyse est mon appréciation, pas un fait sourcé. Un excellent jeu de ce genre me
semble réunir six qualités :

1. **Une identité visuelle reconnaissable en une image.** Une palette, une lumière, une forme qui
   n'appartiennent qu'à lui.
2. **Le plaisir du geste avant le plaisir de l'énigme.** Le simple fait de déplacer la pièce doit
   être agréable : inertie, impact, son, trace.
3. **Un enseignement invisible.** Chaque idée nouvelle est présentée seule, dans un niveau minuscule,
   avant d'être combinée.
4. **Des niveaux qui ont l'air dessinés**, pas tirés au hasard, et une difficulté qui monte sans trou
   ni mur.
5. **Des raisons de revenir** : un défi quotidien, une progression lisible, un objectif de perfection.
6. **Des finitions** : reprise exacte de la partie, réglages, accessibilité, fluidité constante.

## 2. Diagnostic honnête de la première version

| Critère | Première version | Verdict |
|---|---|---|
| Identité visuelle | Carrés beiges, police système, aucun parti pris. Le jeu s'appelle Sillage et aucun sillage n'est visible. | Générique |
| Plaisir du geste | La pierre glisse à vitesse lissée, s'arrête sans impact, bips sinusoïdaux. | Fonctionnel, sans sensation |
| Dix premières secondes | Une grille de 40 boutons numérotés. | Aucun effet |
| Enseignement | Une phrase de règle par groupe, une flèche au niveau 1. | Minimal |
| Niveaux | 40 grilles tirées au hasard puis filtrées. Résolubles, mais sans dessin, et chaque idée nouvelle arrive dans un niveau de 5 coups. | Juste, pas beau |
| Motivation | Des étoiles. Rien qui donne envie de revenir demain. | Faible |
| Victoire | Une carte blanche, trois points. | Plate |
| Transitions | Les écrans se remplacent sans transition. | Absent |
| Retours tactiles | Aucun. | Absent |
| Reprise | Quitter l'app en cours de niveau perd la position. | Manque |
| Réglages | Deux boutons (son, thème). | Minimal |
| Accessibilité | Libellés présents, mais portails distingués par la seule couleur, aucune annonce vocale du jeu. | Insuffisant |
| Performance | Bonne, jamais mesurée. | Non prouvé |

Conclusion : la première version est un prototype propre. Rien n'y est faux, rien n'y est mémorable.

## 3. Les 22 améliorations, classées par impact

| Rang | Amélioration | Pourquoi elle compte |
|---|---|---|
| 1 | **Direction artistique repensée** : une nuit bleue, des lanternes ambrées qui éclairent vraiment, une pierre de nacre ; un thème clair « papier » ; typographie arrondie ; une teinte par chapitre. | C'est ce qu'on voit à la première seconde. |
| 2 | **Le sillage visible** : la pierre laisse une traînée lumineuse qui s'efface, les lanternes jettent des étincelles. | Le jeu tient enfin la promesse de son nom. |
| 3 | **La sensation de la pierre** : élan, étirement, choc, rebond, secousse du plateau, gestes mis en file. | Le plaisir du geste avant celui de l'énigme. |
| 4 | **Un paysage sonore** : notes pincées qui montent la gamme à chaque lanterne, souffle de glisse, chocs, verre, portails, réverbération. | Le son fait la moitié de la sensation. |
| 5 | **Un écran d'accueil vivant et jouable** : le premier lancement est déjà un geste, pas un menu. | Les dix premières secondes. |
| 6 | **Une première utilisation guidée** : main fantôme, niveau d'introduction dessiné à la main pour chaque idée, carte de présentation de chaque élément nouveau. | Apprendre sans lire. |
| 7 | **Un contenu plus riche et plus juste** : 80 niveaux, grilles symétriques, aucun élément décoratif inutile, solutions qui exigent d'éteindre pour mieux rallumer, tri par difficulté mesurée. | Des niveaux qui ont l'air dessinés. |
| 8 | **Le défi du jour** : un niveau par jour, le même pour tout le monde, avec une série de jours consécutifs. | Une raison de revenir demain. |
| 9 | **Un sélecteur en miniatures** : chaque niveau montre son vrai plateau, qui s'allume une fois réussi. | La progression devient un paysage. |
| 10 | **Un vrai moment de victoire** : vague de lumière, braises, étoiles, mention « Parfait ». | La récompense doit se sentir. |
| 11 | **Des transitions entre écrans** : la miniature devient le plateau. | La continuité fait la qualité perçue. |
| 12 | **Un indice fantôme** : une pierre fantôme joue le prochain coup au lieu d'une flèche. | L'aide montre, elle ne dit pas. |
| 13 | **Des retours tactiles** : vibration brève aux chocs et à la victoire, désactivable. | La main sent ce que l'œil voit. |
| 14 | **La reprise exacte** : on retrouve le niveau en cours, coup pour coup, même après fermeture. | iOS ferme souvent les apps web. |
| 15 | **Des réglages complets** : son, vibrations, thème, animations réduites, remise à zéro, règles du jeu. | Le contrôle rassure. |
| 16 | **Des statistiques** : étoiles par chapitre, niveaux parfaits, coups joués, série. | Voir le chemin parcouru. |
| 17 | **Le partage du résultat** : un texte sobre, sans lien inventé. | Faire connaître sans tricher. |
| 18 | **L'accessibilité** : annonces vocales des coups, formes distinctes pour les portails, contrastes mesurés, cibles de 44 points, mouvement réduit respecté. | Un jeu pour tout le monde. |
| 19 | **La performance prouvée** : ouverture mesurée, animations limitées aux transformations, cadence mesurée. | La fluidité n'est pas négociable. |
| 20 | **Icône et installation** : une icône à l'image du jeu, un manifeste complet. | L'app commence sur l'écran d'accueil du téléphone. |
| 21 | **Toutes les tailles d'écran** : 320 px, paysage, tablette. | Aucun écran oublié. |
| 22 | **Une vraie fin** : un écran de conclusion quand les 80 niveaux sont réussis. | Un jeu fini mérite une fin. |

## 4. Journal

Chaque amélioration fait l'objet d'un commit. Le bilan final est en bas de ce fichier.
