import { describe, expect, test } from "@jest/globals";
import {
  groupPlaylists,
  PLAYLIST_DESCRIPTION_MAX,
  PLAYLIST_NAME_MAX,
  validatePlaylist,
  type Playlist,
  type PlaylistFormValues,
} from "@/models/playlist";

const playlist = (overrides: Partial<Playlist> = {}): Playlist => ({
  id: "p1",
  name: "Soirée pizza",
  ownerId: "a",
  memberIds: ["a"],
  visibility: "private",
  createdAt: new Date(0),
  ...overrides,
});

const values = (
  overrides: Partial<PlaylistFormValues> = {},
): PlaylistFormValues => ({
  name: "Soirée pizza",
  description: "",
  visibility: "private",
  ...overrides,
});

describe("groupPlaylists", () => {
  test("sépare mes playlists de celles partagées avec moi", () => {
    const mine = playlist();
    const shared = playlist({ id: "p2", ownerId: "b", memberIds: ["b", "a"] });
    expect(groupPlaylists([shared, mine], "a")).toEqual([
      { title: "Mes playlists", data: [mine] },
      { title: "Partagées avec moi", data: [shared] },
    ]);
  });

  test("une section vide est retirée", () => {
    const mine = playlist();
    expect(groupPlaylists([mine], "a")).toEqual([
      { title: "Mes playlists", data: [mine] },
    ]);
  });

  test("sans playlist, aucune section", () => {
    expect(groupPlaylists([], "a")).toEqual([]);
  });

  test("une playlist dont on n'est pas membre n'apparaît pas", () => {
    const other = playlist({ ownerId: "b", memberIds: ["b"] });
    expect(groupPlaylists([other], "a")).toEqual([]);
  });
});

describe("validatePlaylist", () => {
  test("un formulaire rempli n'a pas d'erreur", () => {
    expect(validatePlaylist(values())).toEqual({});
  });

  test("un nom fait seulement d'espaces est refusé", () => {
    expect(validatePlaylist(values({ name: "   " }))).toEqual({
      name: "Indiquez un nom.",
    });
  });

  test("le nom accepte 60 caractères, pas un de plus", () => {
    const longest = "a".repeat(PLAYLIST_NAME_MAX);
    expect(validatePlaylist(values({ name: longest }))).toEqual({});
    expect(validatePlaylist(values({ name: longest + "a" }))).toEqual({
      name: "60 caractères maximum.",
    });
  });

  test("la description accepte 200 caractères, pas un de plus", () => {
    const longest = "a".repeat(PLAYLIST_DESCRIPTION_MAX);
    expect(validatePlaylist(values({ description: longest }))).toEqual({});
    expect(validatePlaylist(values({ description: longest + "a" }))).toEqual({
      description: "200 caractères maximum.",
    });
  });
});
