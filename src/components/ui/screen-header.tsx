import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { theme } from "@/theme";

export function ScreenHeader({ title }: { title: string }) {
  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/playlists");
    }
  };

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Retour"
        hitSlop={8}
        onPress={goBack}
        style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
      >
        <Ionicons name="chevron-back" size={21} color={theme.colors.text} />
      </Pressable>
      <AppText
        accessibilityRole="header"
        numberOfLines={1}
        style={styles.title}
      >
        {title}
      </AppText>
      <View style={styles.trailingSpace} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[12],
    marginBottom: theme.spacing[8],
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius[20],
    backgroundColor: theme.colors.surface,
  },
  pressed: { opacity: 0.75 },
  title: {
    flex: 1,
    fontSize: theme.typography.size[20],
    fontWeight: theme.typography.weight.bold,
  },
  trailingSpace: { width: 40 },
});
