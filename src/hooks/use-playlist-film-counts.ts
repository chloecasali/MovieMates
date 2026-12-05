import { useEffect, useState } from "react";

import { subscribeToEntries } from "@/services/playlists";

type CountsState = {
  key: string;
  counts: Record<string, number | null>;
};

// Suit le nombre de films de chaque playlist affichée ; undefined signifie
// que le premier instantané n'est pas encore arrivé, null qu'il est indisponible.
export function usePlaylistFilmCounts(playlistIds: string[]) {
  const key = JSON.stringify(playlistIds);
  const [result, setResult] = useState<CountsState>({ key: "", counts: {} });
  const counts = result.key === key ? result.counts : {};

  useEffect(() => {
    const ids = JSON.parse(key) as string[];
    let active = true;
    const stops = ids.map((playlistId) =>
      subscribeToEntries(
        playlistId,
        (entries) => {
          if (!active) return;
          setResult((current) => ({
            key,
            counts: {
              ...(current.key === key ? current.counts : {}),
              [playlistId]: entries.length,
            },
          }));
        },
        () => {
          if (!active) return;
          setResult((current) => ({
            key,
            counts: {
              ...(current.key === key ? current.counts : {}),
              [playlistId]: null,
            },
          }));
        },
      ),
    );

    return () => {
      active = false;
      stops.forEach((stop) => stop());
    };
  }, [key]);

  return counts;
}
