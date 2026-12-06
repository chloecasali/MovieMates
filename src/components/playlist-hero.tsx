import Ionicons from "@expo/vector-icons/Ionicons";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type PressableProps,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/avatar";
import { AppText } from "@/components/ui/app-text";
import type { Playlist } from "@/models/playlist";
import { theme } from "@/theme";

type PlaylistHeroProps = {
  playlist: Playlist;
  count: number;
  memberNames: string[];
  onBack: () => void;
  onOptions: () => void;
  onInvite: () => void;
  inviting: boolean;
  onMatch: () => void;
  matching: boolean;
  onAdd: () => void;
};

const MAX_AVATARS = 4;

const filmCount = (n: number) => `${n} film${n > 1 ? "s" : ""}`;

// "Eva et Thomas", "Eva, Thomas et Léa", "Eva, Thomas et 3 autres"
function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  if (names.length <= 3) {
    return `${names.slice(0, -1).join(", ")} et ${names[names.length - 1]}`;
  }
  return `${names.slice(0, 2).join(", ")} et ${names.length - 2} autres`;
}

// bouton rond de 44 : retour et options
export function RoundIconButton({
  icon,
  label,
  ...props
}: PressableProps & {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      style={({ pressed }) => [styles.roundButton, pressed && styles.pressed]}
      {...props}
    >
      <Ionicons name={icon} size={22} color={theme.colors.text} />
    </Pressable>
  );
}

// en-tête de la maquette « Playlist partagée » ;
// une playlist perso n'a ni membres, ni invitation, ni bouton Matcher
export function PlaylistHero({
  playlist,
  count,
  memberNames,
  onBack,
  onOptions,
  onInvite,
  inviting,
  onMatch,
  matching,
  onAdd,
}: PlaylistHeroProps) {
  const insets = useSafeAreaInsets();
  const shared = playlist.visibility === "shared";

  return (
    <View style={[styles.hero, { paddingTop: insets.top + theme.spacing[8] }]}>
      <View style={styles.topBar}>
        <RoundIconButton icon="chevron-back" label="Retour" onPress={onBack} />
        <RoundIconButton
          icon="ellipsis-horizontal"
          label="Options de la playlist"
          onPress={onOptions}
        />
      </View>

      <View style={styles.titleBlock}>
        <AppText style={styles.kicker}>
          {shared ? "Playlist partagée" : "Playlist perso"}
        </AppText>
        <AppText style={styles.title} accessibilityRole="header">
          {playlist.name}
        </AppText>
        <AppText style={styles.muted}>{filmCount(count)}</AppText>
        {playlist.description ? (
          <AppText style={styles.muted}>{playlist.description}</AppText>
        ) : null}
      </View>

      {shared ? (
        <View style={styles.membersRow}>
          <View style={styles.avatars}>
            {memberNames.slice(0, MAX_AVATARS).map((name, index) => (
              <View
                key={`${name}-${index}`}
                style={[styles.avatarRing, index > 0 && styles.avatarOverlap]}
              >
                <Avatar name={name} size={28} />
              </View>
            ))}
          </View>
          <AppText style={styles.memberNames} numberOfLines={1}>
            {joinNames(memberNames)}
          </AppText>
          {playlist.inviteCode ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Inviter"
              accessibilityState={{ busy: inviting }}
              disabled={inviting}
              onPress={onInvite}
              style={({ pressed }) => [
                styles.inviteButton,
                pressed && styles.pressed,
              ]}
            >
              {inviting ? (
                <ActivityIndicator size="small" color={theme.colors.text} />
              ) : (
                <Ionicons
                  name="person-add-outline"
                  size={16}
                  color={theme.colors.text}
                />
              )}
              <AppText style={styles.inviteLabel}>Inviter</AppText>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      <View style={styles.actions}>
        {shared ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Matcher"
            accessibilityState={{ busy: matching, disabled: matching }}
            disabled={matching}
            onPress={onMatch}
            style={({ pressed }) => [
              styles.action,
              styles.matchAction,
              (pressed || matching) && styles.pressed,
            ]}
          >
            {matching ? (
              <ActivityIndicator color={theme.colors.onPrimary} />
            ) : (
              <Ionicons
                name="shuffle-outline"
                size={20}
                color={theme.colors.onPrimary}
              />
            )}
            <AppText style={styles.matchLabel}>Matcher</AppText>
          </Pressable>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ajouter des films"
          onPress={onAdd}
          style={({ pressed }) => [
            styles.action,
            styles.addAction,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons name="add" size={20} color={theme.colors.text} />
          <AppText style={styles.addLabel}>Ajouter</AppText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    gap: theme.spacing[18],
    paddingHorizontal: theme.spacing.screen,
    paddingBottom: theme.spacing[20],
    backgroundColor: theme.colors.surfaceSelected,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  roundButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.06)",
  },
  pressed: { opacity: 0.7 },
  titleBlock: { gap: theme.spacing[6] },
  kicker: {
    color: theme.colors.muted,
    fontSize: theme.typography.size[12],
    fontWeight: theme.typography.weight.semibold,
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  title: {
    fontSize: theme.typography.size[30],
    fontWeight: theme.typography.weight.extrabold,
    letterSpacing: -0.6,
  },
  muted: { color: theme.colors.muted, fontSize: theme.typography.size[14] },
  membersRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[10],
  },
  avatars: { flexDirection: "row" },
  // anneau de la couleur du fond : les pastilles se chevauchent proprement
  avatarRing: {
    borderWidth: 2,
    borderColor: theme.colors.surfaceSelected,
    borderRadius: 16,
  },
  avatarOverlap: { marginLeft: -theme.spacing[8] },
  memberNames: {
    flex: 1,
    color: theme.colors.muted,
    fontSize: theme.typography.size[13],
  },
  inviteButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[6],
    paddingHorizontal: theme.spacing[14],
    borderRadius: theme.radius[18],
    borderWidth: 1,
    borderColor: theme.colors.borderInput,
  },
  inviteLabel: {
    fontSize: theme.typography.size[13],
    fontWeight: theme.typography.weight.semibold,
  },
  actions: { flexDirection: "row", gap: theme.spacing[10] },
  action: {
    flex: 1,
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing[8],
    borderRadius: theme.radius[14],
  },
  matchAction: { backgroundColor: theme.colors.primaryBackground },
  addAction: { backgroundColor: "rgba(255, 255, 255, 0.08)" },
  matchLabel: {
    color: theme.colors.onPrimary,
    fontSize: theme.typography.size[15],
    fontWeight: theme.typography.weight.semibold,
  },
  addLabel: {
    fontSize: theme.typography.size[15],
    fontWeight: theme.typography.weight.semibold,
  },
});
