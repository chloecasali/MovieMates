import { router } from "expo-router";
import { useMemo } from "react";
import { SectionList, StyleSheet } from "react-native";

import { EmptyState } from "@/components/empty-state";
import { PlaylistRow } from "@/components/PlaylistRow";
import { AppText } from "@/components/ui/app-text";
import { Screen } from "@/components/ui/screen";
import { StatusMessage } from "@/components/ui/status-message";
import { DEMO_USER_ID } from "@/data/playlists";
import { usePlaylists } from "@/hooks/use-playlists";
import {
  groupPlaylists,
  type Playlist,
  type PlaylistSection,
} from "@/models/playlist";
import { theme } from "@/theme";

const keyExtractor = (playlist: Playlist) => playlist.id;

const openPlaylist = (id: string) =>
  router.push({ pathname: "/playlists/[id]", params: { id } });

const renderItem = ({ item }: { item: Playlist }) => (
  <PlaylistRow playlist={item} onPress={openPlaylist} />
);

const renderSectionHeader = ({ section }: { section: PlaylistSection }) => (
  <AppText style={styles.sectionTitle}>{section.title}</AppText>
);

export default function Playlists() {
  const { state, reload } = usePlaylists();

  // le regroupement vient du modèle : l'écran ne fait que l'afficher
  // en attendant la connexion, l'utilisateur est celui des données de test
  const sections = useMemo(
    () =>
      state.status === "success"
        ? groupPlaylists(state.playlists, DEMO_USER_ID)
        : [],
    [state],
  );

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
});
