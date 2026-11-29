# CinéMatch

CinéMatch aide un groupe à choisir un film pour une soirée. Les utilisateurs recherchent des films sur TMDB, proposent des films à une soirée, puis votent afin d’établir un classement.

## État du projet

La recherche de films et l’affichage des fiches de film utilisent le serveur Express et l’API TMDB.

La page de soirée, les votes et le classement sont actuellement testés avec des données de démonstration côté navigateur. Ils doivent encore être reliés aux soirées et aux votes enregistrés dans la base de données.

## Règle de classement

Chaque vote contribue au score d’un film ainsi :

- « oui » : +1 point ;
- « non » : −1 point ;
- « déjà vu » : 0 point.

Les films sont classés par score décroissant. En cas d’égalité, le film ayant le moins de votes « déjà vu » passe en premier. Si l’égalité persiste, le film dont l’année de sortie est la plus récente passe en premier. Une année inconnue est placée après les années connues.

## Idée supplémentaire du groupe

[À compléter avec l’idée choisie par le groupe.]

## Prérequis et configuration

Installer Node.js 22 ou une version compatible avec le projet. Sur Windows ARM, utiliser Node.js x64 pour le pilote natif de la base locale.

Créer un fichier `.env` à partir de `.env.example`, puis renseigner le jeton API Read Access de TMDB :

```env
TMDB_TOKEN=remplacer_par_votre_jeton