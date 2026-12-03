import type { Film } from "@/models/film";
import { fetchAllFilms } from "@/services/films-service";
import { useCallback, useEffect, useRef, useState } from "react";

export type AllFilmsState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; films: Film[] };

const toMessage = (e: unknown) =>
  e instanceof Error ? e.message : "Erreur inconnue";

export function useAllFilms(enabled: boolean) {
  const [result, setResult] = useState<AllFilmsState | null>(null);
  const [attempt, setAttempt] = useState(0);
  const generationRef = useRef(0);

  useEffect(() => {
    if (!enabled) return;
    const generation = generationRef.current;

    fetchAllFilms()
      .then((films) => {
        if (generation !== generationRef.current) return;
        setResult({ status: "success", films });
      })
      .catch((e: unknown) => {
        if (generation !== generationRef.current) return;
        setResult({ status: "error", message: toMessage(e) });
      });

    return () => {
      generationRef.current += 1;
    };
  }, [enabled, attempt]);

  const reload = useCallback(() => {
    setResult(null);
    setAttempt((n) => n + 1);
  }, []);

  const state: AllFilmsState = !enabled
    ? { status: "idle" }
    : (result ?? { status: "loading" });

  return { state, reload };
}
