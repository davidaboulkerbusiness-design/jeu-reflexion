# Sillage : l'idée

## La mécanique, en dix secondes

Tu glisses le doigt. La pierre file tout droit jusqu'à buter contre un obstacle.
Chaque lampe qu'elle traverse **bascule** : éteinte, elle s'allume ; allumée, elle s'éteint.
Le niveau est gagné quand toutes les lampes brillent.

C'est tout. Il n'y a qu'un geste (haut, bas, gauche, droite) et qu'un but.

## Pourquoi ça devient difficile

Deux contraintes simples se gênent l'une l'autre :

- **On ne choisit pas où l'on s'arrête.** La pierre glisse jusqu'au prochain obstacle, donc
  certains endroits ne sont accessibles qu'en arrivant du bon côté.
- **Chaque passage laisse une trace.** Repasser sur une lampe l'éteint. Le chemin le plus court
  vers une lampe défait souvent le travail déjà fait, et il faut penser en parité :
  chaque lampe doit être traversée un nombre impair de fois (ou pair, si elle brillait déjà).

Le joueur ne déplace donc pas une pierre, il dessine un sillage, et c'est le sillage qui compte.
Ce n'est ni un jeu de caisses à pousser, ni un jeu de pièces qui tombent, ni un jeu de fusion de nombres.

## Les huit idées, une par groupe de cinq niveaux

| Groupe | Niveaux | Idée nouvelle | Coups minimaux |
|---|---|---|---|
| 1. Allumer | 1 à 5 | Glisser, allumer au passage | 1 à 5 |
| 2. Murs | 6 à 10 | Des murs pour s'arrêter ; il faut repasser sur des lampes | 4 à 8 |
| 3. Braises | 11 à 15 | Des lampes déjà allumées, à éviter ou à traverser deux fois | 5 à 9 |
| 4. Ancres | 16 à 20 | Une case qui arrête toujours la pierre | 5 à 10 |
| 5. Portails | 21 à 25 | La pierre entre par un portail, ressort par son jumeau, sans ralentir | 5 à 9 |
| 6. Verre | 26 à 30 | Une case qui ne supporte qu'un passage, puis devient un trou | 5 à 11 |
| 7. Duo | 31 à 35 | Deux pierres obéissent au même geste et se bloquent l'une l'autre | 5 à 12 |
| 8. Tout ensemble | 36 à 40 | Tous les ingrédients mélangés, grilles plus grandes | 9 à 16 |

## Règles précises

- La pierre avance case par case et s'arrête devant un mur, le bord, un trou ou une autre pierre.
- Une lampe bascule à chaque fois qu'une pierre entre sur sa case.
- Une ancre arrête la pierre qui entre dessus.
- Un portail envoie la pierre sur son jumeau ; elle continue dans la même direction.
  Si le jumeau est occupé, le portail se comporte comme du sol.
- Le verre se brise quand la pierre le quitte. Un trou est infranchissable.
- Avec deux pierres, celle qui est la plus avancée dans le sens du geste part la première.
- Un geste qui ne déplace rien ne compte pas.

## Comment les niveaux sont garantis

`engine.js` contient le moteur et un solveur (recherche en largeur sur tous les états :
positions des pierres, lampes, verres brisés). `tools/generate.js` tire des milliers de grilles,
les résout, et garde pour chaque place de la progression celle dont la solution la plus courte
tombe dans la fourchette visée et se sert vraiment de l'idée du groupe (le portail est emprunté,
le verre est brisé, les deux pierres bougent). Le minimum et la solution sont enregistrés dans
`levels.js`. `npm test` rejoue le solveur sur les 40 niveaux et échoue si l'un d'eux
n'a pas de solution ou si son minimum enregistré est faux.

L'indice du jeu lance ce même solveur depuis la position en cours et montre le prochain bon coup,
même si tu t'es écarté de la solution d'origine. S'il n'y a plus d'issue (verre brisé au mauvais
moment), il te le dit.
