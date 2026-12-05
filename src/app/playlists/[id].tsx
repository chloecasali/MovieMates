import { router, Stack, useLocalSearchParams } from "expo-router";
import { SetStateAction, useState } from "react";
import { FlatList, Modal, Pressable, StyleSheet, View } from "react-native";

import { EmptyState } from "@/components/empty-state";
import { EntryRow } from "@/components/EntryRow";
import { InviteButton } from "@/components/InviteButton";
import { MemberList } from "@/components/MemberList";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Screen } from "@/components/ui/screen";
import { StatusMessage } from "@/components/ui/status-message";
import { TextField } from "@/components/ui/text-field";
import { usePlaylist } from "@/hooks/use-playlist";
import { useAuth } from "@/hooks/useAuth";
import { useMembers, type PlaylistMember } from "@/hooks/useMembers";
import {
  validatePlaylistName,
  type Playlist,
  type PlaylistEntry,
} from "@/models/playlist";
import {
  deletePlaylist,
  leavePlaylist,
  PLAYLIST_NAME_MAX,
  removeMember,
  renamePlaylist,
} from "@/services/playlists";
import { theme } from "@/theme";

// en-tête sombre, comme le reste de l'appli
const headerOptions = {
  headerStyle: { backgroundColor: theme.colors.background },
  headerTintColor: theme.colors.text,
  headerShadowVisible: false,
  // flèche seule : sinon iOS affiche le nom du groupe « (tabs) »
  headerBackButtonDisplayMode: "minimal" as const,
};

const keyExtractor = (entry: PlaylistEntry) => entry.filmId;

const filmCount = (n: number) => `${n} film${n > 1 ? "s" : ""}`;

const renderItem = ({ item }: { item: PlaylistEntry }) => (
  <EntryRow entry={item} />
);

function PlaylistHeader({
  playlist,
  count,
  members,
  userId,
  onRequestAction,
}: {
  playlist: Playlist;
  count: number;
  members: PlaylistMember[];
  userId: string | null;
  onRequestAction: (action: PlaylistAction) => void;
}) {
  const isOwner = userId === playlist.ownerId;

  return (
    <View style={styles.header}>
      {playlist.description ? (
        <AppText style={styles.description}>{playlist.description}</AppText>
      ) : null}
      <AppText variant="caption">
        {playlist.visibility === "shared" ? "Partagée" : "Privée"} ·{" "}
        {filmCount(count)}
      </AppText>
      {playlist.visibility === "shared" && playlist.inviteCode ? (
        <InviteButton code={playlist.inviteCode} />
      ) : null}
      <MemberList
        members={members}
        ownerId={playlist.ownerId}
        canRemoveMembers={isOwner}
        onRemoveMember={(member) => onRequestAction({ type: "remove", member })}
      />
      {isOwner ? (
        <Button
          label="Renommer la playlist"
          variant="secondary"
          onPress={() => onRequestAction({ type: "rename" })}
        />
      ) : null}
      {isOwner ? (
        <Button
          label="Supprimer la playlist"
          variant="secondary"
          onPress={() => onRequestAction({ type: "delete" })}
        />
      ) : (
        <Button
          label="Quitter la playlist"
          variant="secondary"
          onPress={() => onRequestAction({ type: "leave" })}
        />
      )}
    </View>
  );
}

type PlaylistAction =
  | { type: "rename" }
  | { type: "leave" }
  | { type: "delete" }
  | { type: "remove"; member: PlaylistMember };

function actionCopy(action: PlaylistAction) {
  if (action.type === "rename") {
    return {
      title: "Renommer la playlist",
      message: "Le nouveau nom s'affiche aussitôt chez tous les membres.",
      confirmLabel: "Enregistrer",
    };
  }
  if (action.type === "delete") {
    return {
      title: "Supprimer la playlist ?",
      message:
        "La playlist et ses films seront supprimés pour tous les membres.",
      confirmLabel: "Supprimer",
    };
  }

  if (action.type === "leave") {
    return {
      title: "Quitter la playlist ?",
      message: "Vous n'aurez plus accès à cette playlist.",
      confirmLabel: "Quitter",
    };
  }

  const name = action.member.displayName?.trim() || "ce membre";
  return {
    title: "Retirer ce membre ?",
    message: `${name} n'aura plus accès à cette playlist.`,
    confirmLabel: "Retirer",
  };
}

