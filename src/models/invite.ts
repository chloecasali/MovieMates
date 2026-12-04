// lettres et chiffres sans 0, O, 1 ni I : un code se dicte sans confusion
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const CODE_LENGTH = 6;

// invites/{code} pointe vers la playlist à rejoindre
export type Invite = {
  code: string;
  playlistId: string;
  createdBy: string;
  createdAt: Date;
};

// le tirage est un paramètre : un test peut passer une suite de nombres fixe
export function generateCode(random: () => number = Math.random): string {
  return Array.from(
    { length: CODE_LENGTH },
    () => ALPHABET[Math.floor(random() * ALPHABET.length)],
  ).join("");
}
