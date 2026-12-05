import { Pressable, StyleSheet, View } from "react-native";

import { Avatar } from "@/components/avatar";
import { AppText } from "@/components/ui/app-text";
import type { Playlist } from "@/models/playlist";
import { theme } from "@/theme";

type PlaylistRowProps = {
  playlist: Playlist;
  filmCount?: number | null;
  memberNameById?: ReadonlyMap<string, string>;
  onPress: (id: string) => void;
};

export function PlaylistRow({
  playlist,
  filmCount,
  memberNameById,
  onPress,
}: PlaylistRowProps) {
  const memberIds = playlist.memberIds.slice(0, 3);
  const count = filmCount === undefined ? playlist.filmCount : filmCount;
  const filmLabel =
    count === null
      ? "films indisponibles"
      : count === undefined
        ? "Chargement des films…"
        : `${count} film${count === 1 ? "" : "s"}`;
  const visibilityLabel =
    playlist.visibility === "shared" ? "partagée" : "perso";

  return (
    <Pressable
      onPress={() => onPress(playlist.id)}
      accessibilityRole="button"
      accessibilityLabel={`Ouvrir la playlist ${playlist.name}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.details}>
        <AppText style={styles.name} numberOfLines={1}>
          {playlist.name}
        </AppText>
        <AppText variant="caption" numberOfLines={1}>
          {filmLabel} · {visibilityLabel}
        </AppText>
      </View>
      <View style={styles.avatars} accessibilityLabel="Membres de la playlist">
        {memberIds.map((memberId, index) => (
          <View
            key={memberId}
            style={[styles.avatarSlot, index > 0 && styles.avatarOverlap]}
          >
            <Avatar
              name={memberNameById?.get(memberId) ?? avatarName(memberId)}
              size={24}
            />
          </View>
        ))}
      </View>
    </Pressable>
  );
}

function avatarName(memberId: string): string {
  return memberId.startsWith("demo-") ? memberId.slice(5) : memberId;
}

const styles = StyleSheet.create({
  card: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[12],
    paddingHorizontal: theme.spacing[14],
    paddingVertical: theme.spacing[12],
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius[18],
    backgroundColor: theme.colors.surface,
  },
  pressed: { opacity: 0.78 },
  details: { flex: 1, minWidth: 0, gap: theme.spacing[4] },
  name: {
    fontSize: theme.typography.size[15],
    fontWeight: theme.typography.weight.semibold,
  },
  avatars: { flexDirection: "row", alignItems: "center" },
  avatarSlot: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: theme.colors.surface,
    borderRadius: 14,
    backgroundColor: theme.colors.surface,
  },
  avatarOverlap: { marginLeft: -8 },
});
