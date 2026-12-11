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

| N° | Amélioration | État | Commit |
|---|---|---|---|
| 1 | Direction artistique (nuit et papier, teinte par chapitre) | Faite | `1. Direction artistique` |
| 2 | Sillage visible derrière la pierre | Fait | `2. Sillage` |
| 3 | Sensation de la pierre (élan, étirement, rebond, gestes enchaînés) | Faite | `3. Sensation de la pierre` |
| 4 | Paysage sonore synthétisé | Fait, jamais écouté (voir plus bas) | `4. Son` |
| 5 | Accueil vivant et jouable | Fait | commit commun avec le 9 |
| 6 | Première utilisation guidée | Faite | `6. Première utilisation guidée` |
| 7 | Contenu : 80 niveaux, 366 défis | Fait | `7. Contenu` |
| 8 | Défi du jour et série | Fait | commit commun 8, 14, 17, 22 |
| 9 | Sélecteur en miniatures | Fait | commit commun avec le 5 |
| 10 | Moment de victoire | Fait | `10. Moment de victoire` |
| 11 | Transitions entre écrans | Faites | commit commun avec le 18 |
| 12 | Indice fantôme | Fait | `12. Indice fantôme` |
| 13 | Retours tactiles | Faits, non vérifiés sur iPhone | `13. Retours tactiles` |
| 14 | Reprise exacte | Faite | commit commun 8, 14, 17, 22 |
| 15 | Réglages complets | Faits | commit commun avec le 16 |
| 16 | Statistiques | Faites | commit commun avec le 15 |
| 17 | Partage | Fait (texte seul, sans lien) | commit commun 8, 14, 17, 22 |
| 18 | Accessibilité | Faite en partie (voir plus bas) | commit commun avec le 11 |
| 19 | Performance | Mesurée et allégée | `19. Performance` |
| 20 | Icône et installation | Faites | `20. Icône et installation` |
| 21 | Toutes tailles d'écran | Faites | `21. Toutes les tailles d'écran` |
| 22 | Vraie fin | Faite | commit commun 8, 14, 17, 22 |

Écart avec la consigne : plusieurs améliorations qui touchaient les mêmes lignes de code partagent un commit,
au lieu d'un commit chacune. Elles sont nommées dans le titre du commit.

## 5. Bilan

### Ce qui a été vérifié, et comment

- **Niveaux** : `npm test`, 164 tests réussis. Chaque niveau et chaque défi du jour est résolu par le solveur,
  son minimum est recalculé et sa solution enregistrée est rejouée.
- **Parcours complet** : `npm run test:e2e`, toutes les étapes réussies, dans Chromium sans écran piloté par Playwright,
  à 320, 375 et 390 px, dans les deux thèmes. Les 80 plateaux sont chargés à chaque largeur et tiennent à l'écran,
  avec des cases d'au moins 36 px. Tous les boutons visibles mesurent au moins 44 px.
- **Captures** : toutes relues, corrections faites au fil de l'eau (feuille coupée par un canevas qui élargissait la page,
  numéros qui touchaient les étoiles à 320 px, listes décalées, progression trop haute sur petit écran, plateau minuscule
  à l'horizontale, main fantôme absente après une carte de présentation).
- **Contrastes** : calculés sur les couleurs de texte. Après correction, le texte le plus discret atteint au moins 4,5
  sur le fond dans les deux thèmes ; sur les cartes du thème nuit il descend à environ 3,8 selon la teinte du chapitre.
- **Performance** : mesurée dans Chromium sans écran, pas sur un téléphone. Premier affichage à 36 ms depuis un serveur local.
  Pendant douze glissades du niveau 80 : 16,7 ms par image en moyenne et aucune image au-delà de 20 ms ; avec un processeur
  ralenti quatre fois, environ 20 ms en moyenne. Le poids total des fichiers du jeu est d'environ 140 ko, sans compression.

### Ce que je n'ai pas pu vérifier, et que je signale

- **Aucun essai sur un vrai iPhone.** Tout ce qui suit en découle.
- **Sons** : le code s'exécute sans erreur, mais je n'ai aucun moyen d'écouter le résultat. Le mixage est à juger à l'oreille.
  Le comportement avec le bouton silencieux de l'iPhone n'est pas vérifié.
- **Retours tactiles** : sur iPhone ils reposent sur une astuce (un interrupteur caché) dont le fonctionnement dépend de la
  version du système. Une source isolée dit qu'elle ne marche plus dans une version récente ; je n'ai pas pu le confirmer.
  Le réglage l'indique dans l'app quand l'appareil n'a pas de vibreur accessible.
- **Police arrondie** (`ui-rounded`) : demandée en premier, avec repli sur la police du système. Je n'ai pas vérifié
  à une source qu'elle s'applique dans Safari ; les captures montrent le repli de Chromium.
- **Transitions miniature vers plateau** : vues dans Chromium. Les notes de WebKit annoncent l'API dans Safari 18,
  je ne l'ai pas vue tourner dans Safari. Sans elle, un fondu simple prend le relais.
- **Partage** : la feuille de partage du téléphone n'a pas pu être ouverte en test ; seul le repli par presse-papiers est codé de la même façon.
- **Lecteur d'écran** : les boutons sont nommés et l'état du plateau est annoncé après chaque geste, mais je n'ai pas
  essayé VoiceOver. Avec VoiceOver actif, les glissements sont interceptés par le système : le jeu se joue alors au clavier.
- **Encoche, zone du bas, mode installé** : les marges de sécurité sont prévues en CSS, non vues sur un appareil.
- **Défi du jour** : il dépend de la date de l'appareil ; changer la date change le défi et peut fausser la série.

### Ce qui n'a pas été fait

- Pas de musique d'ambiance, seulement des sons d'action.
- Pas de synchronisation entre appareils (ce serait un compte, exclu par les règles).
- L'accessibilité au lecteur d'écran reste partielle : le plateau n'est pas décrit case par case.
