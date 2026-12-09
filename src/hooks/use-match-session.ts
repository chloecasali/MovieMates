import { useEffect, useState } from "react";

import { useMembers } from "@/hooks/use-members";
import {
  remainingCandidates,
  type MatchCandidate,
  type MatchSession,
  type Vote,
} from "@/models/match";
import type { PlaylistEntry } from "@/models/playlist";
import { subscribeToEntries } from "@/services/playlists";
import { vote, watchPlaylistMatch } from "@/services/sessions";

type WatchedMatch = {
  loaded: boolean;
  entriesLoaded: boolean;
  session: MatchSession | null;
  votes: Vote[];
  entries: PlaylistEntry[];
  error: boolean;
};

type MemberProgress = {
  uid: string;
  name: string;
  done: number;
};

const emptyMatch = (): WatchedMatch => ({
  loaded: false,
  entriesLoaded: false,
  session: null,
  votes: [],
  entries: [],
  error: false,
});

// Assemble la session suivie, ses votes et les films restants depuis
// l'instantané des entrées de la playlist.
export function useMatchSession(playlistId: string, userId: string) {
  const [watchedState, setWatchedState] = useState<{
    key: string;
    value: WatchedMatch;
  }>({ key: "", value: emptyMatch() });
  const [attempt, setAttempt] = useState(0);
  const [voteErrorState, setVoteErrorState] = useState<{
    key: string;
    message: string | null;
  }>({ key: "", message: null });
  const watchKey = JSON.stringify([playlistId, attempt]);
  const watched =
    watchedState.key === watchKey ? watchedState.value : emptyMatch();
  const voteError =
    voteErrorState.key === watchKey ? voteErrorState.message : null;

  useEffect(() => {
    let active = true;

    const markError = () => {
      if (active) {
        setWatchedState((current) => {
          const value = current.key === watchKey ? current.value : emptyMatch();
          return {
            key: watchKey,
            value: { ...value, loaded: true, error: true },
          };
        });
      }
    };

    const stopMatch = watchPlaylistMatch(
      playlistId,
      (session, votes) => {
        if (!active) return;
        setWatchedState((current) => {
          const value = current.key === watchKey ? current.value : emptyMatch();
          return {
            key: watchKey,
            value: { ...value, loaded: true, session, votes },
          };
        });
      },
      markError,
    );
    const stopEntries = subscribeToEntries(
      playlistId,
      (entries) => {
        if (!active) return;
        setWatchedState((current) => {
          const value = current.key === watchKey ? current.value : emptyMatch();
          return {
            key: watchKey,
            value: { ...value, entriesLoaded: true, entries },
          };
        });
      },
      markError,
    );

    return () => {
      active = false;
      stopMatch();
      stopEntries();
    };
  }, [playlistId, attempt, watchKey]);

  const members = useMembers(watched.session?.memberIds ?? []);
  const names = new Map(
    members.map((member) => [
      member.uid,
      member.displayName?.trim() || "un membre",
    ]),
  );
  const nameOf = (uid: string) =>
    uid === userId ? "Vous" : (names.get(uid) ?? "un membre");
  const candidateIds = new Set(watched.session?.candidateIds ?? []);
  const total = watched.session?.candidateIds.length ?? 0;
  const memberProgress: MemberProgress[] = (
    watched.session?.memberIds ?? []
  ).map((uid) => ({
    uid,
    name: nameOf(uid),
    done: new Set(
      watched.votes
        .filter((item) => item.uid === uid && candidateIds.has(item.filmId))
        .map((item) => item.filmId),
    ).size,
  }));
  const done =
    memberProgress.find((member) => member.uid === userId)?.done ?? 0;
  const remaining = watched.session
    ? remainingCandidates(
        watched.session,
        watched.entries,
        watched.votes,
        userId,
        nameOf,
      )
    : [];

  const swipe = (card: MatchCandidate, liked: boolean) => {
    if (!watched.session) return;
    setVoteErrorState({ key: watchKey, message: null });
    vote(watched.session.id, userId, card.filmId, liked).catch(() =>
      setVoteErrorState({
        key: watchKey,
        message: "Vote non enregistré. Vérifiez votre connexion.",
      }),
    );
  };

  return {
    loading: !watched.loaded || (!!watched.session && !watched.entriesLoaded),
    error: watched.error,
    session: watched.session,
    votes: watched.votes,
    remaining,
    memberProgress,
    done,
    total,
    voteError,
    swipe,
    retry: () => setAttempt((current) => current + 1),
  };
}
