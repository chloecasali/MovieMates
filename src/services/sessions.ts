import {
  collection,
  deleteField,
  doc,
  getDocs,
  onSnapshot,
  runTransaction,
  setDoc,
  updateDoc,
  type FirestoreError,
  type Transaction,
} from "firebase/firestore";
import type { Genre } from "@/models/film";
import {
  canStartMatch,
  computeMatch,
  hasMatchMembers,
  type MatchSession,
  type Vote,
} from "@/models/match";
import { db } from "@/services/firebase";
import { toSession, toVote } from "@/services/converters";
import { getPlaylist } from "@/services/playlists";

const sessionsCollection = collection(db, "sessions");

function votesOf(sessionId: string) {
  return collection(db, "sessions", sessionId, "votes");
}

function sessionLock(playlistId: string) {
  return doc(db, "sessionLocks", playlistId);
}

// Le document de verrou est commun à tous les lancements de cette playlist.
// Chaque lancement le lit dans sa transaction avant de créer une session.
async function openSession(
  transaction: Transaction,
  playlistId: string,
): Promise<MatchSession | undefined> {
  const lockSnapshot = await transaction.get(sessionLock(playlistId));
  if (!lockSnapshot.exists()) return undefined;

  const sessionId = lockSnapshot.data().sessionId;
  if (typeof sessionId !== "string") return undefined;

  const sessionSnapshot = await transaction.get(
    doc(sessionsCollection, sessionId),
  );
  if (!sessionSnapshot.exists()) return undefined;

  const session = toSession(sessionSnapshot.id, sessionSnapshot.data());
  return session.playlistId === playlistId && session.status === "open"
    ? session
    : undefined;
}

// Mélange de Fisher-Yates : chaque ordre a la même chance de sortir.
function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// Renvoie la session ouverte existante, ou en crée une seule par playlist.
// Le verrou est un document déterministe lu et écrit dans la même transaction.
export async function startSession(
  playlistId: string,
  uid: string,
  genre?: Genre,
): Promise<string> {
  const playlist = await getPlaylist(playlistId);
  if (!playlist) throw new Error("Cette playlist n'existe plus.");
  if (!playlist.memberIds.includes(uid)) {
    throw new Error("Vous ne faites pas partie de cette playlist.");
  }

  const currentSession = await runTransaction(db, (transaction) =>
    openSession(transaction, playlistId),
  );
  if (currentSession) {
    if (!currentSession.memberIds.includes(uid)) {
      throw new Error("Cette session a commencé avant votre arrivée.");
    }
    if (
      new Set(currentSession.memberIds).size < 2 ||
      new Set(currentSession.candidateIds).size < 2
    ) {
      throw new Error(
        "Cette session ne contient pas assez de membres ou de films.",
      );
    }
    return currentSession.id;
  }

  if (!hasMatchMembers(playlist)) {
    throw new Error("Le match exige une playlist partagée avec 2 membres.");
  }

  const films = genre
    ? playlist.entries.filter((entry) => entry.genres.includes(genre))
    : playlist.entries;
  if (!canStartMatch(playlist, films.length)) {
    throw new Error("Ajoutez au moins 2 films à cette playlist.");
  }

  const sessionReference = doc(sessionsCollection);
  const candidateIds = shuffle(films.map((entry) => entry.filmId));

  return runTransaction(db, async (transaction) => {
    // Deux lancements concurrents lisent le même verrou : le second réessaie
    // après le premier et rejoint alors la session créée.
    const existingSession = await openSession(transaction, playlistId);
    if (existingSession) {
      if (!existingSession.memberIds.includes(uid)) {
        throw new Error("Cette session a commencé avant votre arrivée.");
      }
      if (
        new Set(existingSession.memberIds).size < 2 ||
        new Set(existingSession.candidateIds).size < 2
      ) {
        throw new Error(
          "Cette session ne contient pas assez de membres ou de films.",
        );
      }
      return existingSession.id;
    }

    const createdAt = Date.now();
    transaction.set(sessionReference, {
      playlistId,
      // Les membres sont figés au lancement.
      memberIds: playlist.memberIds,
      candidateIds,
      status: "open",
      createdAt,
    });
    transaction.set(sessionLock(playlistId), {
      playlistId,
      sessionId: sessionReference.id,
      updatedAt: createdAt,
    });
    return sessionReference.id;
  });
}

