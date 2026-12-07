import { router, Stack, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Screen } from "@/components/ui/screen";
import { ScreenHeader } from "@/components/ui/screen-header";
import { StatusMessage } from "@/components/ui/status-message";
import { useAuth } from "@/hooks/use-auth";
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
  // retryable : erreur réseau (réessayer peut marcher), pas un code inconnu
  const [error, setError] = useState<{
    code: string;
    message: string;
    retryable: boolean;
  }>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!uid || !code.trim()) return;

    const attemptKey = `${uid}:${code}:${attempt}`;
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
            retryable: false,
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
            message:
              "Impossible de rejoindre cette playlist. Vérifiez votre connexion.",
            retryable: true,
          });
        }
      });

    return () => {
      active = false;
    };
  }, [code, uid, attempt]);

  const retry = () => {
    setError(undefined); // repasse par « Ouverture de l'invitation… »
    setAttempt((n) => n + 1);
  };
  const canRetry = error?.code === code && error.retryable;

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
          <StatusMessage
            kind="error"
            message={message}
            onRetry={canRetry ? retry : undefined}
          />{" "}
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
