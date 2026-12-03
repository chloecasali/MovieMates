import { createContext, ReactNode, useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Playlist, Visibility } from "@/models/playlist";
import {
  createPlaylist,
  deletePlaylist,
  renamePlaylist,
  subscribeToPlaylists,
} from "@/services/playlists";

// une seule forme possible à la fois : chargement, erreur ou liste
export type PlaylistsState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; playlists: Playlist[] };

export type PlaylistsContextValue = {
  state: PlaylistsState;
  // uid de l'utilisateur connecté, null s'il ne l'est pas
  userId: string | null;
  reload: () => void;
  create: (name: string, visibility: Visibility) => Promise<string>;
  rename: (playlistId: string, name: string) => Promise<void>;
  remove: (playlistId: string, filmIds: string[]) => Promise<void>;
};

// null par défaut : la valeur n'existe que sous le Provider
export const PlaylistsContext = createContext<PlaylistsContextValue | null>(
  null,
);

// écoute les playlists de l'utilisateur et les partage avec tous les écrans
export function PlaylistsProvider({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const userId = auth.status === "signedIn" ? auth.user.uid : null;

  // l'état est rangé avec le compte qui l'a reçu : après un changement de compte,
  // les playlists du compte précédent ne s'affichent pas
  const [result, setResult] = useState<{
    userId: string;
    state: PlaylistsState;
  } | null>(null);
  const [attempt, setAttempt] = useState(0);

  // l'écoute commence à la connexion et s'arrête à la déconnexion
  useEffect(() => {
    if (!userId) return;
    return subscribeToPlaylists(
      userId,
      (playlists) =>
        setResult({ userId, state: { status: "success", playlists } }),
      () =>
        setResult({
          userId,
          state: {
            status: "error",
            message: "Échec du chargement des playlists",
          },
        }),
    );
  }, [userId, attempt]);

  const state: PlaylistsState =
    result && result.userId === userId ? result.state : { status: "loading" };

  // après une erreur, onSnapshot n'écoute plus : on relance l'abonnement
  const reload = () => {
    setResult(null);
    setAttempt((n) => n + 1);
  };

  // pas de rechargement après une écriture : onSnapshot renvoie la liste à jour
  const create = async (name: string, visibility: Visibility) => {
    if (!userId) throw new Error("Connexion nécessaire");
    return createPlaylist(userId, { name, visibility });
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
