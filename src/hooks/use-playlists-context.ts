import { useContext } from "react";
import {
  PlaylistsContext,
  type PlaylistsContextValue,
} from "@/context/playlists-context";

// Seule porte d'entrée vers les actions et l'état partagés des playlists.
export function usePlaylistsContext(): PlaylistsContextValue {
  const context = useContext(PlaylistsContext);
  if (!context) {
    throw new Error(
      "usePlaylistsContext doit être utilisé dans un PlaylistsProvider",
    );
  }
  return context;
}
