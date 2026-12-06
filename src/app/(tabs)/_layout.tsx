import Ionicons from "@expo/vector-icons/Ionicons";
import { Tabs } from "expo-router/js-tabs";
import type { ColorValue } from "react-native";
import { OfflineBanner } from "@/components/offline-banner";
import { useOnline } from "@/hooks/use-online";
import { theme } from "@/theme";

const icon = (name: keyof typeof Ionicons.glyphMap) => {
  function TabBarIcon({ color, size }: { color: ColorValue; size: number }) {
    return (
      <Ionicons
        name={name}
        color={typeof color === "string" ? color : undefined}
        size={size}
      />
    );
  }

  return TabBarIcon;
};

export default function TabsLayout() {
  const online = useOnline();

  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: theme.colors.primary,
          tabBarInactiveTintColor: theme.colors.muted,
          tabBarStyle: {
            backgroundColor: theme.colors.tabBar,
            borderTopColor: theme.colors.border,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{ title: "Découvrir", tabBarIcon: icon("film-outline") }}
        />
        <Tabs.Screen
          name="playlists"
          options={{ title: "Playlists", tabBarIcon: icon("list-outline") }}
        />
        <Tabs.Screen
          name="match"
          options={{ title: "Match", tabBarIcon: icon("heart-outline") }}
        />
        <Tabs.Screen
          name="profile"
          options={{ title: "Profil", tabBarIcon: icon("person-outline") }}
        />
      </Tabs>
      {/* posé après les onglets pour passer au-dessus */}
      {online ? null : <OfflineBanner />}
    </>
  );
}
