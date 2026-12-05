import { usePlaylists, type PlaylistsState } from "@/hooks/use-playlists";
import { useAuth } from "@/hooks/useAuth";
import type { PlaylistFormValues } from "@/models/playlist";
import { sharePlaylist } from "@/services/invites";
import {
  createPlaylist,
  deletePlaylist,
  renamePlaylist,
} from "@/services/playlists";
import { createContext, ReactNode, useState } from "react";

export type { PlaylistsState } from "@/hooks/use-playlists";

export type PlaylistsContextValue = {
  state: PlaylistsState;
  // uid de l'utilisateur connecté, null s'il ne l'est pas
  userId: string | null;
  reload: () => void;
  // renvoie l'identifiant de la playlist créée
  create: (values: PlaylistFormValues) => Promise<string>;
  rename: (playlistId: string, name: string) => Promise<void>;
  remove: (playlistId: string) => Promise<void>;
};

// null par défaut : la valeur n'existe que sous le Provider
export const PlaylistsContext = createContext<PlaylistsContextValue | null>(
  null,
);

// écoute les playlists de l'utilisateur et les partage avec tous les écrans
export function PlaylistsProvider({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const userId = auth.status === "signedIn" ? auth.user.uid : null;
  const [attempt, setAttempt] = useState(0);
  const state = usePlaylists(userId ?? undefined, attempt);

  // après une erreur, onSnapshot n'écoute plus : on relance l'abonnement
  const reload = () => {
    setAttempt((n) => n + 1);
  };

  // pas de rechargement après une écriture : onSnapshot renvoie la liste à jour
  const create = async ({
    name,
    description,
    visibility,
  }: PlaylistFormValues) => {
    if (!userId) throw new Error("Connexion nécessaire");
    const trimmedDescription = description.trim();
    // créée privée, puis partagée par sharePlaylist : une playlist partagée
    // a toujours un code d'invitation
    const id = await createPlaylist({
      name: name.trim(),
      ...(trimmedDescription ? { description: trimmedDescription } : {}),
      visibility: "private",
      ownerId: userId,
    });
    if (visibility === "shared") {
      try {
        await sharePlaylist(id, userId);
      } catch {
        // la playlist existe déjà : elle reste privée plutôt que d'être
        // recréée en double si l'utilisateur réessaie
      }
    }
    return id;
  };

  return (
    <PlaylistsContext.Provider
      value={{
        state,
        userId,
        reload,
        create,
        rename: renamePlaylist,
        remove: deletePlaylist,
      }}
    >
      {children}
    </PlaylistsContext.Provider>
  );
}
