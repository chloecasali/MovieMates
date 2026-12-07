import { Screen } from "@/components/ui/screen";
import { StatusMessage } from "@/components/ui/status-message";
import { AuthProvider } from "@/context/auth-context";
import { PlaylistsProvider } from "@/context/playlists-context";
import { useAuth } from "@/hooks/use-auth";
import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";

export const unstable_settings = { anchor: "(tabs)" };

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthProvider>
        <RootStack />
      </AuthProvider>
    </GestureHandlerRootView>
  );
}

function RootStack() {
  const auth = useAuth();
  if (auth.status === "loading") {
    return (
      <Screen maxContentWidth={720}>
        <StatusMessage kind="loading" message="Chargement de votre session…" />
      </Screen>
    );
  }

  const signedIn = auth.status === "signedIn";

  return (
    <PlaylistsProvider>
      <Stack>
        <Stack.Protected guard={signedIn} redirectTo="/login">
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="films/[id]" />
          <Stack.Screen
            name="playlists/new"
            options={{
              presentation: "modal",
              title: "Nouvelle playlist",
              headerShown: false,
            }}
          />
          <Stack.Screen name="playlists/[id]" />
          <Stack.Screen name="join/index" />
          <Stack.Screen name="join/[code]" />
          <Stack.Screen name="+not-found" />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        </Stack.Protected>
      </Stack>
    </PlaylistsProvider>
  );
}
