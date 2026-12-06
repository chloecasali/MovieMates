import type { Film } from "@/models/film";
import { searchMovies } from "@/services/films-service";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useCallback, useEffect, useState } from "react";

export type MovieSearchState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; films: Film[] };

type SearchResult = {
  query: string;
  attempt: number;
  state: Exclude<MovieSearchState, { status: "idle" }>;
};

const toMessage = (error: unknown) =>
  error instanceof Error
    ? error.message
    : "Une erreur est survenue. Réessayez.";

export function useMovieSearch(query: string) {
  const currentQuery = query.trim();
  const debouncedQuery = useDebouncedValue(currentQuery, 300);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!debouncedQuery) return;

    let active = true;

    searchMovies(debouncedQuery)
      .then((films) => {
        if (active) {
          setResult({
            query: debouncedQuery,
            attempt,
            state: { status: "success", films },
          });
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setResult({
            query: debouncedQuery,
            attempt,
            state: { status: "error", message: toMessage(error) },
          });
        }
      });

    return () => {
      active = false;
    };
  }, [debouncedQuery, attempt]);

  const reload = useCallback(() => {
    setAttempt((value) => value + 1);
  }, []);

  const state: MovieSearchState =
    currentQuery === ""
      ? { status: "idle" }
      : currentQuery !== debouncedQuery ||
          result?.query !== debouncedQuery ||
          result?.attempt !== attempt
        ? { status: "loading" }
        : (result?.state ?? { status: "loading" });

  return { state, reload };
}
