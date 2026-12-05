import { EmptyState } from "@/components/empty-state";
import { MatchProgress } from "@/components/match-progress";
import { MatchResult } from "@/components/match-result";
import { NoMatch } from "@/components/no-match";
import { SwipeDeck } from "@/components/swipe-deck";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Screen } from "@/components/ui/screen";
import { StatusMessage } from "@/components/ui/status-message";
import { useMatchCards } from "@/hooks/use-match-cards";
import { usePlaylistsContext } from "@/hooks/use-playlists-context";
import {
  isFinished,
  rankByLikes,
  type MatchSession,
  type Vote,
} from "@/models/match";
import type { Playlist } from "@/models/playlist";
import {
  restartSession,
  startSession,
  watchPlaylistMatch,
} from "@/services/sessions";
import { theme } from "@/theme";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

type WatchedSession = {
  loaded: boolean;
  session: MatchSession | null;
  votes: Vote[];
  error: boolean;
};

const emptyWatchedSession = (): WatchedSession => ({
  loaded: false,
  session: null,
  votes: [],
  error: false,
});

// Écran de swipe (maquette Swipe) : progression en haut, pile de cartes,
// et les votes envoyés à la session
function SwipeSession({
  session,
  votes,
  playlistName,
  userId,
}: {
  session: MatchSession;
  votes: Vote[];
  playlistName: string;
  userId: string;
}) {
  const { loading, cards, done, total, voteError, swipe } = useMatchCards(
    session,
    votes,
    userId,
  );

  if (loading) {
    return <StatusMessage kind="loading" message="Chargement des films…" />;
  }

  return (
    <View style={styles.swipe}>
      <MatchProgress
        playlistName={playlistName}
        done={done}
        total={total}
        // la session reste ouverte : on la retrouve en revenant sur l'onglet
        onQuit={() => router.navigate("/(tabs)/playlists")}
      />
      {voteError ? (
        <AppText style={styles.error} accessibilityRole="alert">
          {voteError}
        </AppText>
      ) : null}
      <SwipeDeck
        cards={cards}
        onSwipe={swipe}
        onOpenDetails={(card) =>
          router.push({ pathname: "/films/[id]", params: { id: card.filmId } })
        }
      />
    </View>
  );
}

