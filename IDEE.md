# Sillage : l'idée

## La mécanique, en dix secondes

Tu glisses le doigt. La pierre file tout droit jusqu'à buter contre un obstacle.
Chaque lanterne qu'elle traverse **bascule** : éteinte, elle s'allume ; allumée, elle s'éteint.
Le niveau est gagné quand toutes les lanternes brillent.

C'est tout. Il n'y a qu'un geste (haut, bas, gauche, droite) et qu'un but.

## Pourquoi ça devient difficile

Deux contraintes simples se gênent l'une l'autre :

- **On ne choisit pas où l'on s'arrête.** La pierre glisse jusqu'au prochain obstacle, donc
  certains endroits ne sont accessibles qu'en arrivant du bon côté.
- **Chaque passage laisse une trace.** Repasser sur une lanterne l'éteint. Le chemin le plus court
  vers une lanterne défait souvent le travail déjà fait, et il faut penser en parité :
  chaque lanterne doit être traversée un nombre impair de fois (ou pair, si elle brillait déjà).

Le joueur ne déplace donc pas une pierre, il dessine un sillage, et c'est le sillage qui compte.
Ce n'est ni un jeu de caisses à pousser, ni un jeu de pièces qui tombent, ni un jeu de fusion de nombres.

## Les huit idées, une par chapitre de dix niveaux

Le premier niveau des chapitres 1 à 7 est dessiné à la main pour montrer l'idée en un ou deux gestes.

| Chapitre | Niveaux | Idée nouvelle | Coups minimaux |
|---|---|---|---|
| 1. Allumer | 1 à 10 | Glisser, allumer au passage | 1 à 5 |
| 2. Murs | 11 à 20 | Des murs pour s'arrêter ; il faut repasser sur des lanternes | 2 à 10 |
| 3. Braises | 21 à 30 | Des lanternes déjà allumées, à éviter ou à traverser deux fois | 4 à 11 |
| 4. Ancres | 31 à 40 | Une case qui arrête toujours la pierre | 4 à 12 |
| 5. Portails | 41 à 50 | La pierre entre par un portail, ressort par son jumeau, sans ralentir | 1 à 12 |
| 6. Verre | 51 à 60 | Une case qui ne supporte qu'un passage, puis devient un trou | 2 à 13 |
| 7. Duo | 61 à 70 | Deux pierres obéissent au même geste et se bloquent l'une l'autre | 3 à 14 |
| 8. Tout ensemble | 71 à 80 | Tous les ingrédients mélangés, grilles plus grandes | 6 à 17 |

S'y ajoutent 366 défis du jour, un par date (le 29 février compris), tous résolus en 10 coups au minimum.

## Règles précises

- La pierre avance case par case et s'arrête devant un mur, le bord, un trou ou une autre pierre.
- Une lanterne bascule à chaque fois qu'une pierre entre sur sa case.
- Une ancre arrête la pierre qui entre dessus.
- Un portail envoie la pierre sur son jumeau ; elle continue dans la même direction.
  Si le jumeau est occupé, le portail se comporte comme du sol.
  Une paire de portails ne sert qu'une fois par geste, ce qui empêche deux paires de se renvoyer la pierre sans fin.
- Le verre se brise quand la pierre le quitte. Un trou est infranchissable.
- Avec deux pierres, celle qui est la plus avancée dans le sens du geste part la première.
- Un geste qui ne déplace rien ne compte pas.

## Comment les niveaux sont garantis

`engine.js` contient le moteur et un solveur (recherche en largeur sur tous les états :
positions des pierres, lanternes, verres brisés). `tools/generate.js` tire des milliers de grilles,
souvent symétriques, les résout, et garde pour chaque place de la progression celle dont la solution
la plus courte tombe dans la fourchette visée et se sert vraiment de l'idée du chapitre. Il écarte
les grilles où un élément ne sert jamais, celles qu'on gagne en jouant au hasard, et celles qui
ressemblent trop à un niveau du même chapitre ou se résolvent par la même suite de gestes.
Le minimum et la solution sont enregistrés dans `levels.js` et `daily.js`. `npm test` rejoue le solveur
sur les 80 niveaux et les 366 défis, et échoue si l'un d'eux n'a pas de solution ou si son minimum est faux.

L'indice du jeu lance ce même solveur depuis la position en cours et montre le prochain bon coup,
même si tu t'es écarté de la solution d'origine. S'il n'y a plus d'issue (verre brisé au mauvais
moment), il te le dit.
