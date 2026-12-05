import {
  arrayUnion,
  collection,
  doc,
  getDoc,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { generateCode } from "@/models/invite";
import { db } from "@/services/firebase";

const invitesCollection = collection(db, "invites");
const MAX_CODE_ATTEMPTS = 10;

// Rejoint une playlist avec un code dicté ou reçu dans un lien.
export async function joinWithCode(
  raw: string,
  uid: string,
): Promise<string | undefined> {
  const code = raw.trim().toUpperCase();
  if (!code) return undefined;

  const inviteSnapshot = await getDoc(doc(invitesCollection, code));
  if (!inviteSnapshot.exists()) return undefined;

  const { playlistId } = inviteSnapshot.data() as { playlistId: string };
  const playlistRef = doc(db, "playlists", playlistId);

  // déjà membre (propriétaire compris) : les règles refuseraient l'ajout, on ouvre directement
  const alreadyMember = await getDoc(playlistRef).then(
    (snapshot) =>
      Array.isArray(snapshot.data()?.memberIds) &&
      snapshot.data()?.memberIds.includes(uid),
    // lecture refusée par les règles : on n'est pas encore membre
    () => false,
  );
  if (alreadyMember) return playlistId;

  await updateDoc(playlistRef, {
    memberIds: arrayUnion(uid),
    // rangé sous l'uid : les règles vérifient que chacun donne lui-même un code valide
    [`joinCodes.${uid}`]: code,
  });
  return playlistId;
}

// Vérifie qu'un code n'est pas déjà utilisé avant de préparer le batch.
async function generateAvailableCode(): Promise<string> {
  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
    const code = generateCode();
    const inviteSnapshot = await getDoc(doc(invitesCollection, code));
    if (!inviteSnapshot.exists()) return code;
  }

  throw new Error("Impossible de générer un code d'invitation disponible.");
}

// le propriétaire passe sa playlist en partagée ; renvoie le code à transmettre
export async function sharePlaylist(
  playlistId: string,
  uid: string,
): Promise<string> {
  const playlistSnapshot = await getDoc(doc(db, "playlists", playlistId));
  if (!playlistSnapshot.exists()) {
    throw new Error("La playlist est introuvable.");
  }

  const playlistData = playlistSnapshot.data();
  if (
    playlistData.ownerId !== uid ||
    !Array.isArray(playlistData.memberIds) ||
    !playlistData.memberIds.includes(uid)
  ) {
    throw new Error("Seul le propriétaire peut partager cette playlist.");
  }
  if (
    playlistData.visibility === "shared" &&
    typeof playlistData.inviteCode === "string"
  ) {
    return playlistData.inviteCode;
  }

  const code = await generateAvailableCode();
  const batch = writeBatch(db);
  batch.set(doc(invitesCollection, code), {
    playlistId,
    createdBy: uid,
    createdAt: Date.now(),
  });
  batch.update(doc(db, "playlists", playlistId), {
    visibility: "shared",
    inviteCode: code,
  });
  await batch.commit();
  return code;
}

// un nouveau code remplace l'ancien, qui est supprimé : l'ancien lien ne marche plus
export async function regenerateCode(
  playlistId: string,
  uid: string,
  oldCode: string,
): Promise<string> {
  const oldInviteRef = doc(invitesCollection, oldCode);
  const oldInviteSnapshot = await getDoc(oldInviteRef);
  if (
    oldInviteSnapshot.exists() &&
    oldInviteSnapshot.data().playlistId !== playlistId
  ) {
    throw new Error("Le code d'invitation ne correspond pas à cette playlist.");
  }

  const code = await generateAvailableCode();
  const batch = writeBatch(db);
  if (oldInviteSnapshot.exists()) batch.delete(oldInviteRef);
  batch.set(doc(invitesCollection, code), {
    playlistId,
    createdBy: uid,
    createdAt: Date.now(),
  });
  batch.update(doc(db, "playlists", playlistId), {
    visibility: "shared",
    inviteCode: code,
  });
  await batch.commit();
  return code;
}