export default function PlaylistScreen() {
  // l'écran ne reçoit que l'identifiant et recharge la playlist :
  // l'adresse /playlists/{id} marche aussi en lien direct ou après F5
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, reload } = usePlaylist(id);
  const auth = useAuth();
  const userId = auth.status === "signedIn" ? auth.user.uid : null;
  const members = useMembers(
    state.status === "success" ? state.playlist.memberIds : [],
  );
  const [pendingAction, setPendingAction] = useState<PlaylistAction | null>(
    null,
  );
  const [isActing, setIsActing] = useState(false);
  const [actionError, setActionError] = useState("");
  const [newName, setNewName] = useState("");
  const [nameError, setNameError] = useState<string>();
  const title = state.status === "success" ? state.playlist.name : "Playlist";

  const requestAction = (action: PlaylistAction) => {
    setActionError("");
    setNameError(undefined);
    // le champ part du nom actuel
    if (action.type === "rename") setNewName(title);
    setPendingAction(action);
  };

  const confirmAction = async () => {
    if (!pendingAction || isActing) return;

    if (pendingAction.type === "rename") {
      const error = validatePlaylistName(newName);
      setNameError(error);
      if (error) return;
      // nom inchangé : rien à écrire
      if (newName.trim() === title) {
        setPendingAction(null);
        return;
      }
    }

    setIsActing(true);
    setActionError("");
    try {
      if (pendingAction.type === "rename") {
        // l'en-tête se met à jour seul : usePlaylist écoute la playlist
        await renamePlaylist(id, newName.trim());
        setPendingAction(null);
      } else if (pendingAction.type === "delete") {
        await deletePlaylist(id);
        setPendingAction(null);
        router.replace("/(tabs)/playlists");
      } else if (pendingAction.type === "leave") {
        if (!userId) throw new Error("Connexion nécessaire");
        await leavePlaylist(id, userId);
        setPendingAction(null);
        router.replace("/(tabs)/playlists");
      } else {
        await removeMember(id, pendingAction.member.uid);
        setPendingAction(null);
      }
    } catch {
      setActionError("Impossible d'effectuer cette action. Réessayez.");
    } finally {
      setIsActing(false);
    }
  };

  const confirmation = pendingAction ? actionCopy(pendingAction) : null;

  return (
    <Screen>
      <Stack.Screen options={{ ...headerOptions, title }} />
      {state.status === "loading" ? (
        <StatusMessage kind="loading" message="Chargement de la playlist…" />
      ) : state.status === "not-found" ? (
        <EmptyState
          icon="albums-outline"
          title="Playlist introuvable"
          message="Aucune playlist ne correspond à cet identifiant."
        />
      ) : state.status === "error" ? (
        <StatusMessage kind="error" message={state.message} onRetry={reload} />
      ) : (
        <FlatList
          data={state.entries}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          ListHeaderComponent={
            <PlaylistHeader
              playlist={state.playlist}
              count={state.entries.length}
              members={members}
              userId={userId}
              onRequestAction={requestAction}
            />
          }
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <EmptyState
              icon="film-outline"
              title="Aucun film pour l'instant"
              message="Les films ajoutés à cette playlist apparaîtront ici."
            />
          }
        />
      )}
      <Modal
        visible={pendingAction !== null}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!isActing) setPendingAction(null);
        }}
      >
        <Pressable
          accessibilityViewIsModal
          onPress={() => {
            if (!isActing) setPendingAction(null);
          }}
          style={styles.modalBackdrop}
        >
          <Pressable
            style={styles.dialog}
            onPress={(event) => event.stopPropagation()}
          >
            <AppText style={styles.dialogTitle} accessibilityRole="header">
              {confirmation?.title}
            </AppText>
            <AppText style={styles.dialogMessage}>
              {confirmation?.message}
            </AppText>
            {pendingAction?.type === "rename" ? (
              <TextField
                label="Nom"
                value={newName}
                onChangeText={(name: SetStateAction<string>) => {
                  setNewName(name);
                  setNameError(undefined);
                }}
                error={nameError}
                maxLength={PLAYLIST_NAME_MAX}
                autoFocus
                editable={!isActing}
                returnKeyType="done"
                onSubmitEditing={confirmAction}
              />
            ) : null}
            {actionError ? (
              <AppText style={styles.dialogError}>{actionError}</AppText>
            ) : null}
            <View style={styles.dialogActions}>
              <Button
                label="Annuler"
                variant="secondary"
                disabled={isActing}
                onPress={() => setPendingAction(null)}
              />
              <Button
                label={confirmation?.confirmLabel ?? "Confirmer"}
                onPress={confirmAction}
                loading={isActing}
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: theme.spacing[12], paddingBottom: theme.spacing[24] },
  header: { gap: theme.spacing[6], paddingTop: theme.spacing[16] },
  description: { color: theme.colors.muted },
  modalBackdrop: {
    flex: 1,
    justifyContent: "center",
    padding: theme.spacing[24],
    backgroundColor: theme.colors.overlay,
  },
  dialog: {
    gap: theme.spacing[12],
    padding: theme.spacing[20],
    borderRadius: theme.radius[18],
    backgroundColor: theme.colors.surface,
  },
  dialogTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.size[18],
    fontWeight: theme.typography.weight.bold,
  },
  dialogMessage: { color: theme.colors.textSecondary },
  dialogError: { color: theme.colors.primary },
  dialogActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: theme.spacing[8],
    marginTop: theme.spacing[4],
  },
});
