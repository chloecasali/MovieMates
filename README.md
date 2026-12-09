# MovieMates

MovieMates aide un groupe d'amis à choisir un film ensemble. On parcourt un catalogue, on range les films qui tentent dans des playlists, seul ou à plusieurs, puis on lance un match : chaque membre garde ou passe les films de la playlist d'un geste, jusqu'à trouver un film aimé par tous.

## fonctionnalités

- **compte** : inscription, connexion et déconnexion, nom affiché modifiable dans le profil.
- **catalogue** : films chargés par pages, recherche par titre, filtres par genre et par période.
- **fiche d'un film** : affiche, année, durée, genres, résumé, ajout à une playlist.
- **playlists** : privées ou partagées. Le créateur les renomme ou les supprime.
- **invitation** : un code de 6 caractères, ou le lien `/join/CODE`, pour rejoindre une playlist partagée. Un membre peut la quitter, le créateur peut retirer un membre.
- **match** : une session de vote sur les films d'une playlist partagée d'au moins 2 membres. On glisse la carte vers la droite pour garder le film, vers la gauche pour le passer. Le premier film gardé par tous les membres est le match.
- **temps réel** : les playlists, leurs films et les votes se mettent à jour chez tous les membres sans recharger.

## captures

Version web à 375 px de large, avec les comptes de test.

<p>
  <img src="docs/captures/connexion.png" width="200" alt="connexion" />
  <img src="docs/captures/catalogue.png" width="200" alt="catalogue" />
  <img src="docs/captures/film.png" width="200" alt="fiche d'un film" />
  <img src="docs/captures/playlists.png" width="200" alt="playlists" />
</p>
<p>
  <img src="docs/captures/playlist.png" width="200" alt="détail d'une playlist" />
  <img src="docs/captures/match.png" width="200" alt="session de match" />
  <img src="docs/captures/match-trouve.png" width="200" alt="match trouvé" />
  <img src="docs/captures/profil.png" width="200" alt="profil" />
</p>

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
| Connexion              | `/login`                           | `src/app/(auth)/login.tsx`     |
| Inscription            | `/register`                        | `src/app/(auth)/register.tsx`  |
| Découvrir (catalogue)  | `/`                                | `src/app/(tabs)/index.tsx`     |
| Playlists              | `/playlists`                       | `src/app/(tabs)/playlists.tsx` |
| Nouvelle playlist      | `/playlists/new`                   | `src/app/playlists/new.tsx`    |
| Détail playlist        | `/playlists/:id`                   | `src/app/playlists/[id].tsx`   |
| Rejoindre une playlist | `/join`                            | `src/app/join/index.tsx`       |
| Invitation             | `/join/:code` (ex. `/join/A7K2MP`) | `src/app/join/[code].tsx`      |
| Match                  | `/match`                           | `src/app/(tabs)/match.tsx`     |
| Profil                 | `/profile`                         | `src/app/(tabs)/profile.tsx`   |
| Détail film            | `/films/:id` (ex. `/films/550`)    | `src/app/films/[id].tsx`       |
| Page introuvable       | toute URL sans écran correspondant | `src/app/+not-found.tsx`       |
| Navigation racine      | —                                  | `src/app/_layout.tsx`          |
| Navigation du compte   | —                                  | `src/app/(auth)/_layout.tsx`   |
| Navigation par onglets | —                                  | `src/app/(tabs)/_layout.tsx`   |

Les fichiers `_layout.tsx` configurent les navigateurs et n'ont pas d'adresse dédiée. `+not-found.tsx` affiche le repli pour une adresse inconnue.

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
sessionLocks/{playlistId}                   C · verrou des sessions
invites/{code}                              C · codes d'invitation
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

### invites/{code}

L'identifiant du document est le code lui-même : 6 lettres et chiffres, sans 0, O, 1 ni I pour se dicter sans confusion (`src/models/invite.ts`). Le code est créé quand une playlist devient partagée, et recopié dans son champ `inviteCode`.

| Champ        | Type   | Remarque                         |
| ------------ | ------ | -------------------------------- |
| `playlistId` | texte  | playlist à rejoindre             |
| `createdBy`  | texte  | `uid` du créateur de la playlist |
| `createdAt`  | nombre | date de création en ms           |

### playlists en temps réel et useFocusEffect

