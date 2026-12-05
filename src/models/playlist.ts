import type { Genre } from "@/models/film";
import type { FormErrors } from "@/models/validation";

export type Visibility = "private" | "shared";

export type Playlist = {
  id: string;
  name: string;
  description?: string;
  ownerId: string;
  memberIds: string[];
  visibility: Visibility;
  filmCount?: number;
  inviteCode?: string;
  createdAt: Date;
};

export type PlaylistEntry = {
  filmId: string;
  title: string;
  year?: number;
  genres: Genre[];
  coverUrl?: string;
  addedBy: string;
  addedAt: Date;
};

export const isMember = (playlist: Playlist, memberId: string): boolean =>
  playlist.memberIds.includes(memberId);

export const isOwner = (playlist: Playlist, ownerId: string): boolean =>
  playlist.ownerId === ownerId;

export type PlaylistSection = { title: string; data: Playlist[] };

// sépare les playlists de l'utilisateur de celles partagées avec lui,
// au format attendu par SectionList
export function groupPlaylists(
  playlists: Playlist[],
  userId: string,
): PlaylistSection[] {
  const sections = [
    {
      title: "Mes playlists",
      data: playlists.filter((playlist) => isOwner(playlist, userId)),
    },
    {
      title: "Partagées avec moi",
      data: playlists.filter(
        (playlist) => !isOwner(playlist, userId) && isMember(playlist, userId),
      ),
    },
  ];
  // une section vide est retirée : sans playlist, la liste affiche son message vide
  return sections.filter((section) => section.data.length > 0);
}
// même limite que isValidPlaylist() dans firestore.rules
export const PLAYLIST_NAME_MAX = 60;
export const PLAYLIST_DESCRIPTION_MAX = 200;

export type PlaylistFormValues = {
  name: string;
  description: string;
  visibility: Visibility;
};

export function validatePlaylistName(name: string): string | undefined {
  const trimmed = name.trim();
  if (!trimmed) return "Indiquez un nom.";
  if (trimmed.length > PLAYLIST_NAME_MAX) {
    return `${PLAYLIST_NAME_MAX} caractères maximum.`;
  }
  return undefined;
}

export function validatePlaylist(
  values: PlaylistFormValues,
): FormErrors<PlaylistFormValues> {
  const errors: FormErrors<PlaylistFormValues> = {};

  const nameError = validatePlaylistName(values.name);
  if (nameError) errors.name = nameError;
  if (values.description.trim().length > PLAYLIST_DESCRIPTION_MAX) {
    errors.description = `${PLAYLIST_DESCRIPTION_MAX} caractères maximum.`;
  }

  return errors;
}
