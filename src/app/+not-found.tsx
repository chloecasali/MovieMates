import { router, Stack } from "expo-router";

import { EmptyState } from "@/components/empty-state";
import { Screen } from "@/components/ui/screen";

export default function NotFound() {
  return (
    <Screen maxContentWidth={720}>
      <Stack.Screen options={{ headerShown: false }} />
      <EmptyState
        icon="alert-circle-outline"
        title="Cette page n’existe pas."
        message="Le lien est invalide ou la page n’est plus disponible."
        action={{
          label: "Retour à l’accueil",
          onPress: () => router.replace("/"),
        }}
      />
    </Screen>
  );
}