Les playlists sont lues avec `onSnapshot` (`src/services/playlists.ts`) : Firestore rappelle la fonction à chaque modification, sur tous les appareils connectés. Un film ajouté par un membre apparaît chez les autres sans recharger.

`PlaylistsProvider` écoute les playlists du compte connecté pendant toute la session : la liste et le badge du catalogue lisent le même état.

L'écran de détail `/playlists/[id]` écoute la playlist et ses films avec `useFocusEffect` (`src/hooks/use-playlist.ts`), et pas avec `useEffect`. Quand on ouvre un film depuis la playlist, l'écran de détail reste monté sous la fiche du film. Avec `useEffect`, il continuerait d'écouter Firestore pendant qu'il est caché. `useFocusEffect` commence l'écoute quand l'écran s'affiche et l'arrête quand on le quitte, puis la reprend au retour. La fonction passée est enveloppée dans `useCallback` pour ne pas relancer l'écoute à chaque rendu.

### règles de sécurité

Les règles versionnées dans `firestore.rules` :

- un profil `users/{uid}` se lit par tout utilisateur connecté, pour afficher le nom des membres, et ne s'écrit que par son propriétaire ;
- on ne crée une playlist que pour soi, en seul membre au départ ;
- une playlist et ses films ne sont lus et modifiés que par ses membres. Les membres changent la description ; le nom, la visibilité et le code restent au créateur, seul à pouvoir la supprimer ;
- pour rejoindre une playlist partagée, on ne s'ajoute que soi-même, avec un code valide écrit sous son `uid` dans `joinCodes`. Un membre quitte la playlist, le créateur retire un autre membre ;
- une session se lance sur une playlist partagée d'au moins 2 membres et 2 films. Elle et ses votes ne se lisent que par les membres figés au lancement. Eux seuls votent, chacun pour soi, tant que la session est ouverte ;
- un code d'invitation se lit par tout utilisateur connecté. Seul le créateur de la playlist le crée ou le supprime, et un code déjà pris ne peut pas être écrasé.

Les règles doivent être publiées dans le projet Firebase pour prendre effet : soit en collant `firestore.rules` dans la console Firebase (Firestore Database, onglet Règles), soit avec `firebase deploy --only firestore:rules --project <project-id>`, `firebase.json` pointant vers ce fichier.

## installation

Il faut Node.js et npm. Récupérer le projet et installer les dépendances :

```
git clone https://github.com/chloecasali/MovieMates.git
cd MovieMates
npm install
```

Copier ensuite `.env.example` en `.env.local`, puis remplir les variables `EXPO_PUBLIC_FIREBASE_*` avec la configuration de l'application web du projet Firebase (console Firebase, paramètres du projet). `.env.local` reste sur le poste : il est ignoré par git.

```
cp .env.example .env.local
```

Avec un nouveau projet Firebase, activer la connexion par e-mail et mot de passe dans Authentication, créer la base Firestore, puis publier `firestore.rules` (voir les règles de sécurité plus haut).

## lancer le projet

```
npx expo start
```

`w` ouvre la version web sur http://localhost:8081, et `npm run web` y mène directement. Sur téléphone, scanner le QR code avec Expo Go, sur le même réseau Wi-Fi que l'ordinateur.

`npm run typecheck` vérifie les types sans lancer l'application et `npm run lint` lance le lint.

`npm test` lance les tests automatisés des fonctions du modèle avec Jest (bonus), par exemple le calcul du match dans `src/models/match.test.ts`.

## comptes de test

Trois comptes existent dans le projet Firebase du groupe, tous avec le mot de passe `moviemates` :

| compte | e-mail              | situation                                                           |
| ------ | ------------------- | ------------------------------------------------------------------- |
| Test 1 | `test1@example.com` | créateur de la playlist partagée « Soirée test », avec 4 films      |
| Test 2 | `test2@example.com` | membre de « Soirée test »                                           |
| Test 3 | `test3@example.com` | sans playlist, pour rejoindre « Soirée test » avec le code `S3PUNG` |

Pour essayer le match, se connecter avec Test 1 et Test 2 dans deux navigateurs, ou dans une fenêtre privée pour le second, puis choisir « Soirée test » dans l'onglet Match. Chacun vote, et le résultat s'affiche chez les deux dès qu'un film plaît à tout le monde. Si Test 3 a rejoint la playlist entre-temps, une nouvelle session attend aussi son vote.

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
