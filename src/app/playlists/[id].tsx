import { ConfirmDialog } from "@/components/confirm-dialog";
import { EmptyState } from "@/components/empty-state";
import { EntryRow } from "@/components/entry-row";
import { PlaylistHero, RoundIconButton } from "@/components/playlist-hero";
import { PlaylistOptionsSheet } from "@/components/playlist-options-sheet";
import { SkeletonList } from "@/components/skeleton";
import { Toast } from "@/components/toast";
import { AppText } from "@/components/ui/app-text";
import { Screen } from "@/components/ui/screen";
import { StatusMessage } from "@/components/ui/status-message";
import { TextField } from "@/components/ui/text-field";
import { useAuth } from "@/hooks/use-auth";
import { useMembers, type PlaylistMember } from "@/hooks/use-members";
import { usePlaylist } from "@/hooks/use-playlist";
import { useToast } from "@/hooks/use-toast";
import { validatePlaylistName, type PlaylistEntry } from "@/models/playlist";
import {
  deletePlaylist,
  leavePlaylist,
  PLAYLIST_NAME_MAX,
  removeMember,
  renamePlaylist,
} from "@/services/playlists";
import { startSession } from "@/services/sessions";
import { invite } from "@/services/share";
import { theme } from "@/theme";
import { router, Stack, useLocalSearchParams } from "expo-router";
import {
  SetStateAction,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { FlatList, StyleSheet, View } from "react-native";

// l'en-tête natif est masqué : la maquette dessine le sien (PlaylistHero)
const screenOptions = { headerShown: false };

const goBack = () => {
  if (router.canGoBack()) router.back();
  else router.replace("/(tabs)/playlists");
};

const keyExtractor = (entry: PlaylistEntry) => entry.filmId;

const EMPTY_MEMBER_IDS: string[] = [];

function memberDisplayName(member: PlaylistMember): string {
  return member.displayName?.trim() || member.email?.split("@")[0] || "Membre";
}

// titre de la liste, façon onglet : les films « vus » n'existent pas encore
function FilmsHeading({ count }: { count: number }) {
  return (
    <View style={styles.headingBar}>
      <View style={styles.heading}>
        <AppText style={styles.headingLabel} accessibilityRole="header">
          Films ({count})
        </AppText>
      </View>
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
  const { id, addedTo } = useLocalSearchParams<{
    id: string;
    addedTo?: string;
  }>();
  const { state, reload } = usePlaylist(id);
  const { message: toastMessage, show: showToast } = useToast();
  useEffect(() => {
    if (addedTo) showToast(`Ajouté à ${addedTo}`);
  }, [addedTo, showToast]);
  const auth = useAuth();
  const userId = auth.status === "signedIn" ? auth.user.uid : null;
  const playlistMemberIds =
    state.status === "success" ? state.playlist.memberIds : EMPTY_MEMBER_IDS;
  const memberIdsForNames = useMemo(() => {
    if (state.status !== "success") return EMPTY_MEMBER_IDS;
    return Array.from(
      new Set([
        ...state.playlist.memberIds,
        ...state.entries.map((entry) => entry.addedBy).filter(Boolean),
      ]),
    );
  }, [state]);
  const loadedMembers = useMembers(memberIdsForNames);
  const members = useMemo(
    () =>
      loadedMembers.filter((member) => playlistMemberIds.includes(member.uid)),
    [loadedMembers, playlistMemberIds],
  );
  const memberNames = useMemo(
    () =>
      new Map(
        loadedMembers.map((member) => [member.uid, memberDisplayName(member)]),
      ),
    [loadedMembers],
  );
  const renderItem = useCallback(
    ({ item }: { item: PlaylistEntry }) => (
      <EntryRow
        entry={item}
        addedByName={memberNames.get(item.addedBy) ?? "Membre"}
      />
    ),
    [memberNames],
  );
  const [pendingAction, setPendingAction] = useState<PlaylistAction | null>(
    null,
  );
  const [isActing, setIsActing] = useState(false);
  const [actionError, setActionError] = useState("");
  const [newName, setNewName] = useState("");
  const [nameError, setNameError] = useState<string>();
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [matching, setMatching] = useState(false);
  const title = state.status === "success" ? state.playlist.name : "Playlist";
  const closeOptions = useCallback(() => setOptionsOpen(false), []);

  const requestAction = (action: PlaylistAction) => {
    setActionError("");
    setNameError(undefined);
    // le champ part du nom actuel
    if (action.type === "rename") setNewName(title);
    setOptionsOpen(false);
    setPendingAction(action);
  };

  const handleInvite = async (code: string) => {
    setInviting(true);
    try {
      const result = await invite(code);
      if (result === "copied") showToast("Lien copié dans le presse-papiers.");
    } catch {
      showToast("Impossible de partager le lien. Réessayez.");
    } finally {
      setInviting(false);
    }
  };

  // lance (ou reprend) la session de cette playlist, puis ouvre l'onglet Match
  const handleMatch = async () => {
    if (!userId || matching) return;
    setMatching(true);
    try {
      await startSession(id, userId);
      router.navigate("/(tabs)/match");
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : "Impossible de démarrer la session. Réessayez.",
      );
    } finally {
      setMatching(false);
    }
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

  if (state.status !== "success") {
    return (
      <Screen maxContentWidth={1040}>
        <Stack.Screen options={screenOptions} />
        <View style={styles.topBar}>
          <RoundIconButton
            icon="chevron-back"
            label="Retour"
            onPress={goBack}
          />
        </View>
        {state.status === "loading" ? (
          <SkeletonList variant="film" count={5} />
        ) : state.status === "not-found" ? (
          <EmptyState
            icon="albums-outline"
            title="Playlist introuvable"
            message="Aucune playlist ne correspond à cet identifiant."
          />
        ) : (
          <StatusMessage
            kind="error"
            message={state.message}
            onRetry={reload}
          />
        )}
      </Screen>
    );
  }

  const { playlist, entries } = state;
  const inviteCode = playlist.inviteCode;

  return (
    <View style={styles.root}>
      <Stack.Screen options={screenOptions} />
      <View style={styles.page}>
        <PlaylistHero
          playlist={playlist}
          count={entries.length}
          memberNames={members.map(memberDisplayName)}
          onBack={goBack}
          onOptions={() => setOptionsOpen(true)}
          onInvite={() => {
            if (inviteCode) void handleInvite(inviteCode);
          }}
          inviting={inviting}
          onMatch={() => void handleMatch()}
          matching={matching}
          onAdd={() => router.navigate("/")}
        />
        <FlatList
          data={entries}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          ListHeaderComponent={<FilmsHeading count={entries.length} />}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <EmptyState
              icon="film-outline"
              title="Aucun film pour l'instant"
              message="Les films ajoutés à cette playlist apparaîtront ici."
            />
          }
        />
      </View>
      <PlaylistOptionsSheet
        visible={optionsOpen}
        playlist={playlist}
        members={members}
        isOwner={userId === playlist.ownerId}
        onClose={closeOptions}
        onRename={() => requestAction({ type: "rename" })}
        onDelete={() => requestAction({ type: "delete" })}
        onLeave={() => requestAction({ type: "leave" })}
        onRemoveMember={(member) => requestAction({ type: "remove", member })}
      />
      <ConfirmDialog
        visible={pendingAction !== null}
        title={confirmation?.title ?? "Confirmer"}
        message={confirmation?.message ?? ""}
        confirmLabel={confirmation?.confirmLabel ?? "Confirmer"}
        error={actionError}
        busy={isActing}
        onCancel={() => setPendingAction(null)}
        onConfirm={confirmAction}
      >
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
      </ConfirmDialog>
      <Toast message={toastMessage} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.background },
  page: {
    flex: 1,
    width: "100%",
    maxWidth: 1040,
    alignSelf: "center",
  },
  topBar: { paddingTop: theme.spacing[8], paddingBottom: theme.spacing[8] },
  list: {
    flexGrow: 1,
    paddingHorizontal: theme.spacing.screen,
    paddingBottom: theme.spacing[24],
    gap: theme.spacing[4],
  },
  headingBar: {
    flexDirection: "row",
    marginTop: theme.spacing[16],
    marginBottom: theme.spacing[10],
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  heading: {
    height: 44,
    justifyContent: "center",
    marginBottom: -1,
    borderBottomWidth: 2,
    borderBottomColor: theme.colors.primary,
  },
  headingLabel: {
    fontSize: theme.typography.size[15],
    fontWeight: theme.typography.weight.semibold,
  },
});
