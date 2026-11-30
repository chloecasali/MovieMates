import { Stack, useLocalSearchParams } from "expo-router";
import { FlatList, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { Screen } from "@/components/ui/screen";
import { StatusMessage } from "@/components/ui/status-message";
import { usePlaylist } from "@/hooks/use-playlist";
import { GENRE_TYPE_LABELS } from "@/models/film";
import { Playlist, PlaylistEntry } from "@/models/playlist";
import { theme } from "@/theme";

// en-tête sombre, comme le reste de l'appli
const headerOptions = {
  headerStyle: { backgroundColor: theme.colors.background },
  headerTintColor: theme.colors.text,
  headerShadowVisible: false,
};

const keyExtractor = (entry: PlaylistEntry) => entry.filmId;

// "2010 · Science-fiction" : année et genre principal, comme sur FilmCard
function entrySubtitle(entry: PlaylistEntry): string {
  return [entry.year, GENRE_TYPE_LABELS[entry.genres[0] ?? "autre"]]
    .filter(Boolean)
    .join(" · ");
}

const filmCount = (n: number) => `${n} film${n > 1 ? "s" : ""}`;

function EntryRow({ entry }: { entry: PlaylistEntry }) {
  return (
    <View style={styles.row}>
      <AppText style={styles.filmTitle}>{entry.title}</AppText>
      <AppText variant="caption">{entrySubtitle(entry)}</AppText>
    </View>
  );
}

const renderItem = ({ item }: { item: PlaylistEntry }) => (
  <EntryRow entry={item} />
);

function PlaylistHeader({
  playlist,
  count,
}: {
  playlist: Playlist;
  count: number;
}) {
  return (
    <View style={styles.header}>
      {playlist.description ? (
        <AppText style={styles.description}>{playlist.description}</AppText>
      ) : null}
      <AppText variant="caption">
        {playlist.visibility === "shared" ? "Partagée" : "Privée"} ·{" "}
        {filmCount(count)}
      </AppText>
    </View>
  );
}

export default function PlaylistScreen() {
  // l'écran ne reçoit que l'identifiant et recharge la playlist :
  // l'adresse /playlists/{id} marche aussi en lien direct ou après F5
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, reload } = usePlaylist(id);
  const title = state.status === "success" ? state.playlist.name : "Playlist";

  return (
    <Screen>
      <Stack.Screen options={{ ...headerOptions, title }} />
      {state.status === "loading" ? (
        <StatusMessage kind="loading" message="Chargement de la playlist…" />
      ) : state.status === "not-found" ? (
        <StatusMessage kind="empty" message="Cette playlist est introuvable." />
      ) : state.status === "error" ? (
        <StatusMessage kind="error" message={state.message} onRetry={reload} />
      ) : (
        <FlatList
          data={state.entries}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          ListHeaderComponent={
            <PlaylistHeader
              playlist={state.playlist}
              count={state.entries.length}
            />
          }
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <StatusMessage
              kind="empty"
              message="Aucun film dans cette playlist."
            />
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: theme.spacing[12], paddingBottom: theme.spacing[24] },
  header: { gap: theme.spacing[6], paddingTop: theme.spacing[16] },
  description: { color: theme.colors.muted },
  row: {
    gap: theme.spacing[6],
    padding: theme.spacing[16],
    borderRadius: theme.radius[16],
    backgroundColor: theme.colors.surface,
  },
  filmTitle: {
    fontSize: theme.typography.size[16],
    fontWeight: theme.typography.weight.bold,
  },
});
