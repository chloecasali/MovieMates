import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { theme } from "@/theme";

type MatchProgressProps = {
  playlistName: string;
  // films déjà votés par l'utilisateur, sur le total de la session
  done: number;
  total: number;
  members: { uid: string; name: string; done: number }[];
  onQuit: () => void;
};

// Vue pure : en-tête de l'écran de swipe (maquette Swipe) : quitter,
// nom de la playlist, « Film 3 sur 24 » et barre de progression
export function MatchProgress({
  playlistName,
  done,
  total,
  members,
  onQuit,
}: MatchProgressProps) {
  // le film affiché est le suivant de ceux déjà votés
  const current = Math.min(done + 1, total);
  const ratio = total > 0 ? Math.min(done / total, 1) : 0;

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Quitter le match"
          onPress={onQuit}
          style={({ pressed }) => [styles.quit, pressed && styles.pressed]}
        >
          <Ionicons name="close" size={20} color={theme.colors.text} />
        </Pressable>
        <View style={styles.texts}>
          <AppText style={styles.name} numberOfLines={1}>
            {playlistName}
          </AppText>
          <AppText style={styles.step}>
            Film {current} sur {total}
          </AppText>
        </View>
      </View>
      <View
        style={styles.track}
        accessibilityRole="progressbar"
        accessibilityLabel="Votre progression"
        accessibilityValue={{ min: 0, max: total, now: done }}
      >
        <View style={[styles.bar, { width: `${ratio * 100}%` }]} />
      </View>
      <View style={styles.members}>
        {members.map((member) => {
          const memberRatio = total > 0 ? Math.min(member.done / total, 1) : 0;
          return (
            <View key={member.uid} style={styles.member}>
              <View style={styles.memberHeading}>
                <AppText style={styles.memberName} numberOfLines={1}>
                  {member.name}
                </AppText>
                <AppText style={styles.memberCount}>
                  {member.done}/{total}
                </AppText>
              </View>
              <View
                style={styles.memberTrack}
                accessibilityRole="progressbar"
                accessibilityLabel={`Progression de ${member.name}`}
                accessibilityValue={{ min: 0, max: total, now: member.done }}
              >
                <View
                  style={[styles.memberBar, { width: `${memberRatio * 100}%` }]}
                />
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: theme.spacing[14], paddingTop: theme.spacing[8] },
  row: { flexDirection: "row", alignItems: "center", gap: theme.spacing[12] },
  quit: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius[22],
    backgroundColor: theme.colors.surface,
  },
  pressed: { opacity: 0.8 },
  texts: { flex: 1, minWidth: 0, gap: theme.spacing[2] },
  name: {
    fontSize: theme.typography.size[15],
    fontWeight: theme.typography.weight.semibold,
  },
  step: { color: theme.colors.muted, fontSize: theme.typography.size[12] },
  track: {
    height: 4,
    overflow: "hidden",
    borderRadius: 2,
    backgroundColor: theme.colors.border,
  },
  bar: { height: 4, backgroundColor: theme.colors.primary },
  members: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing[8],
  },
  member: {
    flexBasis: "45%",
    flexGrow: 1,
    gap: theme.spacing[4],
    padding: theme.spacing[8],
    borderRadius: theme.radius[10],
    backgroundColor: theme.colors.surface,
  },
  memberHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: theme.spacing[6],
  },
  memberName: {
    flex: 1,
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size[11],
  },
  memberCount: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size[11],
  },
  memberTrack: {
    height: 3,
    overflow: "hidden",
    borderRadius: 2,
    backgroundColor: theme.colors.border,
  },
  memberBar: { height: 3, backgroundColor: theme.colors.primary },
});
