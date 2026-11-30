import { useEffect, useState } from "react";
import { Playlist, PlaylistEntry } from "@/models/playlist";
import { getPlaylist } from "@/services/playlists";

// un identifiant inconnu est un cas prévu : l'état « not-found »
export type PlaylistState =
  | { status: "loading" }
  | { status: "not-found" }
  | { status: "error"; message: string }
  | { status: "success"; playlist: Playlist; entries: PlaylistEntry[] };

export function usePlaylist(id: string) {
  const [state, setState] = useState<PlaylistState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  // id est une dépendance de l'effet : changer de playlist recharge les données
  useEffect(() => {
    let cancelled = false;
    getPlaylist(id)
      .then((found) => {
        if (cancelled) return;
        if (!found) {
          setState({ status: "not-found" });
          return;
        }
        const { entries, ...playlist } = found;
        setState({ status: "success", playlist, entries });
      })
      .catch(() => {
        if (!cancelled)
          setState({
            status: "error",
            message: "Échec du chargement de la playlist",
          });
      });
    return () => {
      cancelled = true;
    };
  }, [id, attempt]);

  const reload = () => {
    setState({ status: "loading" });
    setAttempt((n) => n + 1);
  };

  return { state, reload };
}
