import { EmptyState } from "@/components/empty-state";
import { MatchProgress } from "@/components/match-progress";
import { MatchResult } from "@/components/match-result";
import { NoMatch } from "@/components/no-match";
import { SkeletonList } from "@/components/skeleton";
import { SwipeDeck } from "@/components/swipe-deck";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Screen } from "@/components/ui/screen";
import { StatusMessage } from "@/components/ui/status-message";
import { useMatchSession } from "@/hooks/use-match-session";
import { usePlaylistsContext } from "@/hooks/use-playlists-context";
import {
  canStartMatch,
  hasMatchMembers,
  isFinished,
  rankByLikes,
  type MatchSession,
} from "@/models/match";
import type { Playlist } from "@/models/playlist";
import { subscribeToEntries } from "@/services/playlists";
import { restartSession, startSession } from "@/services/sessions";
import { theme } from "@/theme";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

type EntryCount = { status: "error" } | { status: "ready"; count: number };

function MatchPlaylistPicker({
  playlists,
  busyId,
  actionError,
  onLaunch,
}: {
  playlists: Playlist[];
  busyId: string | null;
  actionError: string;
  onLaunch: (playlist: Playlist) => void;
}) {
  const eligible = playlists.filter(hasMatchMembers);
  const eligibleIdsKey = JSON.stringify(
    eligible.map((playlist) => playlist.id),
  );
  const [entryCountState, setEntryCounts] = useState<{
    key: string;
    counts: Record<string, EntryCount>;
  }>({ key: "", counts: {} });
  const [retryAttempt, setRetryAttempt] = useState(0);
  const entryCounts =
    entryCountState.key === eligibleIdsKey ? entryCountState.counts : {};

  useEffect(() => {
    let active = true;
    const playlistIds = JSON.parse(eligibleIdsKey) as string[];
    const stops = playlistIds.map((playlistId) =>
      subscribeToEntries(
        playlistId,
        (entries) => {
          if (!active) return;
          setEntryCounts((current) => {
            const counts = current.key === eligibleIdsKey ? current.counts : {};
            return {
              key: eligibleIdsKey,
              counts: {
                ...counts,
                [playlistId]: { status: "ready", count: entries.length },
              },
            };
          });
        },
        () => {
          if (!active) return;
          setEntryCounts((current) => {
            const counts = current.key === eligibleIdsKey ? current.counts : {};
            return {
              key: eligibleIdsKey,
              counts: { ...counts, [playlistId]: { status: "error" } },
            };
          });
        },
      ),
    );

    return () => {
      active = false;
      stops.forEach((stop) => stop());
    };
  }, [eligibleIdsKey, retryAttempt]);

  const retryEntryCounts = () => {
    setEntryCounts({ key: eligibleIdsKey, counts: {} });
    setRetryAttempt((current) => current + 1);
  };

  return (
    <ScrollView contentContainerStyle={styles.list}>
      <View style={styles.heading}>
        <AppText style={styles.title} accessibilityRole="header">
          Match
        </AppText>
        <AppText style={styles.message}>
          Choisissez une playlist partagée pour lancer ou rejoindre une session.
        </AppText>
      </View>
      {actionError ? (
        <AppText style={styles.error} accessibilityRole="alert">
          {actionError}
        </AppText>
      ) : null}
      {eligible.map((playlist) => {
        const entryCount = entryCounts[playlist.id];
        const ready = entryCount?.status === "ready";
        const available = ready && canStartMatch(playlist, entryCount.count);
        const description =
          entryCount?.status === "error"
            ? "Impossible de vérifier les films de cette playlist."
            : !ready
              ? "Vérification des films…"
              : entryCount.count < 2
                ? `Ajoutez encore ${2 - entryCount.count} film${2 - entryCount.count > 1 ? "s" : ""}.`
                : `${playlist.memberIds.length} membres · ${entryCount.count} films`;

        return (
          <View key={playlist.id} style={styles.playlistCard}>
            <View style={styles.playlistDetails}>
              <AppText style={styles.playlistName} numberOfLines={2}>
                {playlist.name}
              </AppText>
              <AppText
                variant="caption"
                accessibilityRole={
                  entryCount?.status === "error" ? "alert" : undefined
                }
              >
                {description}
              </AppText>
              {entryCount?.status === "error" ? (
                <Button
                  label="Réessayer"
                  variant="secondary"
                  onPress={retryEntryCounts}
                />
              ) : null}
            </View>
            <Button
              label={
                busyId === playlist.id ? "Préparation…" : "Lancer / rejoindre"
              }
              onPress={() => onLaunch(playlist)}
              loading={busyId === playlist.id}
              disabled={!available || busyId !== null}
            />
          </View>
        );
      })}
      {eligible.length === 0 ? (
        <EmptyState
          icon="albums-outline"
          title={
            playlists.length === 0
              ? "Aucune playlist"
              : "Aucune playlist partagée"
          }
          message={
            playlists.length === 0
              ? "Créez ou rejoignez une playlist partagée pour lancer un match."
              : "Une playlist doit être partagée avec au moins 2 membres."
          }
        />
      ) : null}
      {busyId ? (
        <StatusMessage kind="loading" message="Préparation de la session…" />
      ) : null}
    </ScrollView>
  );
}

