import type { Film } from "@/models/film";
import { fetchFilm } from "@/services/films-service";
import { useCallback, useEffect, useRef, useState } from "react";

export type FilmState =
  | { status: "loading" }
  | { status: "not-found" }
  | { status: "error"; message: string }
  | { status: "success"; film: Film };

const toMessage = (e: unknown) =>
  e instanceof Error ? e.message : "Une erreur est survenue. Réessayez.";

export function useFilm(id: string | undefined) {
  const [result, setResult] = useState<{ id: string; state: FilmState } | null>(
    null,
  );
  const [attempt, setAttempt] = useState(0);
  const generationRef = useRef(0);
  useEffect(() => {
    if (!id) return;
    const generation = generationRef.current;

    fetchFilm(id)
      .then((film) => {
        if (generation !== generationRef.current) return;
        setResult({
          id,
          state: film ? { status: "success", film } : { status: "not-found" },
        });
      })
      .catch((e: unknown) => {
        if (generation !== generationRef.current) return;
        setResult({ id, state: { status: "error", message: toMessage(e) } });
      });

    return () => {
      generationRef.current += 1;
    };
  }, [id, attempt]);
  const reload = useCallback(() => {
    setResult(null);
    setAttempt((n) => n + 1);
  }, []);
  const state: FilmState = !id
    ? { status: "not-found" }
    : !result || result.id !== id
      ? { status: "loading" }
      : result.state;

  return { state, reload };
}
