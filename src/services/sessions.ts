import {
  collection,
  doc,
  DocumentData,
  FirestoreError,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import type { Genre } from "@/models/film";
import { computeMatch, type MatchSession, type Vote } from "@/models/match";
import { db } from "@/services/firebase";
import { getPlaylist } from "@/services/playlists";

const sessionsCollection = collection(db, "sessions");

function votesOf(sessionId: string) {
  return collection(db, "sessions", sessionId, "votes");
}

// seul endroit qui connaît les noms de champs des sessions et des votes
function toSession(id: string, data: DocumentData): MatchSession {
  return {
    id,
    playlistId: data.playlistId ?? "",
    memberIds: data.memberIds ?? [],
    candidateIds: data.candidateIds ?? [],
    status:
      data.status === "matched" || data.status === "closed"
        ? data.status
        : "open",
    ...(data.matchedFilmId ? { matchedFilmId: data.matchedFilmId } : {}),
    createdAt: new Date(data.createdAt ?? 0),
  };
}

function toVote(data: DocumentData): Vote {
  return {
    uid: data.uid ?? "",
    filmId: data.filmId ?? "",
    liked: data.liked === true,
  };
}

// mélange de Fisher-Yates : chaque ordre a la même chance de sortir
function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// les règles ne laissent lire que les sessions dont on est membre : la requête
// filtre donc sur memberIds, et le tri par playlist et statut se fait ici
async function findOpenSession(
  playlistId: string,
  uid: string,
): Promise<MatchSession | undefined> {
  const snapshot = await getDocs(
    query(sessionsCollection, where("memberIds", "array-contains", uid)),
  );
  return snapshot.docs
    .map((d) => toSession(d.id, d.data()))
    .find(
      (session) =>
        session.playlistId === playlistId && session.status === "open",
    );
}

// une seule session ouverte par playlist : on rejoint celle qui existe,
// sinon on en crée une avec les films de la playlist, mélangés.
// le genre ne sert qu'à la création. renvoie l'identifiant de la session
export async function startSession(
  playlistId: string,
  uid: string,
  genre?: Genre,
): Promise<string> {
  const openSession = await findOpenSession(playlistId, uid);
  if (openSession) return openSession.id;

  const playlist = await getPlaylist(playlistId);
  if (!playlist) throw new Error("Cette playlist n'existe plus.");

  const films = genre
    ? playlist.entries.filter((entry) => entry.genres.includes(genre))
    : playlist.entries;
  if (films.length === 0) throw new Error("Aucun film à voter.");

  const reference = doc(sessionsCollection);
  await setDoc(reference, {
    playlistId,
    // les membres sont figés : quelqu'un qui rejoint la playlist ensuite
    // ne bloque pas le match
    memberIds: playlist.memberIds,
    candidateIds: shuffle(films.map((entry) => entry.filmId)),
    status: "open",
    createdAt: Date.now(),
  });
  return reference.id;
}

// la session en temps réel ; null si elle n'existe pas ou si on n'en est pas membre
export function subscribeToSession(
  sessionId: string,
  onChange: (session: MatchSession | null) => void,
  onError: () => void,
) {
  return onSnapshot(
    doc(sessionsCollection, sessionId),
    (snapshot) =>
      onChange(
        snapshot.exists() ? toSession(snapshot.id, snapshot.data()) : null,
      ),
    (error: FirestoreError) =>
      error.code === "permission-denied" ? onChange(null) : onError(),
  );
}

// les votes de tous les membres, en temps réel
export function subscribeToVotes(
  sessionId: string,
  onChange: (votes: Vote[]) => void,
  onError: () => void,
) {
  return onSnapshot(
    votesOf(sessionId),
    (snapshot) => onChange(snapshot.docs.map((d) => toVote(d.data()))),
    onError,
  );
}

// l'identifiant {uid}_{filmId} donne un seul vote par membre et par film.
// après un « J'aime », on cherche un film aimé par tous les membres
export async function vote(
  sessionId: string,
  uid: string,
  filmId: string,
  liked: boolean,
) {
  await setDoc(doc(votesOf(sessionId), `${uid}_${filmId}`), {
    uid,
    filmId,
    liked,
    createdAt: Date.now(),
  });
  if (!liked) return;

  const sessionSnapshot = await getDoc(doc(sessionsCollection, sessionId));
  if (!sessionSnapshot.exists()) return;
  const session = toSession(sessionSnapshot.id, sessionSnapshot.data());

  const votesSnapshot = await getDocs(votesOf(sessionId));
  const winner = computeMatch(
    votesSnapshot.docs.map((d) => toVote(d.data())),
    session.memberIds,
  );
  if (!winner) return;

  try {
    await updateDoc(doc(sessionsCollection, sessionId), {
      status: "matched",
      matchedFilmId: winner,
    });
  } catch (error) {
    // les règles refusent un match dans une session qui n'est plus ouverte :
    // un autre membre vient de l'écrire, le match n'est écrit qu'une fois
    if ((error as FirestoreError).code !== "permission-denied") throw error;
  }
}

// seule une session ouverte se ferme ; une session matched est déjà terminée
export async function closeSession(sessionId: string) {
  await updateDoc(doc(sessionsCollection, sessionId), { status: "closed" });
}

// « Nouvelle session » : ferme l'ancienne si besoin, puis en lance une autre
export async function restartSession(
  session: MatchSession,
  uid: string,
  genre?: Genre,
): Promise<string> {
  if (session.status === "open") await closeSession(session.id);
  return startSession(session.playlistId, uid, genre);
}
