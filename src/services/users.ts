import { updateProfile } from "firebase/auth";
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Timestamp,
  type Unsubscribe,
} from "firebase/firestore";

import { auth, db } from "@/services/firebase";

export type UserProfile = {
  displayName: string;
  email: string;
  createdAt: Timestamp | null;
};

function userDoc(uid: string) {
  return doc(db, "users", uid);
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const snapshot = await getDoc(userDoc(uid));
  return snapshot.exists() ? (snapshot.data() as UserProfile) : null;
}

export async function ensureUserProfile(uid: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || user.uid !== uid) throw new Error("Non connecté");

  const email = user.email?.trim();
  if (!email) throw new Error("Adresse e-mail introuvable.");

  const reference = userDoc(uid);
  const snapshot = await getDoc(reference);
  if (snapshot.exists()) return;

  const displayName = user.displayName?.trim() || email.split("@")[0];
  try {
    await setDoc(reference, {
      displayName,
      email,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    // Un autre écran ou une autre session a peut-être créé le document entre-temps.
    if ((await getDoc(reference)).exists()) return;
    throw error;
  }
}

export function subscribeUser(
  uid: string,
  onChange: (profile: UserProfile | null) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    userDoc(uid),
    (snapshot) => {
      onChange(snapshot.exists() ? (snapshot.data() as UserProfile) : null);
    },
    onError,
  );
}

export async function renameUser(
  uid: string,
  displayName: string,
): Promise<void> {
  const user = auth.currentUser;
  if (!user || user.uid !== uid) throw new Error("Non connecté");

  const normalizedDisplayName = displayName.trim();
  if (!normalizedDisplayName) throw new Error("Le nom ne peut pas être vide.");

  await updateProfile(user, { displayName: normalizedDisplayName });
  await updateDoc(userDoc(uid), { displayName: normalizedDisplayName });
}
