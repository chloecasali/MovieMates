// describe, test et expect importés : TypeScript 6 ne charge plus les types de jest tout seul
import { describe, expect, test } from "@jest/globals";
import {
  computeMatch,
  isFinished,
  rankByLikes,
  type MatchSession,
  type Vote,
} from "@/models/match";

const vote = (uid: string, filmId: string, liked: boolean): Vote => ({
  uid,
  filmId,
  liked,
});

const session = (overrides: Partial<MatchSession> = {}): MatchSession => ({
  id: "s1",
  playlistId: "p1",
  memberIds: ["a", "b"],
  candidateIds: ["42", "7"],
  status: "open",
  createdAt: new Date(0),
  ...overrides,
});

describe("computeMatch", () => {
  test("match quand tous les membres aiment le même film", () => {
    const votes = [vote("a", "42", true), vote("b", "42", true)];
    expect(computeMatch(votes, ["a", "b"])).toBe("42");
  });

  test("pas de match tant qu'un membre n'a pas aimé le film", () => {
    const votes = [vote("a", "42", true), vote("b", "7", true)];
    expect(computeMatch(votes, ["a", "b"])).toBeUndefined();
  });

  test("un « Passer » ne compte pas comme un « J'aime »", () => {
    const votes = [vote("a", "42", true), vote("b", "42", false)];
    expect(computeMatch(votes, ["a", "b"])).toBeUndefined();
  });

  test("le premier film aimé par tous l'emporte", () => {
    const votes = [
      vote("a", "7", true),
      vote("a", "42", true),
      vote("b", "7", true),
      vote("b", "42", true),
    ];
    expect(computeMatch(votes, ["a", "b"])).toBe("7");
  });

  test("aucun membre : aucun match", () => {
    expect(computeMatch([vote("a", "42", true)], [])).toBeUndefined();
  });
});

describe("rankByLikes", () => {
  test("classe les films du plus aimé au moins aimé", () => {
    const votes = [
      vote("a", "7", true),
      vote("a", "42", true),
      vote("b", "42", true),
    ];
    expect(rankByLikes(votes)).toEqual([
      { filmId: "42", likes: 2 },
      { filmId: "7", likes: 1 },
    ]);
  });

  test("à égalité, le film aimé en premier reste devant", () => {
    const votes = [vote("a", "7", true), vote("b", "42", true)];
    expect(rankByLikes(votes).map((film) => film.filmId)).toEqual(["7", "42"]);
  });

  test("un film seulement passé n'apparaît pas", () => {
    expect(rankByLikes([vote("a", "42", false)])).toEqual([]);
  });
});

describe("isFinished", () => {
  test("pas finie tant qu'un membre n'a pas voté sur chaque film", () => {
    const votes = [vote("a", "42", true), vote("a", "7", false)];
    expect(isFinished(votes, session())).toBe(false);
  });

  test("finie quand chaque membre a voté sur chaque film", () => {
    const votes = [
      vote("a", "42", true),
      vote("a", "7", false),
      vote("b", "42", false),
      vote("b", "7", true),
    ];
    expect(isFinished(votes, session())).toBe(true);
  });

  test("finie dès que la session n'est plus ouverte", () => {
    expect(isFinished([], session({ status: "matched" }))).toBe(true);
  });
});
