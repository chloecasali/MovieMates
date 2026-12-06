import { describe, expect, test } from "@jest/globals";
import {
  INITIAL_FILTERS,
  matchesFilters,
  normalize,
  periodOf,
  type Film,
  type FilmFilters,
} from "@/models/film";

const film = (overrides: Partial<Film> = {}): Film => ({
  id: "1",
  title: "Le Fabuleux Destin d'Amélie Poulain",
  originalTitle: "Le Fabuleux Destin d'Amélie Poulain",
  description: "",
  year: 2001,
  genres: ["comedie", "romance"],
  ...overrides,
});

describe("normalize", () => {
  test("retire les accents et les majuscules", () => {
    expect(normalize("Amélie À Noël")).toBe("amelie a noel");
  });

  test("une chaîne vide reste vide", () => {
    expect(normalize("")).toBe("");
  });
});

describe("periodOf", () => {
  test("range une année dans sa période", () => {
    expect(periodOf(1972)).toBe("1960-1979");
  });

  test("une année ronde ouvre la période suivante", () => {
    expect(periodOf(1959)).toBe("avant-1960");
    expect(periodOf(1960)).toBe("1960-1979");
    expect(periodOf(1999)).toBe("1980-1999");
    expect(periodOf(2000)).toBe("depuis-2000");
  });
});

describe("matchesFilters", () => {
  test("sans filtre, le film passe", () => {
    expect(matchesFilters(film(), INITIAL_FILTERS)).toBe(true);
  });

  test("la recherche ignore les accents, les majuscules et les espaces autour", () => {
    expect(
      matchesFilters(film(), { ...INITIAL_FILTERS, query: "  AMELIE " }),
    ).toBe(true);
  });

  test("la recherche porte aussi sur le titre original", () => {
    const bugsLife = film({
      title: "1 001 pattes",
      originalTitle: "A Bug's Life",
    });
    expect(matchesFilters(bugsLife, { ...INITIAL_FILTERS, query: "bug" })).toBe(
      true,
    );
  });

  test("un film d'un autre genre est écarté", () => {
    expect(
      matchesFilters(film(), { ...INITIAL_FILTERS, genre: "horreur" }),
    ).toBe(false);
  });

  test("un film sans année est écarté dès qu'une période est choisie", () => {
    expect(
      matchesFilters(film({ year: undefined }), {
        ...INITIAL_FILTERS,
        period: "depuis-2000",
      }),
    ).toBe(false);
  });

  test("tous les filtres doivent correspondre en même temps", () => {
    const filters: FilmFilters = {
      query: "amelie",
      genre: "comedie",
      period: null,
    };
    expect(matchesFilters(film(), filters)).toBe(true);
    expect(matchesFilters(film(), { ...filters, period: "1980-1999" })).toBe(
      false,
    );
  });
});
