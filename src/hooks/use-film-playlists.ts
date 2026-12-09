import { useEffect, useState } from "react";

import { useOnline } from "@/hooks/use-online";
import { usePlaylistsContext } from "@/hooks/use-playlists-context";
import type { Film } from "@/models/film";
import type { Playlist } from "@/models/playlist";
import {
  addFilmOnce,
  playlistsContainingFilm,
  removeFilm,
} from "@/services/playlists";

type CheckResult = {
  key: string;
  // undefined : la vérification a échoué
  containing?: string[];
};

// Contrôleur du sélecteur : les playlists de l'utilisateur, celles qui
// contiennent déjà le film, et l'ajout ou le retrait au toucher.
export function useFilmPlaylists(
  film: Film | null,
  onAdded?: (playlistName: string) => void,
) {
  const { state, userId, reload } = usePlaylistsContext();
  const online = useOnline();
  const playlists = state.status === "success" ? state.playlists : [];
  const playlistIds = playlists.map((playlist) => playlist.id).join(",");
  // la vérification est à refaire si le film ou la liste des playlists change
  const key = film ? `${film.id}|${playlistIds}` : "";

  const [result, setResult] = useState<CheckResult>({ key: "" });
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [checkAttempt, setCheckAttempt] = useState(0);
  const [failedAction, setFailedAction] = useState<{
    filmId: string;
    playlist: Playlist;
  } | null>(null);

  useEffect(() => {
    if (!film) return;
    let active = true;
    const ids = playlistIds ? playlistIds.split(",") : [];

    playlistsContainingFilm(film.id, ids)
      .then((containing) => {
        if (active) setResult({ key, containing });
      })
      .catch(() => {
        if (active) setResult({ key });
      });

    return () => {
      active = false;
    };
  }, [film, playlistIds, key, checkAttempt]);

  const ready = result.key === key;
  const loading = !!film && (state.status === "loading" || !ready);
  const containing = new Set(ready ? (result.containing ?? []) : []);
  const error =
    actionError ??
    (state.status === "error"
      ? state.message
      : ready && !result.containing
        ? "Impossible de vérifier vos playlists."
        : null);

  // coche ou décoche une playlist, sauf si le résultat est celui d'un autre film
  const setInPlaylist = (
    checkKey: string,
    playlistId: string,
    inPlaylist: boolean,
  ) => {
    setResult((current) => {
      if (current.key !== checkKey) return current;
      const ids = (current.containing ?? []).filter((id) => id !== playlistId);
      return {
        ...current,
        containing: inPlaylist ? [...ids, playlistId] : ids,
      };
    });
  };

  const toggle = async (playlist: Playlist) => {
    if (!film || !userId || busyId || !ready) return;
    const alreadyIn = containing.has(playlist.id);
    const fail = () => {
      setActionError("Impossible de modifier la playlist. Réessayez.");
      setFailedAction({ filmId: film.id, playlist });
    };

    setActionError(null);
    setFailedAction(null);
    const write = alreadyIn
      ? removeFilm(playlist.id, film.id)
      : // instantané du film : la playlist s'affiche sans rappeler l'API
        addFilmOnce(playlist.id, {
          filmId: film.id,
          title: film.title,
          ...(film.year ? { year: film.year } : {}),
          genres: film.genres,
          ...(film.coverUrl ? { coverUrl: film.coverUrl } : {}),
          addedBy: userId,
        });

    if (online) {
      setBusyId(playlist.id);
      try {
        await write;
      } catch {
        fail();
        return;
      } finally {
        setBusyId(null);
      }
    } else {
      // hors ligne, Firestore garde l'écriture et l'envoie au retour du réseau,
      // mais sa promesse n'aboutit qu'à ce moment-là : on ne l'attend pas
      write.catch(() => {
        setInPlaylist(key, playlist.id, alreadyIn);
        fail();
      });
    }

    setInPlaylist(key, playlist.id, !alreadyIn);
    if (!alreadyIn) onAdded?.(playlist.name);
  };

  const retry = () => {
    if (state.status === "error") {
      reload();
      return;
    }
    const failed = failedAction;
    if (failed && failed.filmId === film?.id) {
      void toggle(failed.playlist);
      return;
    }
    setResult({ key: "" });
    setCheckAttempt((current) => current + 1);
  };

  return { playlists, containing, loading, busyId, error, retry, toggle };
}