function ActiveMatchSession({
  playlist,
  userId,
  onExit,
}: {
  playlist: Playlist;
  userId: string;
  onExit: () => void;
}) {
  const {
    loading,
    error,
    session,
    votes,
    remaining,
    memberProgress,
    done,
    total,
    voteError,
    swipe,
    retry,
  } = useMatchSession(playlist.id, userId);
  const [restarting, setRestarting] = useState(false);
  const [restartError, setRestartError] = useState("");

  const restart = async (currentSession: MatchSession) => {
    setRestarting(true);
    setRestartError("");
    try {
      await restartSession(currentSession, userId);
    } catch (restartFailure) {
      setRestartError(
        restartFailure instanceof Error
          ? restartFailure.message
          : "Impossible de démarrer une nouvelle session. Réessayez.",
      );
    } finally {
      setRestarting(false);
    }
  };

  if (loading) {
    return <StatusMessage kind="loading" message="Chargement de la session…" />;
  }

  if (error) {
    return (
      <StatusMessage
        kind="error"
        message="Impossible de charger la session."
        onRetry={retry}
      />
    );
  }

  if (!session) {
    return (
      <View style={styles.missingSession}>
        <StatusMessage
          kind="info"
          message="Aucune session ouverte pour cette playlist."
        />
        <Button label="Retour aux playlists" onPress={onExit} />
      </View>
    );
  }

  const matchedFilmId = session.matchedFilmId;
  if (session.status === "matched" && matchedFilmId) {
    return (
      <MatchResult
        movieId={matchedFilmId}
        onRestart={() => void restart(session)}
        restarting={restarting}
        restartError={restartError}
      />
    );
  }

  if (session.status === "open" && isFinished(votes, session)) {
    return (
      <NoMatch
        ranking={rankByLikes(votes).slice(0, 3)}
        onRestart={() => void restart(session)}
        restarting={restarting}
        restartError={restartError}
      />
    );
  }

  if (session.status === "closed") {
    return (
      <StatusMessage kind="loading" message="Préparation de la session…" />
    );
  }

  return (
    <View style={styles.swipe}>
      <MatchProgress
        playlistName={playlist.name}
        done={done}
        total={total}
        members={memberProgress}
        onQuit={onExit}
      />
      {voteError ? (
        <AppText style={styles.error} accessibilityRole="alert">
          {voteError}
        </AppText>
      ) : null}
      <SwipeDeck
        cards={remaining}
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
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(
    null,
  );
  const [workingAction, setWorkingAction] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const selectedPlaylist = playlists.find(
    (playlist) => playlist.id === selectedPlaylistId,
  );

  const start = async (playlist: Playlist) => {
    setWorkingAction(playlist.id);
    setActionError("");
    try {
      await startSession(playlist.id, userId);
      setSelectedPlaylistId(playlist.id);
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

  if (selectedPlaylistId && selectedPlaylist) {
    return (
      <ActiveMatchSession
        key={selectedPlaylist.id}
        playlist={selectedPlaylist}
        userId={userId}
        onExit={() => setSelectedPlaylistId(null)}
      />
    );
  }

  return (
    <MatchPlaylistPicker
      playlists={playlists}
      busyId={workingAction}
      actionError={actionError}
      onLaunch={(playlist) => void start(playlist)}
    />
  );
}

export default function Match() {
  const { state, userId, reload } = usePlaylistsContext();

  if (state.status === "loading") {
    return (
      <Screen maxContentWidth={720}>
        <SkeletonList variant="playlist" count={3} />
      </Screen>
    );
  }

  if (state.status === "error") {
    return (
      <Screen maxContentWidth={720}>
        <StatusMessage kind="error" message={state.message} onRetry={reload} />
      </Screen>
    );
  }

  return (
    <Screen maxContentWidth={720}>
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
  missingSession: { flex: 1, gap: theme.spacing[12] },
});
