import { toGenres } from "@/data/genres";
import { normalize, type Film } from "@/models/film";
import type { Duration } from "@/models/time";

const API_URL =
  process.env.EXPO_PUBLIC_MOVIES_API_URL ??
  "https://kskerim.github.io/moviemates-api/api/3";
const IMAGE_URL = "https://m.media-amazon.com/images/M";

// forme d'un film dans la réponse de l'API, limitée aux champs utilisés
type FilmResponse = {
  id: number;
  title: string;
  original_title: string;
  release_date: string; // "AAAA-MM-JJ" ou ""
  genre_ids: number[];
  overview: string;
  vote_average?: number;
  poster_path: string | null;
};

type PageResponse = {
  page: number;
  total_pages: number;
  results: FilmResponse[];
};

export type FilmsPage = {
  films: Film[];
  page: number;
  totalPages: number;
};

export type FilmDetailResponse = Omit<FilmResponse, "genre_ids"> & {
  runtime: number | null;
  genres: { id: number; name: string }[];
};

// seul endroit qui connaît les noms de champs de l'API
export function toFilm(film: FilmResponse): Film {
  const year = Number(film.release_date.slice(0, 4));
  return {
    id: String(film.id),
    title: film.title,
    originalTitle: film.original_title,
    description: film.overview,
    genres: toGenres(film.genre_ids),
    ...(year ? { year } : {}),
    ...(typeof film.vote_average === "number"
      ? { rating: film.vote_average }
      : {}),
    ...(film.poster_path
      ? { coverUrl: `${IMAGE_URL}${film.poster_path}` }
      : {}),
  };
}

// une page de 20 films
export async function fetchFilms(page = 1): Promise<FilmsPage> {
  const response = await fetch(`${API_URL}/discover/movie/${page}.json`);
  if (!response.ok)
    throw new Error(`Chargement des films impossible (${response.status})`);
  const data = (await response.json()) as PageResponse;
  return {
    films: data.results.map(toFilm),
    page: data.page,
    totalPages: data.total_pages,
  };
}

function toDuration(minutes: number): Duration {
  return { hours: Math.floor(minutes / 60), minutes: minutes % 60 };
}

const isFilmId = (id: string) => /^\d+$/.test(id);

export async function fetchFilm(id: string): Promise<Film | undefined> {
  if (!isFilmId(id)) return undefined;

  const res = await fetch(`${API_URL}/movie/${encodeURIComponent(id)}.json`);
  if (res.status === 404) return undefined;
  if (!res.ok) throw new Error(`Chargement du film impossible (${res.status})`);

  const data = (await res.json()) as FilmDetailResponse;
  const film = toFilm({ ...data, genre_ids: data.genres.map((g) => g.id) });

  return data.runtime ? { ...film, duration: toDuration(data.runtime) } : film;
}

let allFilmsPromise: Promise<Film[]> | null = null;

export function fetchAllFilms(): Promise<Film[]> {
  if (!allFilmsPromise) {
    allFilmsPromise = fetch(`${API_URL}/discover/movie/all.json`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`Recherche impossible (${res.status})`);
        const data = (await res.json()) as { results: FilmResponse[] };
        return data.results.map(toFilm);
      })
      .catch((e: unknown) => {
        allFilmsPromise = null; // en cas d'échec, on pourra réessayer
        throw e;
      });
  }
  return allFilmsPromise;
}

// L'API statique ne propose pas de route de recherche : filtre son catalogue
// complet, mis en cache après le premier chargement.
export async function searchMovies(query: string): Promise<Film[]> {
  const search = normalize(query.trim());
  if (!search) return [];

  const films = await fetchAllFilms();
  return films.filter(
    (film) =>
      normalize(film.title).includes(search) ||
      normalize(film.originalTitle).includes(search),
  );
}
