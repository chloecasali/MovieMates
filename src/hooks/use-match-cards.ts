import { useState } from "react";

import { usePlaylist } from "@/hooks/use-playlist";
import { useMembers } from "@/hooks/useMembers";
import {
  remainingCandidates,
  type MatchCandidate,
  type MatchSession,
  type Vote,
} from "@/models/match";
import { vote } from "@/services/sessions";

// Contrôleur de la pile : les films de la session que l'utilisateur n'a pas
// encore votés, sa progression, et l'envoi d'un vote.
export function useMatchCards(
  session: MatchSession,
  votes: Vote[],
  userId: string,
) {
  // les cartes reprennent l'instantané des films de la playlist
  const { state } = usePlaylist(session.playlistId);
  const members = useMembers(session.memberIds);
  const [voteError, setVoteError] = useState<string | null>(null);

  const names = new Map(
    members.map((member) => [
      member.uid,
      member.displayName?.trim() || "un membre",
    ]),
  );
  const nameOf = (uid: string) =>
    uid === userId ? "vous" : (names.get(uid) ?? "un membre");

  const entries = state.status === "success" ? state.entries : [];
  const cards = remainingCandidates(session, entries, votes, userId, nameOf);

  const total = session.candidateIds.length;
  const candidates = new Set(session.candidateIds);
  const done = votes.filter(
    (item) => item.uid === userId && candidates.has(item.filmId),
  ).length;

  const swipe = (card: MatchCandidate, liked: boolean) => {
    setVoteError(null);
    vote(session.id, userId, card.filmId, liked).catch(() =>
      setVoteError("Vote non enregistré. Vérifiez votre connexion."),
    );
  };

  return {
    loading: state.status === "loading",
    cards,
    done,
    total,
    voteError,
    swipe,
  };
}
