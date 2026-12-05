import { router } from "expo-router";
import { Pressable, StyleSheet } from "react-native";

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
      <AppText style={styles.filmTitle}>{entry.title}</AppText>
      <AppText variant="caption">{entrySubtitle(entry)}</AppText>
      <AppText variant="caption">Ajouté par {addedByName}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: theme.spacing[6],
    padding: theme.spacing[16],
    borderRadius: theme.radius[16],
    backgroundColor: theme.colors.surface,
  },
  pressed: { opacity: 0.7 },
  filmTitle: {
    fontSize: theme.typography.size[16],
    fontWeight: theme.typography.weight.bold,
  },
});
