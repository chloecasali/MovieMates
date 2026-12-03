import {
  collection,
  deleteDoc,
  doc,
  DocumentData,
  FirestoreError,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import type { Playlist, PlaylistEntry, Visibility } from "@/models/playlist";
import { db } from "@/services/firebase";

const playlistsCollection = collection(db, "playlists");

function entriesOf(playlistId: string) {
  return collection(db, "playlists", playlistId, "entries");
}

// seul endroit qui connaît les noms de champs de Firestore
function toPlaylist(id: string, data: DocumentData): Playlist {
  return {
    id,
    name: data.name ?? "",
    ...(data.description ? { description: data.description } : {}),
    ownerId: data.ownerId ?? "",
    memberIds: data.memberIds ?? [],
    visibility: data.visibility === "shared" ? "shared" : "private",
    ...(data.inviteCode ? { inviteCode: data.inviteCode } : {}),
    createdAt: new Date(data.createdAt ?? 0),
  };
}

function toEntry(filmId: string, data: DocumentData): PlaylistEntry {
  return {
    filmId,
    title: data.title ?? "",
    ...(data.year ? { year: data.year } : {}),
    genres: data.genres ?? [],
    ...(data.coverUrl ? { coverUrl: data.coverUrl } : {}),
    addedBy: data.addedBy ?? "",
    addedAt: new Date(data.addedAt ?? 0),
  };
}

// les playlists dont l'utilisateur est membre, en temps réel.
// pas d'orderBy ici : avec array-contains, Firestore demanderait un index composite
export function subscribeToPlaylists(
  uid: string,
  onChange: (playlists: Playlist[]) => void,
  onError: () => void,
) {
  const playlistsQuery = query(
    playlistsCollection,
    where("memberIds", "array-contains", uid),
  );
  return onSnapshot(
    playlistsQuery,
    (snapshot) =>
      onChange(
        snapshot.docs
          .map((d) => toPlaylist(d.id, d.data()))
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
      ),
    onError,
  );
}

// une playlist en temps réel ; null si elle n'existe pas ou plus.
// les règles refusent la lecture d'une playlist dont on n'est pas membre :
// pour l'écran, c'est aussi une playlist introuvable
export function subscribeToPlaylist(
  playlistId: string,
  onChange: (playlist: Playlist | null) => void,
  onError: () => void,
) {
  return onSnapshot(
    doc(playlistsCollection, playlistId),
    (snapshot) =>
      onChange(
        snapshot.exists() ? toPlaylist(snapshot.id, snapshot.data()) : null,
      ),
    (error: FirestoreError) =>
      error.code === "permission-denied" ? onChange(null) : onError(),
  );
}

// les films d'une playlist en temps réel, les derniers ajoutés en premier
export function subscribeToEntries(
  playlistId: string,
  onChange: (entries: PlaylistEntry[]) => void,
  onError: () => void,
) {
  const entriesQuery = query(entriesOf(playlistId), orderBy("addedAt", "desc"));
  return onSnapshot(
    entriesQuery,
    (snapshot) => onChange(snapshot.docs.map((d) => toEntry(d.id, d.data()))),
    onError,
  );
}

// le créateur est le seul membre au départ ; renvoie l'identifiant créé
export async function createPlaylist(
  uid: string,
  input: { name: string; description?: string; visibility: Visibility },
): Promise<string> {
  // doc() sans identifiant en fabrique un nouveau
  const reference = doc(playlistsCollection);
  await setDoc(reference, {
    name: input.name,
    ...(input.description ? { description: input.description } : {}),
    ownerId: uid,
    memberIds: [uid],
    visibility: input.visibility,
    createdAt: Date.now(),
  });
  return reference.id;
}

export async function renamePlaylist(playlistId: string, name: string) {
  await updateDoc(doc(playlistsCollection, playlistId), { name });
}

// Firestore ne supprime pas les sous-collections avec leur document :
// on retire d'abord chaque film, puis la playlist, que les règles lisent encore
export async function deletePlaylist(playlistId: string, filmIds: string[]) {
  await Promise.all(
    filmIds.map((filmId) => deleteDoc(doc(entriesOf(playlistId), filmId))),
  );
  await deleteDoc(doc(playlistsCollection, playlistId));
}

// l'identifiant du document est celui du film : un film n'est jamais en double
export async function addFilm(
  playlistId: string,
  entry: Omit<PlaylistEntry, "addedAt">,
) {
  await setDoc(doc(entriesOf(playlistId), entry.filmId), {
    title: entry.title,
    ...(entry.year ? { year: entry.year } : {}),
    genres: entry.genres,
    ...(entry.coverUrl ? { coverUrl: entry.coverUrl } : {}),
    addedBy: entry.addedBy,
    addedAt: Date.now(),
  });
}

export async function removeFilm(playlistId: string, filmId: string) {
  await deleteDoc(doc(entriesOf(playlistId), filmId));
}
