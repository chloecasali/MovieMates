import { useEffect } from "react";
import {
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { MemberList } from "@/components/member-list";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import type { PlaylistMember } from "@/hooks/use-members";
import type { Playlist } from "@/models/playlist";
import { theme } from "@/theme";

type PlaylistOptionsSheetProps = {
  visible: boolean;
  playlist: Playlist;
  members: PlaylistMember[];
  isOwner: boolean;
  onClose: () => void;
  onRename: () => void;
  onDelete: () => void;
  onLeave: () => void;
  onRemoveMember: (member: PlaylistMember) => void;
};

// panneau du bouton « ⋯ » : code d'invitation, membres et actions.
// Une vue posée par-dessus l'écran, pas un Modal : la boîte de confirmation
// (elle, un Modal) peut s'ouvrir juste après sans conflit sur iOS
export function PlaylistOptionsSheet({
  visible,
  playlist,
  members,
  isOwner,
  onClose,
  onRename,
  onDelete,
  onLeave,
  onRemoveMember,
}: PlaylistOptionsSheetProps) {
  const insets = useSafeAreaInsets();

  // bouton retour d'Android : ferme le panneau au lieu de quitter l'écran
  useEffect(() => {
    if (!visible) return;
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        onClose();
        return true;
      },
    );
    return () => subscription.remove();
  }, [visible, onClose]);

  if (!visible) return null;

  const shared = playlist.visibility === "shared";

  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Fermer les options"
        onPress={onClose}
        style={styles.backdrop}
      />
      <View
        style={[
          styles.sheet,
          { paddingBottom: insets.bottom + theme.spacing[16] },
        ]}
      >
        <ScrollView contentContainerStyle={styles.content}>
          <AppText style={styles.title} accessibilityRole="header">
            Options de la playlist
          </AppText>
          {shared && playlist.inviteCode ? (
            <View style={styles.codeBlock}>
              <AppText variant="caption">Code d’invitation</AppText>
              <AppText selectable style={styles.code}>
                {playlist.inviteCode}
              </AppText>
            </View>
          ) : null}
          {shared ? (
            <MemberList
              members={members}
              ownerId={playlist.ownerId}
              canRemoveMembers={isOwner}
              onRemoveMember={onRemoveMember}
            />
          ) : null}
          <View style={styles.actions}>
            {isOwner ? (
              <Button
                label="Renommer la playlist"
                variant="secondary"
                onPress={onRename}
              />
            ) : null}
            {isOwner ? (
              <Button
                label="Supprimer la playlist"
                variant="secondary"
                onPress={onDelete}
              />
            ) : (
              <Button
                label="Quitter la playlist"
                variant="secondary"
                onPress={onLeave}
              />
            )}
            <Button label="Fermer" variant="ghost" onPress={onClose} />
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: theme.colors.overlay },
  sheet: {
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    maxHeight: "80%",
    borderTopLeftRadius: theme.radius[24],
    borderTopRightRadius: theme.radius[24],
    backgroundColor: theme.colors.surface,
  },
  content: {
    gap: theme.spacing[14],
    paddingHorizontal: theme.spacing.screen,
    paddingTop: theme.spacing[20],
  },
  title: {
    fontSize: theme.typography.size[18],
    fontWeight: theme.typography.weight.bold,
  },
  codeBlock: {
    gap: theme.spacing[4],
    padding: theme.spacing[14],
    borderRadius: theme.radius[14],
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  code: {
    fontSize: theme.typography.size[20],
    fontWeight: theme.typography.weight.bold,
    letterSpacing: 2,
  },
  actions: { gap: theme.spacing[10], paddingTop: theme.spacing[8] },
});
