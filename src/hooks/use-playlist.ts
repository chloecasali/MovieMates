import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Playlist, PlaylistEntry } from "@/models/playlist";
import { subscribeToEntries, subscribeToPlaylist } from "@/services/playlists";

// un identifiant inconnu est un cas prévu : l'état « not-found »
export type PlaylistState =
  | { status: "loading" }
  | { status: "not-found" }
  | { status: "error"; message: string }
  | { status: "success"; playlist: Playlist; entries: PlaylistEntry[] };

export function usePlaylist(id: string) {
  // undefined : rien reçu pour l'instant ; null : playlist introuvable
  const [playlist, setPlaylist] = useState<Playlist | null>();
  const [entries, setEntries] = useState<PlaylistEntry[]>();
  const [failed, setFailed] = useState(false);

  // useCallback garde la même fonction tant que id et failed ne changent pas,
  // sinon useFocusEffect relancerait l'écoute à chaque rendu
  const listen = useCallback(() => {
    // après une erreur, on attend « Réessayer » avant d'écouter à nouveau
    if (failed) return;
    const stopPlaylist = subscribeToPlaylist(id, setPlaylist, () =>
      setFailed(true),
    );
    const stopEntries = subscribeToEntries(id, setEntries, () =>
      setFailed(true),
    );
    // on quitte l'écran : on arrête d'écouter Firestore
    return () => {
      stopPlaylist();
      stopEntries();
    };
  }, [id, failed]);

  // l'écran reste monté quand on ouvre un film par-dessus. useFocusEffect
  // n'écoute que pendant que l'écran est affiché, et reprend au retour
  useFocusEffect(listen);

  const reload = () => {
    setPlaylist(undefined);
    setEntries(undefined);
    setFailed(false);
  };

  let state: PlaylistState;
  if (playlist === null) state = { status: "not-found" };
  else if (failed)
    state = { status: "error", message: "Échec du chargement de la playlist" };
  else if (playlist === undefined || entries === undefined)
    state = { status: "loading" };
  else state = { status: "success", playlist, entries };

  return { state, reload };
}
