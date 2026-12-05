import type { Genre } from "@/models/film";
import type { Playlist, PlaylistEntry } from "@/models/playlist";

// une session de match : les membres d'une playlist votent sur ses films
// jusqu'à trouver un film aimé par tous
export type MatchStatus = "open" | "matched" | "closed";

export type MatchSession = {
  id: string;
  playlistId: string;
  // figés au lancement : quelqu'un qui rejoint la playlist ensuite ne bloque pas le match
  memberIds: string[];
  // les films à voter, tirés de la playlist
  candidateIds: string[];
  status: MatchStatus;
  matchedFilmId?: string;
  createdAt: Date;
};

// « J'aime » (liked: true) ou « Passer » (liked: false) d'un membre sur un film
export type Vote = { uid: string; filmId: string; liked: boolean };

export type FilmLikes = { filmId: string; likes: number };

export function hasMatchMembers(
  playlist: Pick<Playlist, "visibility" | "memberIds">,
): boolean {
  return (
    playlist.visibility === "shared" && new Set(playlist.memberIds).size >= 2
  );
}

export function canStartMatch(
  playlist: Pick<Playlist, "visibility" | "memberIds">,
  filmCount: number,
): boolean {
  return hasMatchMembers(playlist) && filmCount >= 2;
}

// premier film aimé par tous les membres, ou undefined.
// un « Passer » ne compte jamais : seuls les votes liked comptent
export function computeMatch(
  votes: Vote[],
  memberIds: string[],
): string | undefined {
  if (memberIds.length === 0) return undefined;

  const likedBy = new Map<string, Set<string>>();
  for (const vote of votes) {
    if (!vote.liked) continue;
    const members = likedBy.get(vote.filmId) ?? new Set<string>();
    members.add(vote.uid);
    likedBy.set(vote.filmId, members);
  }

  for (const [filmId, members] of likedBy) {
    if (memberIds.every((uid) => members.has(uid))) return filmId;
  }
  return undefined;
}

// films aimés au moins une fois, du plus aimé au moins aimé.
// sort est stable : à égalité, le film aimé en premier reste devant
export function rankByLikes(votes: Vote[]): FilmLikes[] {
  const counts = new Map<string, number>();
  for (const vote of votes) {
    if (vote.liked) counts.set(vote.filmId, (counts.get(vote.filmId) ?? 0) + 1);
  }
  return [...counts]
    .map(([filmId, likes]) => ({ filmId, likes }))
    .sort((a, b) => b.likes - a.likes);
}

// la session est finie si elle n'est plus ouverte,
// ou si chaque membre a voté sur chaque film
export function isFinished(votes: Vote[], session: MatchSession): boolean {
  if (session.status !== "open") return true;

  const voted = new Set(votes.map((vote) => `${vote.uid}_${vote.filmId}`));
  return session.memberIds.every((uid) =>
    session.candidateIds.every((filmId) => voted.has(`${uid}_${filmId}`)),
  );
}

// une carte de la pile : l'instantané du film enregistré dans la playlist
export type MatchCandidate = {
  filmId: string;
  title: string;
  year?: number;
  genres: Genre[];
  coverUrl?: string;
  // nom de la personne qui a ajouté le film
  addedBy: string;
};

// les films de la session qu'un membre n'a pas encore votés, dans l'ordre
// de la session ; addedByName traduit un uid en nom affichable
export function remainingCandidates(
  session: MatchSession,
  entries: PlaylistEntry[],
  votes: Vote[],
  uid: string,
  addedByName: (uid: string) => string,
): MatchCandidate[] {
  const voted = new Set(
    votes.filter((vote) => vote.uid === uid).map((vote) => vote.filmId),
  );
  const byId = new Map(entries.map((entry) => [entry.filmId, entry]));
  return session.candidateIds.flatMap((filmId) => {
    const entry = byId.get(filmId);
    if (!entry || voted.has(filmId)) return [];
    return [
      {
        filmId,
        title: entry.title,
        ...(entry.year ? { year: entry.year } : {}),
        genres: entry.genres,
        ...(entry.coverUrl ? { coverUrl: entry.coverUrl } : {}),
        addedBy: addedByName(entry.addedBy),
      },
    ];
  });
}
