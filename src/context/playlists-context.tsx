import { createContext, ReactNode, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { usePlaylists, type PlaylistsState } from "@/hooks/use-playlists";
import type { Visibility } from "@/models/playlist";
import {
  createPlaylist,
  deletePlaylist,
  renamePlaylist,
} from "@/services/playlists";

export type { PlaylistsState } from "@/hooks/use-playlists";

export type PlaylistsContextValue = {
  state: PlaylistsState;
  // uid de l'utilisateur connecté, null s'il ne l'est pas
  userId: string | null;
  reload: () => void;
  create: (name: string, visibility: Visibility) => Promise<string>;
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
  const create = async (name: string, visibility: Visibility) => {
    if (!userId) throw new Error("Connexion nécessaire");
    return createPlaylist({ name, visibility, ownerId: userId });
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
