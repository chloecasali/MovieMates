import type { Playlist, PlaylistEntry, Visibility } from "@/models/playlist";
import { FormErrors } from "@/models/validation";
import { db } from "@/services/firebase";
import {
  arrayRemove,
  collection,
  deleteDoc,
  doc,
  DocumentData,
  documentId,
  FirestoreError,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";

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

// Renvoie une playlist et ses films pour les usages qui ne nécessitent pas
// d'écoute temps réel.
export async function getPlaylist(
  playlistId: string,
): Promise<(Playlist & { entries: PlaylistEntry[] }) | undefined> {
  const playlistSnapshot = await getDoc(doc(playlistsCollection, playlistId));
  if (!playlistSnapshot.exists()) return undefined;

  const entriesSnapshot = await getDocs(
    query(entriesOf(playlistId), orderBy("addedAt", "desc")),
  );
  return {
    ...toPlaylist(playlistSnapshot.id, playlistSnapshot.data()),
    entries: entriesSnapshot.docs.map((entry) =>
      toEntry(entry.id, entry.data()),
    ),
  };
}

// le créateur est le seul membre au départ. id est connu tout de suite,
// même hors ligne ; saved attend la confirmation du serveur
export function createPlaylist(input: {
  name: string;
  description?: string;
  visibility: Visibility;
  ownerId: string;
}): { id: string; saved: Promise<void> } {
  // doc() sans identifiant en fabrique un nouveau, sur l'appareil
  const reference = doc(playlistsCollection);
  const saved = setDoc(reference, {
    name: input.name,
    ...(input.description ? { description: input.description } : {}),
    ownerId: input.ownerId,
    memberIds: [input.ownerId],
    visibility: input.visibility,
    createdAt: Date.now(),
  });
  return { id: reference.id, saved };
}

export async function renamePlaylist(playlistId: string, name: string) {
  await updateDoc(doc(playlistsCollection, playlistId), { name });
}

// Firestore ne supprime pas les sous-collections avec leur document :
// le batch garde la suppression de la playlist et de ses films atomique.
export async function deletePlaylist(playlistId: string) {
  const entries = await getDocs(entriesOf(playlistId));
  const batch = writeBatch(db);
  entries.forEach((entry) => batch.delete(entry.ref));
  batch.delete(doc(playlistsCollection, playlistId));
  await batch.commit();
}

export async function leavePlaylist(playlistId: string, uid: string) {
  await updateDoc(doc(playlistsCollection, playlistId), {
    memberIds: arrayRemove(uid),
  });
}

export async function removeMember(playlistId: string, uid: string) {
  await updateDoc(doc(playlistsCollection, playlistId), {
    memberIds: arrayRemove(uid),
  });
}

// le document porte l'identifiant du film : deux ajouts du même film
// écrivent le même document, jamais un doublon. Pas de transaction : elle
// échoue hors ligne, alors qu'un setDoc est gardé et envoyé au retour du réseau
export async function addFilmOnce(
  playlistId: string,
  entry: Omit<PlaylistEntry, "addedAt">,
): Promise<void> {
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

// même limite que isValidPlaylist() dans firestore.rules
export const PLAYLIST_NAME_MAX = 60;
export const PLAYLIST_DESCRIPTION_MAX = 200;

export type PlaylistFormValues = {
  name: string;
  description: string;
  visibility: Visibility;
};

export function validatePlaylistName(name: string): string | undefined {
  const trimmed = name.trim();
  if (!trimmed) return "Indiquez un nom.";
  if (trimmed.length > PLAYLIST_NAME_MAX) {
    return `${PLAYLIST_NAME_MAX} caractères maximum.`;
  }
  return undefined;
}

export function validatePlaylist(
  values: PlaylistFormValues,
): FormErrors<PlaylistFormValues> {
  const errors: FormErrors<PlaylistFormValues> = {};

  const nameError = validatePlaylistName(values.name);
  if (nameError) errors.name = nameError;
  if (values.description.trim().length > PLAYLIST_DESCRIPTION_MAX) {
    errors.description = `${PLAYLIST_DESCRIPTION_MAX} caractères maximum.`;
  }

  return errors;
}

// parmi playlistIds, celles qui contiennent déjà le film. Une requête
// plutôt que getDoc : hors ligne, getDoc échoue sur un document absent,
// alors qu'une requête répond avec ce que le cache connaît
export async function playlistsContainingFilm(
  filmId: string,
  playlistIds: string[],
): Promise<string[]> {
  const snapshots = await Promise.all(
    playlistIds.map((playlistId) =>
      getDocs(query(entriesOf(playlistId), where(documentId(), "==", filmId))),
    ),
  );
  return playlistIds.filter((_, index) => !snapshots[index].empty);
}
