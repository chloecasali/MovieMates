import { Pressable, StyleSheet } from "react-native";

import { AppText } from "@/components/ui/app-text";
import type { Playlist } from "@/models/playlist";
import { theme } from "@/theme";

type PlaylistRowProps = {
  playlist: Playlist;
  onPress: (id: string) => void;
};

export function PlaylistRow({ playlist, onPress }: PlaylistRowProps) {
  return (
    <Pressable
      onPress={() => onPress(playlist.id)}
      accessibilityRole="button"
      accessibilityLabel={`Ouvrir la playlist ${playlist.name}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <AppText style={styles.name}>{playlist.name}</AppText>
      {playlist.description ? (
        <AppText style={styles.description}>{playlist.description}</AppText>
      ) : null}
      <AppText variant="caption">
        {playlist.visibility === "shared" ? "Partagée" : "Privée"}
      </AppText>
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
  pressed: { backgroundColor: theme.colors.surfaceSelected },
  name: {
    fontSize: theme.typography.size[18],
    fontWeight: theme.typography.weight.bold,
  },
  description: { color: theme.colors.muted },
});
