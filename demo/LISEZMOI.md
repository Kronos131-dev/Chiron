# La vidéo de démonstration

Tout ce qui fabrique la vidéo de présentation de Chiron : un compte rempli, des scripts qui filment l'app,
un montage dessiné image par image et sa musique. Rien ici ne touche au code de l'application.

Les rushes, les rendus, les clés et les mots de passe vont dans `demo/travail/`, que git ignore.

| Dossier | Rôle |
|---------|------|
| `compte/` | Crée Léandre et six athlètes publics par l'API : 13 semaines de séances, repas, salles, records |
| `simulateurs/` | Remplace Google Health, l'IA et la base de produits. Aucun appel ne part vers les vrais services |
| `tournage/` | Une scène par fonctionnalité, filmée par Playwright au ralenti puis ramenée à vitesse réelle |
| `mcp/` | Un client du vrai serveur MCP de l'app, et le guide de ton plan à filmer (`a-filmer.md`) |
| `montage/` | `plan.mjs` est le découpage : textes, durées, vitesses, zooms. C'est le fichier à modifier |

## Tout refaire

Il faut PostgreSQL 16 sur le port 5454 avec une base `chiron_db`, le JDK 25, Playwright, ffmpeg, python3 avec
numpy, et `libfaketime`, qui fige la date au jeudi 19 novembre 2026.

```
(cd chiron-back && ./mvnw -DskipTests package)
(cd chiron-front && npm ci && npx ng build --configuration development)

mkdir -p demo/travail/polices
(cd "$(mktemp -d)" && npm pack @fontsource/gfs-neohellenic@6.0.1 && tar xzf *.tgz \
  && cp package/files/gfs-neohellenic-greek-700-normal.woff2 "$OLDPWD/demo/travail/polices/")

node demo/simulateurs/serveur.mjs &
demo/demarrer-backend.sh &
node demo/servir-front.mjs chiron-front/dist/chiron-front/browser &

node demo/compte/remplir.mjs
demo/compte/figer.sh garder
demo/tournage/tout-tourner.sh
node demo/montage/monter.mjs
```

La vidéo sort dans `demo/travail/chiron-demo.mp4`. Pour juger un changement de découpage sans tout rendre :
`node demo/montage/monter.mjs --apercu 12,30.5,64` écrit ces trois instants dans `demo/travail/apercus/`.

## Les carrés du générique

Juste avant le carton de fin, « Et plein d'autres choses » montre huit fonctionnalités que les chapitres n'ont pas
eu le temps de raconter : un carré filmé chacune, leur titre au-dessus. La liste est `SUITE`, dans `plan.mjs`.
Les scènes s'appellent `carre-…` et se tournent sur un écran étroit, pour que le texte reste lisible en petit.

`carre-planning` montre une journée oubliée que l'app remplit seule. Elle le fait à quatre heures du matin ou au
démarrage du serveur : la scène se tourne donc à part, backend arrêté puis relancé.

```
demo/compte/figer.sh remettre
demo/compte/oublier-de-noter.sh
demo/demarrer-backend.sh &
node demo/tournage/tourner.mjs carre-planning
```

La vidéo dure 180 secondes exactement, et ses plans changent à 60 et à 120 secondes : une story, qui coupe toutes
les minutes, tombe entre deux plans. Garde ces trois repères si tu changes une durée.

## La version verticale

`node demo/montage/monter.mjs --vertical` compose la même vidéo en 1080 × 1920, dans `demo/travail/chiron-demo-vertical.mp4`.
Rien n'est recadré : `montage/vertical.css` repose la page (le titre en haut, le téléphone dessous) et les rushes sont
les mêmes. Dans `plan.mjs`, un plan peut porter `vertical: { … }` pour remplacer ses réglages dans cette version seulement.
Les réseaux posent leur légende et leurs boutons en bas de l'image : sous 1 560 px, le montage n'écrit que les
mentions du carton de fin. Seul le bas du téléphone y descend.
`--apercu` et `--morceaux` marchent aussi avec `--vertical`, et les aperçus vont dans `demo/travail/apercus-vertical/`.

`--musique fichier.mp3` remplace la musique composée ici par la tienne.

## Ce qui est vrai à l'écran, ce qui est joué

- **Vrai** : toute l'interface, les calculs, la compréhension de « 6 à 110 » et du repas écrit, les rangs, le
  scan du code-barres, les appels au serveur MCP et leurs effets dans l'app.
- **Vrai aussi** : la conversation avec Claude, filmée sur un téléphone avec un compte réel. Le montage saute
  l'attente et les recherches dans l'app.
- **Vrai, mais redessiné** : le carré du repas noté par MCP. Les 592 kcal et les 66 g de protéines sont la réponse
  du serveur à 180 g de poulet, 200 g de riz et 150 g de brocoli ; la bulle est du montage.
- **Joué** : les phrases du coach, l'analyse du repas dicté et de la photo, la fiche du produit scanné, la
  montre, la position GPS de la course, ce que « Ton assistant » dit de la machine photographiée, et la série
  analysée des carrés, qui est l'animation 3D du squat avec une remarque écrite. Le carton de fin l'annonce, sauf
  pour la fiche du produit.

La conversation filmée n'est pas dans le dépôt : `montage/importer.mjs` la range dans les rushes sous le nom
`assistant-filme`. Sans elle, le montage s'arrête sur une erreur ; il faut alors retirer ce plan de `plan.mjs`.

## Crédits

- Photo de l'assiette : « Healthy Dinner », THX0477, Flickr, CC BY 2.0, recadrée.
- Photo de la machine : « Dual Axis Chest Press », Dakil Auctioneers, Flickr, CC BY 2.0, recadrée.
- Lettres grecques : GFS Neohellenic, Greek Font Society, licence OFL 1.1.
