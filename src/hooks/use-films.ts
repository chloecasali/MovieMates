import type { Film } from "@/models/film";
import { fetchFilms } from "@/services/films-service";
import { useCallback, useEffect, useRef, useState } from "react";

export type FilmsState =
  | { status: "loading" } // première page
  | { status: "error"; message: string } // première page en échec
  | {
      status: "success";
      films: Film[];
      hasMore: boolean;
      loadingMore: boolean;
      moreError: string | null; // échec d'une page suivante
    };

const toMessage = (e: unknown) =>
  e instanceof Error ? e.message : "Une erreur est survenue. Réessayez.";

export function useFilms() {
  const [state, setState] = useState<FilmsState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  // refs : lues et écrites hors du rendu, donc pas de re-render inutile
  // et pas de valeur périmée quand onEndReached se déclenche en rafale
  const pageRef = useRef(0);
  const totalPagesRef = useRef(Infinity);
  const busyRef = useRef(false);
  // change à chaque reload ou démontage : une réponse d'une
  // génération précédente est ignorée (remplace ton flag `active`)
  const generationRef = useRef(0);

  const loadMore = useCallback(async () => {
    if (busyRef.current || pageRef.current >= totalPagesRef.current) return;
    busyRef.current = true;
    const generation = generationRef.current;

    setState((s) =>
      s.status === "success" ? { ...s, loadingMore: true, moreError: null } : s,
    );

    try {
      const result = await fetchFilms(pageRef.current + 1);
      if (generation !== generationRef.current) return;

      pageRef.current = result.page;
      totalPagesRef.current = result.totalPages;
      setState((s) => {
        const prev = s.status === "success" ? s.films : [];
        // discover peut renvoyer un même film sur deux pages
        const seen = new Set(prev.map((f) => f.id));
        return {
          status: "success",
          films: [
            ...prev,
            ...result.films.filter((film) => {
              if (seen.has(film.id)) return false;
              seen.add(film.id);
              return true;
            }),
          ],
          hasMore: result.page < result.totalPages,
          loadingMore: false,
          moreError: null,
        };
      });
    } catch (e) {
      if (generation !== generationRef.current) return;
      setState((s) =>
        s.status === "success"
          ? { ...s, loadingMore: false, moreError: toMessage(e) }
          : { status: "error", message: toMessage(e) },
      );
    } finally {
      if (generation === generationRef.current) busyRef.current = false;
    }
  }, []);

  useEffect(() => {
    pageRef.current = 0;
    totalPagesRef.current = Infinity;
    busyRef.current = false;
    loadMore();

    return () => {
      generationRef.current += 1;
    };
  }, [attempt, loadMore]);

  const reload = useCallback(() => {
    setState({ status: "loading" });
    setAttempt((n) => n + 1);
  }, []);

  return { state, reload, loadMore };
}
