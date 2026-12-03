# MovieMates

MovieMates aide à choisir un film sans passer la soirée à hésiter. L'application présente les films un par un avec leur affiche, et on garde ou on passe chacun d'un geste, comme sur une application de rencontre. On retrouve ensuite ses films aimés, classés par genre, avec leur fiche et un lien vers IMDb.

## membres

| prénom | nom         | compte GitHub                                 | partie                 |
| ------ | ----------- | --------------------------------------------- | ---------------------- |
| Chloé  | Casali      | [chloecasali](https://github.com/chloecasali) | B Navigation et compte |
| Eva    | Cherbonnier | [cherbobs](https://github.com/cherbobs)       | A catalogue            |
| Kerim  | Kasikci     | [kskerim](https://github.com/kskerim)         | C données partagées    |

## les parties

- **A · catalogue** : le modèle des films, le service de l'API, les hooks et l'écran du catalogue.
- **B · navigation et compte** : les écrans, la navigation et le compte utilisateur.
- **C · données partagées** : les données communes à plusieurs écrans, gérées avec un Context.

## écrans et adresses

Les groupes entre parenthèses, comme `(tabs)`, organisent la navigation sans apparaître dans l'adresse. Les adresses des écrans peuvent être ouvertes directement dans la version web.

| Écran / rôle           | URL                                | Fichier                        |
| ---------------------- | ---------------------------------- | ------------------------------ |
| Découvrir (catalogue)  | `/`                                | `src/app/(tabs)/index.tsx`     |
| Playlists              | `/playlists`                       | `src/app/(tabs)/playlists.tsx` |
| Détail playlist        | `/playlists/:id`                   | `src/app/playlists/[id].tsx`   |
| Match                  | `/match`                           | `src/app/(tabs)/match.tsx`     |
| Profil                 | `/profile`                         | `src/app/(tabs)/profile.tsx`   |
| Détail film            | `/films/:id` (ex. `/films/550`)    | `src/app/films/[id].tsx`       |
| Page introuvable       | toute URL sans écran correspondant | `src/app/+not-found.tsx`       |
| Navigation racine      | —                                  | `src/app/_layout.tsx`          |
| Navigation par onglets | —                                  | `src/app/(tabs)/_layout.tsx`   |

Les deux fichiers `_layout.tsx` configurent les navigateurs et n'ont pas d'adresse dédiée. `+not-found.tsx` affiche le repli pour une adresse inconnue.

## API des films

L'application charge les films depuis l'API **MovieMates**, hébergée sur GitHub Pages et sans clé. [Code de l'API](https://github.com/kskerim/moviemates-api)

URL de base par défaut : `https://kskerim.github.io/moviemates-api/api/3`. Elle peut être remplacée avec la variable `EXPO_PUBLIC_MOVIES_API_URL`.

| Méthode | Route                         | Utilisation dans l'application                               |
| ------- | ----------------------------- | ------------------------------------------------------------ |
| `GET`   | `/discover/movie/{page}.json` | Charge une page de 20 films dans le catalogue.               |
| `GET`   | `/discover/movie/all.json`    | Charge le catalogue complet pour la recherche locale.        |
| `GET`   | `/movie/{id}.json`            | Charge les détails du film demandé par l'écran `/films/:id`. |

Les identifiants de film sont numériques dans l'API. La recherche textuelle attend 300 ms puis filtre le catalogue complet côté client; ce catalogue est mis en cache en mémoire. Une recherche vide revient à la découverte paginée. Les filtres de genre et de période s'appliquent localement. Les genres sont convertis dans `src/data/genres.ts`.

Les profils sont stockés dans `users/{uid}` avec Firestore. Les règles versionnées dans `firestore.rules` autorisent chaque utilisateur à lire son document, à le créer à l'inscription et à modifier son nom. Les opérations sur les playlists passent encore par un service mock en mémoire (`src/services/playlists.ts`) : les changements ne sont pas conservés après le redémarrage de l'application.

Les règles Firestore doivent être publiées dans le projet Firebase pour prendre effet. `firebase.json` pointe vers `firestore.rules`, et `firebase deploy --only firestore:rules --project <project-id>` publie ce fichier en remplaçant le jeu de règles actuellement en ligne. Comme les règles existantes ne sont pas versionnées dans ce dépôt, fusionner tout bloc déjà utilisé avant publication.

## lancer le projet

```
npm install
npm run web
```

La version web est disponible sur http://localhost:8081. Pour lancer le serveur Expo puis choisir une plateforme depuis le terminal, utiliser `npx expo start` ; `w` ouvre alors la version web. Sur téléphone, scanner le QR code avec Expo Go, sur le même réseau Wi-Fi que l'ordinateur.

`npm run typecheck` vérifie les types sans lancer l'application et `npm run lint` lance le lint.

## Avant de push

```
make ci
```

## organisation du code

Le code suit une architecture MVC.

```
src/
├── app/          écrans (vue)
├── components/   composants d'affichage (vue)
├── hooks/        hooks contrôleurs
├── context/      état partagé entre les écrans
├── services/     accès aux données
├── models/       types et règles
└── data/         données locales

```
