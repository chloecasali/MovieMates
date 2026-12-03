import { useAllFilms } from "@/hooks/use-all-films";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import {
  INITIAL_FILTERS,
  matchesFilters,
  type Film,
  type FilmFilters,
} from "@/models/film";
import { useState } from "react";

export function useFilmFilters(films: Film[]) {
  const [filters, setFilters] = useState<FilmFilters>(INITIAL_FILTERS);

  // recherche dans tous les films si un texte (après 300 ms) ou un genre est choisi
  const debouncedQuery = useDebouncedValue(filters.query.trim(), 300);
  const search = useAllFilms(debouncedQuery !== "" || filters.genre !== null);

  const updateFilters = (changes: Partial<FilmFilters>) =>
    setFilters((current) => ({ ...current, ...changes }));

  // filtres vides → films de la découverte ; sinon → les 401 films
  const source = search.state.status === "success" ? search.state.films : films;
  const visibleFilms = source.filter((film) => matchesFilters(film, filters));

  return { filters, updateFilters, visibleFilms, search };
}
