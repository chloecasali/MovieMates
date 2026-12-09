import { EmptyState } from "@/components/empty-state";
import { PlaylistRow } from "@/components/playlist-row";
import { SkeletonList } from "@/components/skeleton";
import { AppText } from "@/components/ui/app-text";
import { Screen } from "@/components/ui/screen";
import { StatusMessage } from "@/components/ui/status-message";
import { useMembers } from "@/hooks/use-members";
import { usePlaylistFilmCounts } from "@/hooks/use-playlist-film-counts";
import { usePlaylistsContext } from "@/hooks/use-playlists-context";
import { useProfile } from "@/hooks/use-profile";
import type { Playlist } from "@/models/playlist";
import { theme } from "@/theme";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, Pressable, StyleSheet, View } from "react-native";

type PlaylistFilter = "all" | "shared" | "personal";

const FILTERS: { id: PlaylistFilter; label: string }[] = [
  { id: "all", label: "Toutes" },
  { id: "shared", label: "Partagées" },
  { id: "personal", label: "Perso" },
];

const EMPTY_PLAYLISTS: Playlist[] = [];

const keyExtractor = (playlist: Playlist) => playlist.id;
const playlistCountLabel = (count: number) =>
  count + " playlist" + (count === 1 ? "" : "s");

const openPlaylist = (id: string) =>
  router.push({ pathname: "/playlists/[id]", params: { id } });

