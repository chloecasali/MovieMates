import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { PlaylistsProvider } from "@/context/playlists-context";
import { AuthProvider } from "@/context/AuthContext";

export const unstable_settings = { anchor: "(tabs)" };

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthProvider>
        <PlaylistsProvider>
          <Stack>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          </Stack>
        </PlaylistsProvider>
      </AuthProvider>
    </GestureHandlerRootView>
  );
}
