import { router } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, SectionList, StyleSheet, View } from "react-native";

import { EmptyState } from "@/components/empty-state";
import { PlaylistRow } from "@/components/playlist-row";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Screen } from "@/components/ui/screen";
import { StatusMessage } from "@/components/ui/status-message";
import { usePlaylistsContext } from "@/hooks/use-playlists-context";
import {
  groupPlaylists,
  type Playlist,
  type PlaylistSection,
} from "@/models/playlist";
import { theme } from "@/theme";

type PlaylistFilter = "all" | "shared" | "personal";

const FILTERS: { id: PlaylistFilter; label: string }[] = [
  { id: "all", label: "Toutes" },
  { id: "shared", label: "Partagées" },
  { id: "personal", label: "Perso" },
];

const keyExtractor = (playlist: Playlist) => playlist.id;

const openPlaylist = (id: string) =>
  router.push({ pathname: "/playlists/[id]", params: { id } });

const renderItem = ({ item }: { item: Playlist }) => (
  <PlaylistRow playlist={item} onPress={openPlaylist} />
);

function playlistCountLabel(count: number): string {
  return `${count} playlist${count === 1 ? "" : "s"}`;
}

function renderSectionHeader({ section }: { section: PlaylistSection }) {
  // Le titre général en haut de liste représente cette première section.
  if (section.title === "Mes playlists") return null;

  return (
    <View style={styles.sharedHeader}>
      <AppText style={styles.sectionTitle}>{section.title}</AppText>
      <AppText variant="caption">
        {playlistCountLabel(section.data.length)}
      </AppText>
    </View>
  );
}

export default function Playlists() {
  const { state, userId, reload } = usePlaylistsContext();
  const [filter, setFilter] = useState<PlaylistFilter>("all");

  // le regroupement reste dans le modèle ; l'écran applique seulement le filtre choisi
  const groupedSections = useMemo(
    () =>
      state.status === "success" && userId
        ? groupPlaylists(state.playlists, userId)
        : [],
    [state, userId],
  );

  const sections = useMemo(() => {
    if (filter === "all") return groupedSections;

    return groupedSections
      .map((section) => ({
        ...section,
        data: section.data.filter((playlist) =>
          filter === "shared"
            ? playlist.visibility === "shared"
            : playlist.visibility === "private",
        ),
      }))
      .filter((section) => section.data.length > 0);
  }, [filter, groupedSections]);

  const visibleCount = sections.reduce(
    (count, section) => count + section.data.length,
    0,
  );

  const emptyTitle =
    filter === "shared"
      ? "Aucune playlist partagée"
      : filter === "personal"
        ? "Aucune playlist perso"
        : "Aucune playlist";

  return (
    <Screen>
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
          ItemSeparatorComponent={PlaylistSeparator}
          ListHeaderComponent={
            <View style={styles.listHeader}>
              <View style={styles.titleRow}>
                <AppText
                  style={styles.title}
                  accessibilityRole="header"
                  numberOfLines={1}
                >
                  Mes playlists
                </AppText>
                <AppText variant="caption">
                  {playlistCountLabel(visibleCount)}
                </AppText>
              </View>
              <Button
                label="Rejoindre une playlist"
                variant="secondary"
                onPress={() => router.push("/join")}
              />
              <Button
                label="Nouvelle playlist"
                onPress={() => router.push("/playlists/new")}
              />
              <View style={styles.filters}>
                {FILTERS.map((item) => {
                  const selected = filter === item.id;
                  return (
                    <Pressable
                      key={item.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => setFilter(item.id)}
                      style={({ pressed }) => [
                        styles.filterChip,
                        selected && styles.selectedFilterChip,
                        pressed && styles.pressedFilterChip,
                      ]}
                    >
                      <AppText
                        style={[
                          styles.filterLabel,
                          selected && styles.selectedFilterLabel,
                        ]}
                      >
                        {item.label}
                      </AppText>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          }
          contentContainerStyle={styles.list}
          stickySectionHeadersEnabled={false}
          ListEmptyComponent={
            <EmptyState
              icon="albums-outline"
              title={emptyTitle}
              message="Les playlists correspondantes apparaîtront ici."
            />
          }
        />
      )}
    </Screen>
  );
}

function PlaylistSeparator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  list: {
    flexGrow: 1,
    paddingTop: theme.spacing[18],
    paddingBottom: theme.spacing[24],
  },
  listHeader: { gap: theme.spacing[14], paddingBottom: theme.spacing[18] },
  titleRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: theme.spacing[8],
  },
  title: {
    color: theme.colors.text,
    fontSize: theme.typography.size[18],
    fontWeight: theme.typography.weight.bold,
  },
  filters: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[8],
  },
  filterChip: {
    minHeight: 36,
    justifyContent: "center",
    paddingHorizontal: theme.spacing[14],
    borderWidth: 1,
    borderColor: theme.colors.borderStrong,
    borderRadius: theme.radius[20],
    backgroundColor: theme.colors.background,
  },
  selectedFilterChip: {
    borderColor: theme.colors.text,
    backgroundColor: theme.colors.text,
  },
  pressedFilterChip: { opacity: 0.8 },
  filterLabel: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size[13],
    fontWeight: theme.typography.weight.medium,
  },
  selectedFilterLabel: { color: theme.colors.background, fontWeight: "700" },
  sharedHeader: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    paddingTop: theme.spacing[16],
    paddingBottom: theme.spacing[10],
  },
  sectionTitle: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size[14],
    fontWeight: theme.typography.weight.semibold,
  },
  separator: { height: theme.spacing[10] },
});
