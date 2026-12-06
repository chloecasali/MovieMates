import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { StatusBar } from "expo-status-bar";

import { Button } from "@/components/ui/button";
import { Screen } from "@/components/ui/screen";
import { ScreenHeader } from "@/components/ui/screen-header";
import { StatusMessage } from "@/components/ui/status-message";
import { useAuth } from "@/hooks/useAuth";
import { joinWithCode } from "@/services/invites";

export default function JoinByCodeScreen() {
  const { code: routeCode } = useLocalSearchParams<{
    code?: string | string[];
  }>();
  const auth = useAuth();
  const uid = auth.status === "signedIn" ? auth.user.uid : undefined;
  const code = Array.isArray(routeCode)
    ? (routeCode[0] ?? "")
    : (routeCode ?? "");
  const attempted = useRef<string | undefined>(undefined);
  const [error, setError] = useState<{ code: string; message: string }>();

  useEffect(() => {
    if (!uid || !code.trim()) return;

    const attemptKey = `${uid}:${code}`;
    if (attempted.current === attemptKey) return;
    attempted.current = attemptKey;

    let active = true;
    joinWithCode(code, uid)
      .then((playlistId) => {
        if (!active) return;
        if (!playlistId) {
          setError({
            code,
            message: "Code inconnu. Vérifiez le code puis réessayez.",
          });
          return;
        }
        router.replace({
          pathname: "/playlists/[id]",
          params: { id: playlistId },
        });
      })
      .catch(() => {
        if (active) {
          setError({
            code,
            message: "Impossible de rejoindre cette playlist. Réessayez.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [code, uid]);

  const message = !code.trim()
    ? "Ce lien d’invitation est incomplet."
    : error?.code === code
      ? error.message
      : undefined;

  return (
    <Screen maxContentWidth={560}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="light" />
      <ScreenHeader title="Invitation" />
      {message ? (
        <>
          <StatusMessage kind="error" message={message} />
          <Button
            label="Saisir un autre code"
            variant="secondary"
            onPress={() => router.replace("/join")}
          />
        </>
      ) : (
        <StatusMessage kind="loading" message="Ouverture de l’invitation…" />
      )}
    </Screen>
  );
}
