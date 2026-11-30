import { SectionList, StyleSheet, View } from "react-native";

import { EmptyState } from "@/components/empty-state";
import { AppText } from "@/components/ui/app-text";
import { Screen } from "@/components/ui/screen";
import { StatusMessage } from "@/components/ui/status-message";
import { DEMO_USER_ID } from "@/data/playlists";
import { usePlaylists } from "@/hooks/use-playlists";
import { groupPlaylists, Playlist, PlaylistSection } from "@/models/playlist";
import { theme } from "@/theme";

const keyExtractor = (playlist: Playlist) => playlist.id;

function PlaylistCard({ playlist }: { playlist: Playlist }) {
  return (
    <View style={styles.card}>
      <AppText style={styles.name}>{playlist.name}</AppText>
      {playlist.description ? (
        <AppText style={styles.description}>{playlist.description}</AppText>
      ) : null}
      <AppText variant="caption">
        {playlist.visibility === "shared" ? "Partagée" : "Privée"}
      </AppText>
    </View>
  );
}

const renderItem = ({ item }: { item: Playlist }) => (
  <PlaylistCard playlist={item} />
);

const renderSectionHeader = ({ section }: { section: PlaylistSection }) => (
  <AppText style={styles.sectionTitle}>{section.title}</AppText>
);

export default function Playlists() {
  const { state, reload } = usePlaylists();

  // le regroupement vient du modèle : l'écran ne fait que l'afficher
  // en attendant la connexion, l'utilisateur est celui des données de test
  const sections =
    state.status === "success"
      ? groupPlaylists(state.playlists, DEMO_USER_ID)
      : [];

  return (
    <Screen>
      <AppText variant="title" style={styles.title} accessibilityRole="header">
        Playlists
      </AppText>
      {state.status === "loading" ? (
        <StatusMessage kind="loading" message="Chargement des playlists…" />
      ) : state.status === "error" ? (
        <StatusMessage kind="error" message={state.message} onRetry={reload} />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          renderSectionHeader={renderSectionHeader}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <EmptyState
              icon="albums-outline"
              title="Aucune playlist"
              message="Tes playlists apparaîtront ici."
            />
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { paddingTop: theme.spacing[12], paddingBottom: theme.spacing[6] },
  list: { gap: theme.spacing[12], paddingBottom: theme.spacing[24] },
  // fond opaque : sur ios, le titre de section reste collé en haut au défilement
  sectionTitle: {
    paddingTop: theme.spacing[12],
    color: theme.colors.muted,
    fontSize: theme.typography.size[13],
    fontWeight: theme.typography.weight.bold,
    textTransform: "uppercase",
    backgroundColor: theme.colors.background,
  },
  card: {
    gap: theme.spacing[6],
    padding: theme.spacing[16],
    borderRadius: theme.radius[16],
    backgroundColor: theme.colors.surface,
  },
  name: {
    fontSize: theme.typography.size[18],
    fontWeight: theme.typography.weight.bold,
  },
  description: { color: theme.colors.muted },
});
