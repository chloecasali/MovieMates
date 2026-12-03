import { useMovieSearch } from "@/hooks/use-movie-search";
import {
  INITIAL_FILTERS,
  matchesFilters,
  type Film,
  type FilmFilters,
} from "@/models/film";
import { useState } from "react";

export function useFilmFilters(films: Film[]) {
  const [filters, setFilters] = useState<FilmFilters>(INITIAL_FILTERS);
  const search = useMovieSearch(filters.query);

  const updateFilters = (changes: Partial<FilmFilters>) =>
    setFilters((current) => ({ ...current, ...changes }));

  // La recherche porte sur le catalogue complet; une recherche vide revient
  // à la découverte paginée fournie par useFilms.
  const source =
    search.state.status === "success"
      ? search.state.films
      : filters.query.trim() === ""
        ? films
        : [];
  const visibleFilms = source.filter((film) => matchesFilters(film, filters));

  return { filters, updateFilters, visibleFilms, search };
}
