import { FirebaseError } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db } from "@/services/firebase";

const MESSAGES: Record<string, string> = {
  "auth/email-already-in-use": "Un compte existe déjà avec cet e-mail.",
  "auth/invalid-email": "Adresse e-mail invalide.",
  "auth/invalid-credential": "E-mail ou mot de passe incorrect.",
  "auth/invalid-login-credentials": "E-mail ou mot de passe incorrect.",
  "auth/wrong-password": "E-mail ou mot de passe incorrect.",
  "auth/user-not-found": "E-mail ou mot de passe incorrect.",
  "auth/weak-password": "Le mot de passe doit faire au moins 6 caractères.",
  "auth/missing-password": "Veuillez saisir un mot de passe.",
  "auth/missing-email": "Veuillez saisir une adresse e-mail.",
  "auth/user-disabled": "Ce compte a été désactivé.",
  "auth/too-many-requests":
    "Trop de tentatives. Veuillez réessayer un peu plus tard.",
  "auth/network-request-failed":
    "Connexion impossible. Vérifiez votre accès à Internet.",
};

export async function signUp(
  email: string,
  password: string,
  displayName: string,
): Promise<User> {
  const normalizedEmail = email.trim();
  const normalizedDisplayName = displayName.trim();
  const { user } = await createUserWithEmailAndPassword(
    auth,
    normalizedEmail,
    password,
  );

  await updateProfile(user, { displayName: normalizedDisplayName });
  await setDoc(doc(db, "users", user.uid), {
    displayName: normalizedDisplayName,
    email: user.email ?? normalizedEmail,
    createdAt: serverTimestamp(),
  });

  return user;
}

export async function signIn(email: string, password: string): Promise<User> {
  const { user } = await signInWithEmailAndPassword(
    auth,
    email.trim(),
    password,
  );
  return user;
}

export function signOut(): Promise<void> {
  return firebaseSignOut(auth);
}

export function authMessage(error: unknown): string {
  if (error instanceof FirebaseError) {
    return MESSAGES[error.code] ?? "Une erreur est survenue, réessayez.";
  }

  return "Une erreur est survenue, réessayez.";
}
