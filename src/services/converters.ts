import type { DocumentData } from "firebase/firestore";
import type { MatchSession, Vote } from "@/models/match";

// Seul endroit qui connaît les noms de champs Firestore des sessions et votes.
export function toSession(id: string, data: DocumentData): MatchSession {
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

export function toVote(data: DocumentData): Vote {
  return {
    uid: data.uid ?? "",
    filmId: data.filmId ?? "",
    liked: data.liked === true,
  };
}
