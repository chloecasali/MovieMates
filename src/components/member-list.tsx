import { Pressable, StyleSheet, View } from "react-native";

import { Avatar } from "@/components/avatar";
import { AppText } from "@/components/ui/app-text";
import type { PlaylistMember } from "@/hooks/use-members";
import { theme } from "@/theme";

type MemberListProps = {
  members: PlaylistMember[];
  ownerId: string;
  canRemoveMembers: boolean;
  onRemoveMember: (member: PlaylistMember) => void;
};

function memberName(member: PlaylistMember): string {
  return member.displayName?.trim() || member.email?.split("@")[0] || "Membre";
}

export function MemberList({
  members,
  ownerId,
  canRemoveMembers,
  onRemoveMember,
}: MemberListProps) {
  return (
    <View style={styles.section}>
      <View style={styles.heading}>
        <AppText style={styles.title} accessibilityRole="header">
          Membres
        </AppText>
        <AppText variant="caption">{members.length}</AppText>
      </View>
      <View style={styles.list}>
        {members.map((member) => {
          const name = memberName(member);
          const isOwner = member.uid === ownerId;

          return (
            <View key={member.uid} style={styles.row}>
              <Avatar name={name} size={40} />
              <View style={styles.details}>
                <AppText style={styles.name} numberOfLines={1}>
                  {name}
                </AppText>
                {isOwner ? (
                  <View style={styles.ownerBadge}>
                    <AppText style={styles.ownerLabel}>Propriétaire</AppText>
                  </View>
                ) : null}
              </View>
              {canRemoveMembers && !isOwner ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Retirer ${name} de la playlist`}
                  onPress={() => onRemoveMember(member)}
                  style={({ pressed }) => [
                    styles.removeButton,
                    pressed && styles.pressed,
                  ]}
                >
                  <AppText style={styles.removeLabel}>Retirer</AppText>
                </Pressable>
              ) : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: theme.spacing[10], paddingTop: theme.spacing[18] },
  heading: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
  },
  title: {
    color: theme.colors.text,
    fontSize: theme.typography.size[16],
    fontWeight: theme.typography.weight.semibold,
  },
  list: { gap: theme.spacing[8] },
  row: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[10],
  },
  details: { flex: 1, minWidth: 0, gap: theme.spacing[4] },
  name: { fontWeight: theme.typography.weight.medium },
  ownerBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: theme.spacing[8],
    paddingVertical: theme.spacing[2],
    borderRadius: theme.radius[20],
    backgroundColor: theme.colors.surfaceSelected,
  },
  ownerLabel: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size[11],
  },
  removeButton: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: theme.spacing[10],
  },
  pressed: { opacity: 0.7 },
  removeLabel: {
    color: theme.colors.primary,
    fontSize: theme.typography.size[13],
    fontWeight: theme.typography.weight.semibold,
  },
});
