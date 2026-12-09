import Ionicons from "@expo/vector-icons/Ionicons";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/app-text";
import { theme } from "@/theme";

// Vue pure : bandeau posé au-dessus des écrans, sous l'encoche.
// Il ne bloque pas le toucher des éléments qu'il recouvre.
export function OfflineBanner() {
  const insets = useSafeAreaInsets();

  return (
    <View
      pointerEvents="none"
      style={[styles.container, { top: insets.top + theme.spacing[8] }]}
    >
      <View style={styles.banner} accessibilityLiveRegion="polite">
        <Ionicons
          name="cloud-offline-outline"
          size={16}
          color={theme.colors.text}
        />
        <AppText style={styles.text}>Hors ligne</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    left: theme.spacing[20],
    right: theme.spacing[20],
    alignItems: "center",
  },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[8],
    paddingVertical: theme.spacing[8],
    paddingHorizontal: theme.spacing[14],
    borderWidth: 1,
    borderColor: theme.colors.borderStrong,
    borderRadius: theme.radius[14],
    backgroundColor: theme.colors.surface,
  },
  text: {
    color: theme.colors.text,
    fontSize: theme.typography.size[14],
    fontWeight: theme.typography.weight.medium,
  },
});