function MatchSessionsView({
  playlists,
  userId,
}: {
  playlists: Playlist[];
  userId: string;
}) {
  const [sessions, setSessions] = useState<Record<string, WatchedSession>>({});
  const [attempt, setAttempt] = useState(0);
  const [workingAction, setWorkingAction] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const playlistIds = playlists.map((playlist) => playlist.id).join("|");

  useEffect(() => {
    const stops = playlists.map((playlist) => {
      const setSession = (session: MatchSession | null, votes: Vote[]) => {
        setSessions((current) => ({
          ...current,
          [playlist.id]: {
            loaded: true,
            session,
            votes,
            error: false,
          },
        }));
      };

      return watchPlaylistMatch(playlist.id, setSession, () =>
        setSessions((current) => ({
          ...current,
          [playlist.id]: {
            ...(current[playlist.id] ?? emptyWatchedSession()),
            loaded: true,
            error: true,
          },
        })),
      );
    });

    return () => stops.forEach((stop) => stop());
    // The keyed parent remounts this view when the playlist list changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playlistIds, attempt]);

  const loaded = playlists.every((playlist) => sessions[playlist.id]?.loaded);
  const hasError = playlists.some((playlist) => sessions[playlist.id]?.error);
  const active = playlists
    .map((playlist) => ({
      playlist,
      watched: sessions[playlist.id],
    }))
    .filter(
      (item): item is { playlist: Playlist; watched: WatchedSession } =>
        !!item.watched?.session && item.watched.session.status !== "closed",
    )
    .sort(
      (a, b) =>
        b.watched.session!.createdAt.getTime() -
        a.watched.session!.createdAt.getTime(),
    )[0];

  const session = active?.watched.session;
  const votes = active?.watched.votes ?? [];
  const matchedFilmId = session?.matchedFilmId;
  const noMatch =
    session?.status === "open" && isFinished(votes, session)
      ? rankByLikes(votes).slice(0, 3)
      : null;

  const start = async (playlist: Playlist) => {
    setWorkingAction(playlist.id);
    setActionError("");
    try {
      await startSession(playlist.id, userId);
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Impossible de démarrer la session. Réessayez.",
      );
    } finally {
      setWorkingAction(null);
    }
  };

  const restart = async (currentSession: MatchSession) => {
    setWorkingAction(currentSession.id);
    setActionError("");
    try {
      await restartSession(currentSession, userId);
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Impossible de démarrer une nouvelle session. Réessayez.",
      );
    } finally {
      setWorkingAction(null);
    }
  };

  if (!loaded) {
    return <StatusMessage kind="loading" message="Recherche d’une session…" />;
  }

  if (hasError) {
    return (
      <StatusMessage
        kind="error"
        message="Impossible de charger les sessions."
        onRetry={() => {
          setSessions({});
          setAttempt((current) => current + 1);
        }}
      />
    );
  }

  if (workingAction && (session?.status === "closed" || !session)) {
    return (
      <StatusMessage kind="loading" message="Préparation de la session…" />
    );
  }

  if (session?.status === "matched" && matchedFilmId) {
    return (
      <MatchResult
        movieId={matchedFilmId}
        onRestart={() => void restart(session)}
        restarting={workingAction === session.id}
        restartError={actionError}
      />
    );
  }

  if (session?.status === "open" && noMatch) {
    return (
      <NoMatch
        ranking={noMatch}
        onRestart={() => void restart(session)}
        restarting={workingAction === session.id}
        restartError={actionError}
      />
    );
  }

  if (session?.status === "open" && active) {
    return (
      <SwipeSession
        session={session}
        votes={votes}
        playlistName={active.playlist.name}
        userId={userId}
      />
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.list}>
      <View style={styles.heading}>
        <AppText style={styles.title} accessibilityRole="header">
          Match
        </AppText>
        <AppText style={styles.message}>
          Choisissez une playlist pour lancer une session.
        </AppText>
      </View>
      {actionError ? (
        <AppText style={styles.error} accessibilityRole="alert">
          {actionError}
        </AppText>
      ) : null}
      {playlists.map((playlist) => {
        const closedSession =
          sessions[playlist.id]?.session?.status === "closed";
        return (
          <View key={playlist.id} style={styles.playlistCard}>
            <View style={styles.playlistDetails}>
              <AppText style={styles.playlistName} numberOfLines={2}>
                {playlist.name}
              </AppText>
              <AppText variant="caption">
                {closedSession ? "Session terminée" : "Prête à jouer"}
              </AppText>
            </View>
            <Button
              label={workingAction === playlist.id ? "Préparation…" : "Lancer"}
              onPress={() => void start(playlist)}
              loading={workingAction === playlist.id}
              disabled={workingAction !== null}
            />
          </View>
        );
      })}
      {playlists.length === 0 ? (
        <EmptyState
          icon="albums-outline"
          title="Aucune playlist"
          message="Créez ou rejoignez une playlist pour lancer un match."
        />
      ) : null}
      {workingAction ? (
        <StatusMessage kind="loading" message="Préparation de la session…" />
      ) : null}
    </ScrollView>
  );
}

export default function Match() {
  const { state, userId, reload } = usePlaylistsContext();

  if (state.status === "loading") {
    return (
      <Screen>
        <StatusMessage kind="loading" message="Chargement des playlists…" />
      </Screen>
    );
  }

  if (state.status === "error") {
    return (
      <Screen>
        <StatusMessage kind="error" message={state.message} onRetry={reload} />
      </Screen>
    );
  }

  return (
    <Screen>
      {userId ? (
        <MatchSessionsView
          key={state.playlists.map((playlist) => playlist.id).join("|")}
          playlists={state.playlists}
          userId={userId}
        />
      ) : (
        <StatusMessage
          kind="info"
          message="Connectez-vous pour lancer un match."
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    flexGrow: 1,
    gap: theme.spacing[12],
    paddingTop: theme.spacing[12],
    paddingBottom: theme.spacing[24],
  },
  heading: { gap: theme.spacing[8], paddingBottom: theme.spacing[8] },
  title: {
    fontSize: theme.typography.size[30],
    fontWeight: theme.typography.weight.extrabold,
  },
  message: { color: theme.colors.muted, fontSize: theme.typography.size[15] },
  progress: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing[12],
    paddingVertical: theme.spacing[24],
  },
  playlistCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing[12],
    padding: theme.spacing[14],
    borderRadius: theme.radius[16],
    backgroundColor: theme.colors.surface,
  },
  playlistDetails: { flex: 1, gap: theme.spacing[4] },
  playlistName: {
    fontSize: theme.typography.size[17],
    fontWeight: theme.typography.weight.semibold,
  },
  error: { color: theme.colors.primary },
  swipe: { flex: 1 },
});
