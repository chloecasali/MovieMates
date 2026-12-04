import { useEffect, useState } from "react";
import type { Playlist } from "@/models/playlist";
import { subscribeToPlaylists } from "@/services/playlists";

export type PlaylistsState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; playlists: Playlist[] };

type SubscriptionResult = {
  uid: string;
  attempt: number;
  state: PlaylistsState;
};

// Écoute les playlists dont uid est membre. attempt permet au Provider de
// relancer l'abonnement après une erreur.
export function usePlaylists(
  uid: string | undefined,
  attempt = 0,
): PlaylistsState {
  const [result, setResult] = useState<SubscriptionResult | null>(null);

  useEffect(() => {
    if (!uid) return;

    return subscribeToPlaylists(
      uid,
      (playlists) =>
        setResult({
          uid,
          attempt,
          state: { status: "success", playlists },
        }),
      () =>
        setResult({
          uid,
          attempt,
          state: {
            status: "error",
            message: "Échec du chargement des playlists",
          },
        }),
    );
  }, [uid, attempt]);

  if (!uid || !result || result.uid !== uid || result.attempt !== attempt) {
    return { status: "loading" };
  }
  return result.state;
}
