import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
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

  // useCallback garde la même fonction tant que id ne change pas,
  // sinon useFocusEffect relancerait le chargement à chaque rendu
  const load = useCallback(() => {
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
    // appelée quand on quitte l'écran : une réponse arrivée après est ignorée
    return () => {
      cancelled = true;
    };
  }, [id]);

  // l'écran reste monté quand on ouvre un film par-dessus : au retour, useEffect
  // ne repasserait pas, useFocusEffect recharge la playlist à chaque focus
  useFocusEffect(load);

  const reload = () => {
    setState({ status: "loading" });
    load();
  };

  return { state, reload };
}
