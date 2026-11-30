# MAKEuMOVIE

MAKEuMOVIE aide un groupe à choisir un film pour une soirée. Les films sont recherchés via TMDB; les membres peuvent proposer des films, voter, remplacer leur vote et consulter le classement de la soirée.

## Prérequis

- Node.js 22.13 ou supérieur.
- Sur Windows ARM, utiliser Node.js x64 pour la compatibilité avec la base libSQL locale.

## Installation et lancement

Installez les dépendances :

```
npm install
```

Copiez `.env.example` vers `.env`, puis renseignez les variables nécessaires (voir [Configuration](#configuration)).

Lancez le serveur API et l’application dans deux terminaux distincts :

```
npm run server
```

```
npm run dev
```

Le serveur API est disponible à `http://localhost:3000` et l’application Vite à `http://localhost:5173`.

Pour vérifier la compilation TypeScript et construire l’application :

```
npm run build
```

## Configuration

Le fichier `.env.example` répertorie les variables attendues :

- `TMDB_TOKEN` : jeton d’accès TMDB, nécessaire à la recherche et aux fiches de films.
- `TURSO_DATABASE_URL` et `TURSO_AUTH_TOKEN` : tous deux nécessaires pour utiliser une base Turso distante.

Si les deux variables Turso ne sont pas renseignées, le serveur utilise la base libSQL locale `local.db`. Ne partagez pas et ne committez pas votre fichier `.env`.

## Fonctionnalités

- Créer une soirée avec un nom, une date et 2 à 4 membres.
- Retrouver une soirée et participer en choisissant son prénom.
- Rechercher des films et les proposer à une soirée.
- Voter pour les films proposés. Chaque membre peut remplacer son vote; les votes sont enregistrés dans la base de données.
- Consulter le classement de la soirée.

Le classement est calculé ainsi :

- « oui » : +1 point;
- « non » : −1 point;
- « déjà vu » : 0 point.

Les films sont triés par score décroissant. En cas d’égalité, celui avec le moins de votes « déjà vu » passe en premier, puis celui dont l’année de sortie est la plus récente. Une année inconnue vient après les années connues.

## API

Les réponses de l’API sont au format JSON. Le serveur expose notamment les routes suivantes :

| Méthode | Route | Description |
| --- | --- | --- |
| `GET` | `/api/sante` | Vérifier l’état du serveur et la configuration TMDB |
| `GET` | `/api/parties` | Lister les soirées |
| `POST` | `/api/parties` | Créer une soirée |
| `GET` | `/api/parties/:id` | Obtenir une soirée, ses membres, ses films et leurs votes |
| `POST` | `/api/soiree/:id/choix` | Proposer un film à une soirée |
| `PUT` | `/api/soiree/:id/films/:movieId/vote` | Enregistrer ou remplacer le vote d’un membre pour un film |
| `GET` | `/api/recherche` | Rechercher des films sur TMDB |
| `GET` | `/api/films/:id` | Obtenir la fiche d’un film TMDB |

L’application utilise l’API TMDB et inclut la mention de non-approbation demandée par TMDB. MAKEuMOVIE n’est ni approuvé ni certifié par TMDB.
