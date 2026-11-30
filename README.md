# MAKEuMOVIE

MAKEuMOVIE aide un groupe à choisir un film pour une soirée. Les films sont recherchés sur TMDB par le serveur; une soirée peut être créée avec 2 à 4 membres, qui choisissent ensuite leur prénom pour participer.

## Lancer le projet

Prérequis : Node.js 22.13 ou supérieur. Sur Windows ARM, utiliser Node.js x64 pour la base libSQL locale.

```sh
npm install
npm run server
npm run dev
```

Après `npm install`, lancez les deux dernières commandes dans des terminaux séparés. Le serveur API démarre sur `http://localhost:3000` et Vite sur `http://localhost:5173`.

## Configuration

Copiez `.env.example` vers `.env` et renseignez votre jeton TMDB. Sans configuration Turso, les données sont stockées dans `local.db`. Pour utiliser une base distante, définissez `TURSO_DATABASE_URL` et `TURSO_AUTH_TOKEN`.

## Parcours reliés

- **Recherche de films et fiche** : l’API TMDB est appelée côté serveur.
- **Créer une soirée** : nom, date et 2 à 4 prénoms distincts.
- **Participer** : retrouver une soirée, choisir son prénom et rechercher un film pour cette soirée.
- **Classement** : la page de démonstration utilise encore des votes en mémoire, non enregistrés.

Chaque vote contribue au score d’un film ainsi :

- « oui » : +1 point ;
- « non » : −1 point ;
- « déjà vu » : 0 point.

Le classement est décroissant par score; en cas d’égalité, le film avec le moins de « déjà vu » passe en premier, puis celui dont l’année de sortie est la plus récente. Une année inconnue vient après les années connues.

La page cite TMDB conformément à ses conditions d’utilisation. Les réponses API sont en JSON : `GET /api/parties`, `POST /api/parties`, `GET /api/parties/:id`, `POST /api/soiree/:id/choix`, `GET /api/recherche` et `GET /api/films/:id`.
