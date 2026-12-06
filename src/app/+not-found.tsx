import { Link, Stack } from "expo-router";
import { AppText } from "@/components/ui/app-text";
import { Screen } from "@/components/ui/screen";
import { theme } from "@/theme";

export default function NotFound() {
  return (
    <Screen
      maxContentWidth={720}
      style={{ justifyContent: "center", gap: theme.spacing[12] }}
    >
      <Stack.Screen options={{ headerShown: false }} />
      <AppText variant="title" accessibilityRole="header">
        Cette page n’existe pas.
      </AppText>
      <Link href="/" style={{ color: theme.colors.primary }}>
        Retour à l’accueil
      </Link>
    </Screen>
  );
}
