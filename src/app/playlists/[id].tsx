import { Stack, useLocalSearchParams } from "expo-router";
import { FlatList, StyleSheet, View } from "react-native";

import { EmptyState } from "@/components/empty-state";
import { EntryRow } from "@/components/EntryRow";
import { InviteButton } from "@/components/InviteButton";
import { AppText } from "@/components/ui/app-text";
import { Screen } from "@/components/ui/screen";
import { StatusMessage } from "@/components/ui/status-message";
import { usePlaylist } from "@/hooks/use-playlist";
import type { Playlist, PlaylistEntry } from "@/models/playlist";
import { theme } from "@/theme";

// en-tête sombre, comme le reste de l'appli
const headerOptions = {
  headerStyle: { backgroundColor: theme.colors.background },
  headerTintColor: theme.colors.text,
  headerShadowVisible: false,
};

const keyExtractor = (entry: PlaylistEntry) => entry.filmId;

const filmCount = (n: number) => `${n} film${n > 1 ? "s" : ""}`;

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
      {playlist.visibility === "shared" && playlist.inviteCode ? (
        <InviteButton code={playlist.inviteCode} />
      ) : null}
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
        <EmptyState
          icon="albums-outline"
          title="Playlist introuvable"
          message="Aucune playlist ne correspond à cet identifiant."
        />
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
            <EmptyState
              icon="film-outline"
              title="Aucun film pour l'instant"
              message="Les films ajoutés à cette playlist apparaîtront ici."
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
});
