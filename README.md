# MAKEuMOVIE

Application de soirées cinéma : créez une soirée avec une date et 2 à 4 membres, puis chaque personne choisit son prénom dans la liste pour participer. Le choix du membre est mémorisé sur l'appareil utilisé.

## Lancer le projet

Prérequis : Node.js 22.13 ou supérieur.

```sh
npm install
npm run server
npm run dev
```

Après `npm install`, lancez les deux dernières commandes dans des terminaux séparés.
Le serveur API démarre sur `http://localhost:3000` et le site Vite sur `http://localhost:5173`. Les soirées et leurs membres sont stockés dans `data/make-u-movie.sqlite`. Un fichier `.env` est chargé s'il existe; vous pouvez y définir `DATABASE_PATH` pour choisir un autre emplacement.

## Parcours disponibles

- **Créer une soirée** : nom, date et 2 à 4 prénoms distincts.
- **Participer à une soirée** : consulter les soirées enregistrées et sélectionner son prénom parmi les membres de la soirée.

Les routes API répondent en JSON : `GET /api/parties`, `POST /api/parties` et `GET /api/parties/:id`.