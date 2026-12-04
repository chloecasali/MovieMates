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

## Firebase

Connexion par e-mail et collections Firestore, avec la partie qui les gère.

```
users/{uid}                                 B · profil
playlists/{playlistId}                      C · playlists
playlists/{playlistId}/entries/{filmId}     A · films d'une playlist
sessions/{sessionId}                        C · sessions de match
sessions/{sessionId}/votes/{uid}_{filmId}   C · votes d'une session
sessionLocks/{playlistId}                    C · verrou des sessions
```

Les dates des playlists et de leurs films sont rangées en nombre de millisecondes (`Date.now()`). Un champ facultatif est absent du document quand il est vide.

### users/{uid}

| Champ         | Type            | Remarque                   |
| ------------- | --------------- | -------------------------- |
| `displayName` | texte           | nom affiché aux autres     |
| `email`       | texte           |                            |
| `createdAt`   | date du serveur | date de création du compte |

### playlists/{playlistId}

| Champ         | Type                  | Remarque                                                         |
| ------------- | --------------------- | ---------------------------------------------------------------- |
| `name`        | texte                 |                                                                  |
| `description` | texte, facultatif     |                                                                  |
| `ownerId`     | texte                 | `uid` du créateur                                                |
| `memberIds`   | liste de textes       | `uid` des membres, créateur compris                              |
| `visibility`  | `private` ou `shared` |                                                                  |
| `inviteCode`  | texte, facultatif     | code pour rejoindre une playlist                                 |
| `joinCodes`   | objet, facultatif     | code donné par chaque membre qui a rejoint, rangé sous son `uid` |
| `createdAt`   | nombre                |                                                                  |

### playlists/{playlistId}/entries/{filmId}

L'identifiant du document est celui du film. Le titre, l'année, les genres et l'affiche sont recopiés depuis l'API pour afficher la playlist sans la rappeler.

| Champ      | Type               | Remarque                      |
| ---------- | ------------------ | ----------------------------- |
| `title`    | texte              |                               |
| `year`     | nombre, facultatif |                               |
| `genres`   | liste de textes    | genres de l'app               |
| `coverUrl` | texte, facultatif  |                               |
| `addedBy`  | texte              | `uid` de qui a ajouté le film |
| `addedAt`  | nombre             |                               |

### sessions/{sessionId}

Une session de match réunit les membres d'une playlist, qui votent sur ses films (`src/services/sessions.ts`). Les membres sont figés au lancement. Le verrou `sessionLocks/{playlistId}` pointe vers la session courante ; sa lecture et sa mise à jour dans la transaction de lancement garantissent qu'une playlist ne reçoit qu'une session ouverte. Lancer le match rejoint celle qui existe.

| Champ           | Type                          | Remarque                            |
| --------------- | ----------------------------- | ----------------------------------- |
| `playlistId`    | texte                         |                                     |
| `memberIds`     | liste de textes               | membres de la playlist au lancement |
| `candidateIds`  | liste de textes               | films à voter, mélangés             |
| `status`        | `open`, `matched` ou `closed` |                                     |
| `matchedFilmId` | texte, facultatif             | film aimé par tous les membres      |
| `createdAt`     | nombre                        |                                     |

### sessionLocks/{playlistId}

Un document par playlist sérialise les lancements concurrents. Il pointe vers la dernière session créée; une nouvelle session ne remplace le pointeur que lorsque la précédente est terminée.

| Champ        | Type   | Remarque                   |
| ------------ | ------ | -------------------------- |
| `playlistId` | texte  | identifiant de la playlist |
| `sessionId`  | texte  | identifiant de la session  |
| `updatedAt`  | nombre | date de mise à jour en ms  |

### sessions/{sessionId}/votes/{uid}_{filmId}

L'identifiant du document assemble le membre et le film : un membre vote une seule fois par film.

| Champ       | Type    | Remarque                                        |
| ----------- | ------- | ----------------------------------------------- |
| `uid`       | texte   |                                                 |
| `filmId`    | texte   |                                                 |
| `liked`     | booléen | `true` pour « J'aime », `false` pour « Passer » |
| `createdAt` | nombre  |                                                 |

### playlists en temps réel et useFocusEffect

Les playlists sont lues avec `onSnapshot` (`src/services/playlists.ts`) : Firestore rappelle la fonction à chaque modification, sur tous les appareils connectés. Un film ajouté par un membre apparaît chez les autres sans recharger.

`PlaylistsProvider` écoute les playlists du compte connecté pendant toute la session : la liste et le badge du catalogue lisent le même état.

L'écran de détail `/playlists/[id]` écoute la playlist et ses films avec `useFocusEffect` (`src/hooks/use-playlist.ts`), et pas avec `useEffect`. Quand on ouvre un film depuis la playlist, l'écran de détail reste monté sous la fiche du film. Avec `useEffect`, il continuerait d'écouter Firestore pendant qu'il est caché. `useFocusEffect` commence l'écoute quand l'écran s'affiche et l'arrête quand on le quitte, puis la reprend au retour. La fonction passée est enveloppée dans `useCallback` pour ne pas relancer l'écoute à chaque rendu.

### règles de sécurité

Les règles versionnées dans `firestore.rules` :

- un profil `users/{uid}` se lit par tout utilisateur connecté, pour afficher le nom des membres, et ne s'écrit que par son propriétaire ;
- une playlist et ses films ne sont lus et modifiés que par ses membres. Seul le créateur la supprime, change sa visibilité ou son code ;
- pour rejoindre une playlist, on ne s'ajoute que soi-même, avec un code valide écrit sous son `uid` dans `joinCodes`. Un membre quitte la playlist, le créateur retire un autre membre ;
- une session se lit par ses membres et ceux de la playlist. Seuls les membres figés au lancement votent, et chacun ne vote que pour soi ;
- un code d'invitation se lit par tout utilisateur connecté qui le connaît, la liste des codes jamais.

Les règles Firestore doivent être publiées dans le projet Firebase pour prendre effet. `firebase.json` pointe vers `firestore.rules`, et `firebase deploy --only firestore:rules --project <project-id>` publie ce fichier en remplaçant le jeu de règles actuellement en ligne. Comme les règles existantes ne sont pas versionnées dans ce dépôt, fusionner tout bloc déjà utilisé avant publication.

## lancer le projet

```
npm install
npm run web
```

La version web est disponible sur http://localhost:8081. Pour lancer le serveur Expo puis choisir une plateforme depuis le terminal, utiliser `npx expo start` ; `w` ouvre alors la version web. Sur téléphone, scanner le QR code avec Expo Go, sur le même réseau Wi-Fi que l'ordinateur.

`npm run typecheck` vérifie les types sans lancer l'application et `npm run lint` lance le lint.

`npm test` lance les tests automatisés des fonctions du modèle avec Jest (bonus), par exemple le calcul du match dans `src/models/match.test.ts`.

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