export function watchSession(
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

// Suit le verrou courant d'une playlist, sa session et les votes associés.
// Tous ses membres découvrent ainsi les résultats au même moment.
export function watchPlaylistMatch(
  playlistId: string,
  onChange: (session: MatchSession | null, votes: Vote[]) => void,
  onError: () => void,
) {
  let currentSessionId: string | null = null;
  let currentSession: MatchSession | null = null;
  let currentVotes: Vote[] = [];
  let stopSession = () => {};
  let stopVotes = () => {};

  const emit = () => onChange(currentSession, currentVotes);

  const stopLock = onSnapshot(
    sessionLock(playlistId),
    (snapshot) => {
      const sessionId = snapshot.exists()
        ? snapshot.data().sessionId
        : undefined;
      if (typeof sessionId !== "string") {
        currentSessionId = null;
        stopSession();
        stopVotes();
        stopSession = () => {};
        stopVotes = () => {};
        currentSession = null;
        currentVotes = [];
        emit();
        return;
      }
      if (sessionId === currentSessionId) return;

      currentSessionId = sessionId;
      stopSession();
      stopVotes();
      currentSession = null;
      currentVotes = [];
      stopSession = watchSession(
        sessionId,
        (session) => {
          if (currentSessionId !== sessionId) return;
          currentSession = session;
          emit();
        },
        onError,
      );
      stopVotes = watchVotes(
        sessionId,
        (votes) => {
          if (currentSessionId !== sessionId) return;
          currentVotes = votes;
          emit();
        },
        onError,
      );
    },
    onError,
  );

  return () => {
    currentSessionId = null;
    stopLock();
    stopSession();
    stopVotes();
  };
}

export function watchVotes(
  sessionId: string,
  onChange: (votes: Vote[]) => void,
  onError: () => void,
) {
  return onSnapshot(
    votesOf(sessionId),
    (snapshot) => onChange(snapshot.docs.map((vote) => toVote(vote.data()))),
    onError,
  );
}

// Alias conservés pour les écrans qui utilisaient déjà ces noms.
export const subscribeToSession = watchSession;
export const subscribeToVotes = watchVotes;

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

  // La lecture des votes suit l'écriture attendue ci-dessus. La transaction
  // ci-dessous protège ensuite l'état de la session au moment du match.
  const votesSnapshot = await getDocs(votesOf(sessionId));
  const votes = votesSnapshot.docs.map((document) => toVote(document.data()));
  const sessionReference = doc(sessionsCollection, sessionId);
  await runTransaction(db, async (transaction) => {
    const sessionSnapshot = await transaction.get(sessionReference);
    if (!sessionSnapshot.exists()) return;

    const session = toSession(sessionSnapshot.id, sessionSnapshot.data());
    if (session.status !== "open") return;

    const winner = computeMatch(votes, session.memberIds);
    if (!winner) return;

    // Toutes les lectures précèdent cette écriture. Si la session est fermée
    // entre-temps, Firestore relance la transaction et ce statut est revérifié.
    transaction.update(sessionReference, {
      status: "matched",
      matchedFilmId: winner,
    });
  });
}

export async function closeSession(sessionId: string) {
  await updateDoc(doc(sessionsCollection, sessionId), {
    status: "closed",
    matchedFilmId: deleteField(),
  });
}

export async function restartSession(
  session: MatchSession,
  uid: string,
  genre?: Genre,
): Promise<string> {
  if (session.status !== "closed") await closeSession(session.id);
  return startSession(session.playlistId, uid, genre);
}
