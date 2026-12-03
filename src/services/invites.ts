import {
  collection,
  deleteDoc,
  doc,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { generateCode } from "@/models/invite";
import { db } from "@/services/firebase";

const invitesCollection = collection(db, "invites");

// les règles refusent d'écraser une invitation existante : si le code tiré
// est déjà pris, setDoc échoue et on retente une fois avec un autre code
async function createInvite(playlistId: string, uid: string): Promise<string> {
  for (let attempt = 1; ; attempt++) {
    const code = generateCode();
    try {
      await setDoc(doc(invitesCollection, code), {
        playlistId,
        createdBy: uid,
        createdAt: Date.now(),
      });
      return code;
    } catch (error) {
      if (attempt === 2) throw error;
    }
  }
}

// le propriétaire passe sa playlist en partagée ; renvoie le code à transmettre
export async function sharePlaylist(
  playlistId: string,
  uid: string,
): Promise<string> {
  const code = await createInvite(playlistId, uid);
  await updateDoc(doc(db, "playlists", playlistId), {
    visibility: "shared",
    inviteCode: code,
  });
  return code;
}

// un nouveau code remplace l'ancien, qui est supprimé : l'ancien lien ne marche plus
export async function regenerateCode(
  playlistId: string,
  uid: string,
  oldCode: string,
): Promise<string> {
  const code = await sharePlaylist(playlistId, uid);
  await deleteDoc(doc(invitesCollection, oldCode));
  return code;
}
