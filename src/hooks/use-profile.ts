import { useCallback, useEffect, useState } from "react";

import {
  ensureUserProfile,
  subscribeUser,
  type UserProfile,
} from "@/services/users";

export type ProfileState =
  | { status: "signed-out" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; profile: UserProfile };

export function useProfile(uid: string | null) {
  const [result, setResult] = useState<{
    uid: string;
    state: Exclude<ProfileState, { status: "signed-out" }>;
  } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!uid) return;

    let active = true;
    let creatingProfile = false;
    const showError = () => {
      if (!active) return;
      setResult({
        uid,
        state: {
          status: "error",
          message: "Impossible de charger le profil. Réessayez.",
        },
      });
    };

    const unsubscribe = subscribeUser(
      uid,
      (profile) => {
        if (!active) return;
        if (!profile) {
          if (creatingProfile) return;
          creatingProfile = true;
          setResult({ uid, state: { status: "loading" } });
          void ensureUserProfile(uid).catch(showError);
          return;
        }

        setResult({
          uid,
          state: { status: "success", profile },
        });
      },
      showError,
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [uid, attempt]);

  const reload = useCallback(() => {
    setResult(null);
    setAttempt((current) => current + 1);
  }, []);

  const state: ProfileState = !uid
    ? { status: "signed-out" }
    : result?.uid !== uid
      ? { status: "loading" }
      : result.state;

  return { state, reload };
}
