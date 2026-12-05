import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import { Poster } from "@/components/poster";
import { AppText } from "@/components/ui/app-text";
import { GENRE_TYPE_LABELS } from "@/models/film";
import type { PlaylistEntry } from "@/models/playlist";
import { theme } from "@/theme";

type EntryRowProps = {
  entry: PlaylistEntry;
  addedByName: string;
};

function entrySubtitle(entry: PlaylistEntry): string {
  return [entry.year, GENRE_TYPE_LABELS[entry.genres[0] ?? "autre"]]
    .filter(Boolean)
    .join(" · ");
}

// ligne de la maquette « Playlist partagée » : petite affiche, titre, infos
export function EntryRow({ entry, addedByName }: EntryRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Ouvrir la fiche de ${entry.title}`}
      onPress={() =>
        router.push({
          pathname: "/films/[id]",
          params: { id: entry.filmId },
        })
      }
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Poster
        id={entry.filmId}
        title={entry.title}
        uri={entry.coverUrl}
        width={48}
      />
      <View style={styles.details}>
        <AppText style={styles.filmTitle} numberOfLines={2}>
          {entry.title}
        </AppText>
        <AppText style={styles.meta} numberOfLines={1}>
          {entrySubtitle(entry)}
        </AppText>
        <AppText variant="caption" numberOfLines={1}>
          Ajouté par {addedByName}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[14],
    paddingVertical: theme.spacing[8],
  },
  pressed: { opacity: 0.7 },
  details: { flex: 1, minWidth: 0, gap: theme.spacing[2] },
  filmTitle: {
    fontSize: theme.typography.size[15],
    fontWeight: theme.typography.weight.semibold,
  },
  meta: { color: theme.colors.muted, fontSize: theme.typography.size[13] },
});
