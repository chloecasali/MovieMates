import { useEffect, useState } from "react";

import { getUserProfile, type UserProfile } from "@/services/users";

export type PlaylistMember = UserProfile & { uid: string };

export function useMembers(memberIds: string[]): PlaylistMember[] {
  const key = memberIds.join(",");
  const [result, setResult] = useState<{
    key: string;
    members: PlaylistMember[];
  }>({ key: "", members: [] });

  useEffect(() => {
    let active = true;

    Promise.all(
      memberIds.map(async (uid) => {
        try {
          const profile = await getUserProfile(uid);
          return profile ? { ...profile, uid } : null;
        } catch {
          return null;
        }
      }),
    ).then((profiles) => {
      if (active) {
        setResult({
          key,
          members: profiles.filter(
            (profile): profile is PlaylistMember => profile !== null,
          ),
        });
      }
    });

    return () => {
      active = false;
    };
    // La clé représente le contenu de la liste et évite les relectures à chaque rendu.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return result.key === key ? result.members : [];
}
