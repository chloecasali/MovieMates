import { describe, expect, test } from "@jest/globals";
import { toFilm } from "@/services/films-service";
// première page de l'API, réduite à son premier film
import response from "@/services/films-response.json";

const [apiFilm] = response.results;

describe("toFilm", () => {
  test("convertit un film de l'API en film de l'app", () => {
    expect(toFilm(apiFilm)).toEqual({
      id: "120623",
      title: "1 001 pattes",
      originalTitle: "A Bug's Life",
      description: "film d'animation américain sorti en 1998",
      genres: ["animation", "aventure", "comedie", "familial"],
      year: 1998,
      rating: 0,
      coverUrl: `https://m.media-amazon.com/images/M${apiFilm.poster_path}`,
    });
  });

  test("sans date, sans affiche et sans genre connu", () => {
    const film = toFilm({
      ...apiFilm,
      release_date: "",
      poster_path: null,
      genre_ids: [123456],
    });
    expect(film.year).toBeUndefined();
    expect(film.coverUrl).toBeUndefined();
    expect(film.genres).toEqual(["autre"]);
  });

  test("un film sans note n'a pas de champ rating", () => {
    expect(toFilm({ ...apiFilm, vote_average: undefined })).not.toHaveProperty(
      "rating",
    );
  });
});