export default function Playlists() {
  const { state, userId, reload } = usePlaylistsContext();
  const [filter, setFilter] = useState<PlaylistFilter>("all");
  const [createMenuOpen, setCreateMenuOpen] = useState(false);
  const playlists =
    state.status === "success" ? state.playlists : EMPTY_PLAYLISTS;
  const profile = useProfile(userId);
  const greetingName =
    profile.state.status === "success"
      ? profile.state.profile.displayName.trim()
      : "";
  const playlistIds = useMemo(
    () => playlists.map((playlist) => playlist.id),
    [playlists],
  );
  const filmCounts = usePlaylistFilmCounts(playlistIds);
  const memberIds = useMemo(
    () => [...new Set(playlists.flatMap((playlist) => playlist.memberIds))],
    [playlists],
  );
  const members = useMembers(memberIds);
  const memberNameById = useMemo(
    () =>
      new Map(
        members.map((member) => [
          member.uid,
          member.displayName?.trim() || member.email.split("@")[0],
        ]),
      ),
    [members],
  );

  const visiblePlaylists = useMemo(
    () =>
      playlists.filter((playlist) =>
        filter === "all"
          ? true
          : filter === "shared"
            ? playlist.visibility === "shared"
            : playlist.visibility === "private",
      ),
    [filter, playlists],
  );

  const emptyTitle =
    filter === "shared"
      ? "Aucune playlist partagée"
      : filter === "personal"
        ? "Aucune playlist perso"
        : "Aucune playlist";

  const header = (
    <View style={styles.listHeader}>
      <View style={styles.heroCard}>
        <View style={styles.intro}>
          <AppText style={styles.greeting}>
            Salut{greetingName ? " " + greetingName : ""}
          </AppText>
          <AppText style={styles.heroTitle} accessibilityRole="header">
            Qu&apos;est-ce qu&apos;on regarde ce soir ?
          </AppText>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Lancer un match"
          onPress={() => router.navigate("/(tabs)/match")}
          style={({ pressed }) => [
            styles.matchButton,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons
            name="shuffle-outline"
            size={42}
            color={theme.colors.onPrimary}
          />
          <View style={styles.matchCopy}>
            <AppText style={styles.matchTitle}>Lancer un match</AppText>
            <AppText style={styles.matchDescription}>
              Swipez à plusieurs jusqu&apos;au film parfait
            </AppText>
          </View>
          <Ionicons
            name="chevron-forward"
            size={22}
            color={theme.colors.onPrimary}
          />
        </Pressable>
      </View>

      <View style={styles.sectionHeader}>
        <AppText style={styles.sectionTitle} accessibilityRole="header">
          Mes playlists
        </AppText>
        <AppText variant="caption">
          {state.status === "success"
            ? playlistCountLabel(visiblePlaylists.length)
            : "playlists"}
        </AppText>
      </View>

      <View style={styles.filters}>
        {FILTERS.map((item) => {
          const selected = filter === item.id;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              accessibilityState={{ selected }}
              onPress={() => setFilter(item.id)}
              style={({ pressed }) => [
                styles.filterChip,
                selected && styles.selectedFilterChip,
                pressed && styles.pressed,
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
  );

  return (
    <Screen maxContentWidth={960}>
      <FlatList
        data={visiblePlaylists}
        keyExtractor={keyExtractor}
        renderItem={({ item }) => (
          <PlaylistRow
            playlist={item}
            filmCount={filmCounts[item.id]}
            memberNameById={memberNameById}
            onPress={openPlaylist}
          />
        )}
        ItemSeparatorComponent={PlaylistSeparator}
        ListHeaderComponent={header}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          state.status === "loading" ? (
            <SkeletonList variant="playlist" count={4} />
          ) : state.status === "error" ? (
            <StatusMessage
              kind="error"
              message={state.message}
              onRetry={reload}
            />
          ) : (
            <EmptyState
              icon="albums-outline"
              title={emptyTitle}
              message="Les playlists correspondantes apparaîtront ici."
            />
          )
        }
      />
      <View pointerEvents="box-none" style={styles.fabLayer}>
        {createMenuOpen ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Fermer le menu"
            onPress={() => setCreateMenuOpen(false)}
            style={styles.menuDismissLayer}
          />
        ) : null}
        {createMenuOpen ? (
          <View style={styles.actionMenu}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Créer une playlist"
              onPress={() => {
                setCreateMenuOpen(false);
                router.push("/playlists/new");
              }}
              style={({ pressed }) => [
                styles.menuOption,
                pressed && styles.menuOptionPressed,
              ]}
            >
              <Ionicons
                name="add-circle-outline"
                size={20}
                color={theme.colors.textSecondary}
              />
              <AppText style={styles.menuLabel}>Créer une playlist</AppText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Rejoindre une playlist"
              onPress={() => {
                setCreateMenuOpen(false);
                router.push("/join");
              }}
              style={({ pressed }) => [
                styles.menuOption,
                pressed && styles.menuOptionPressed,
              ]}
            >
              <Ionicons
                name="person-add-outline"
                size={20}
                color={theme.colors.textSecondary}
              />
              <AppText style={styles.menuLabel}>Rejoindre une playlist</AppText>
            </Pressable>
          </View>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            createMenuOpen
              ? "Fermer le menu"
              : "Créer ou rejoindre une playlist"
          }
          accessibilityState={{ expanded: createMenuOpen }}
          onPress={() => setCreateMenuOpen((open) => !open)}
          style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
        >
          <Ionicons
            name={createMenuOpen ? "close" : "add"}
            size={30}
            color={theme.colors.background}
          />
        </Pressable>
      </View>
    </Screen>
  );
}

function PlaylistSeparator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  list: {
    flexGrow: 1,
    paddingTop: theme.spacing[12],
    paddingBottom: 92,
  },
  listHeader: { gap: theme.spacing[20], paddingBottom: theme.spacing[8] },
  heroCard: {
    gap: theme.spacing[20],
    padding: theme.spacing[20],
    borderRadius: theme.radius[28],
    backgroundColor: theme.colors.surface,
  },
  intro: { gap: theme.spacing[6] },
  greeting: { color: theme.colors.muted, fontSize: theme.typography.size[14] },
  heroTitle: {
    fontSize: theme.typography.size[30],
    lineHeight: 34,
    fontWeight: theme.typography.weight.extrabold,
    letterSpacing: -0.5,
  },
  matchButton: {
    minHeight: 92,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[14],
    paddingHorizontal: theme.spacing[16],
    paddingVertical: theme.spacing[14],
    borderRadius: theme.radius[20],
    backgroundColor: theme.colors.primaryBackground,
  },
  matchCopy: { flex: 1, gap: theme.spacing[4] },
  matchTitle: {
    color: theme.colors.onPrimary,
    fontSize: theme.typography.size[16],
    fontWeight: theme.typography.weight.bold,
  },
  matchDescription: {
    color: theme.colors.onPrimary,
    fontSize: theme.typography.size[13],
    lineHeight: 18,
    opacity: 0.9,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing[8],
  },
  sectionTitle: {
    fontSize: theme.typography.size[20],
    fontWeight: theme.typography.weight.bold,
  },
  filters: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[8],
  },
  filterChip: {
    minHeight: 44,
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
  filterLabel: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size[13],
    fontWeight: theme.typography.weight.medium,
  },
  selectedFilterLabel: { color: theme.colors.background, fontWeight: "700" },
  separator: { height: theme.spacing[10] },
  fabLayer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 5,
  },
  menuDismissLayer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1,
  },
  actionMenu: {
    position: "absolute",
    right: theme.spacing[16],
    bottom: 92,
    minWidth: 232,
    paddingVertical: theme.spacing[6],
    borderWidth: 1,
    borderColor: theme.colors.borderStrong,
    borderRadius: theme.radius[16],
    backgroundColor: theme.colors.surface,
    shadowColor: "#000000",
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
    zIndex: 2,
  },
  menuOption: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[12],
    paddingHorizontal: theme.spacing[14],
  },
  menuOptionPressed: { backgroundColor: theme.colors.surfaceSelected },
  menuLabel: {
    color: theme.colors.text,
    fontSize: theme.typography.size[14],
    fontWeight: theme.typography.weight.medium,
  },
  addButton: {
    position: "absolute",
    right: theme.spacing[16],
    bottom: theme.spacing[24],
    width: 60,
    height: 60,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 30,
    backgroundColor: theme.colors.text,
    shadowColor: "#000000",
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
    zIndex: 3,
  },
  pressed: { opacity: 0.8 },
});
