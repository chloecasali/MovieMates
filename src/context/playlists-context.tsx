import { useAuth } from "@/hooks/use-auth";
import { usePlaylists, type PlaylistsState } from "@/hooks/use-playlists";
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
  // id de la playlist créée, connu tout de suite ; saved attend le serveur
  create: (values: Omit<PlaylistFormValues, "visibility">) => {
    id: string;
    saved: Promise<void>;
  };
  share: (playlistId: string) => Promise<void>;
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
  const create = ({
    name,
    description,
  }: Omit<PlaylistFormValues, "visibility">) => {
    if (!userId) throw new Error("Connexion nécessaire");
    const trimmedDescription = description.trim();
    return createPlaylist({
      name: name.trim(),
      ...(trimmedDescription ? { description: trimmedDescription } : {}),
      visibility: "private",
      ownerId: userId,
    });
  };

  const share = async (playlistId: string) => {
    if (!userId) throw new Error("Connexion nécessaire");
    await sharePlaylist(playlistId, userId);
  };

  return (
    <PlaylistsContext.Provider
      value={{
        state,
        userId,
        reload,
        create,
        share,
        rename: renamePlaylist,
        remove: deletePlaylist,
      }}
    >
      {children}
    </PlaylistsContext.Provider>
  );
}
