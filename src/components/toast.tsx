import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { theme } from "@/theme";

// Vue pure : bandeau en bas de l'écran ; rien n'est affiché sans message
export function Toast({ message }: { message: string | null }) {
  if (!message) return null;

  return (
    <View pointerEvents="none" style={styles.container}>
      <View style={styles.toast} accessibilityLiveRegion="polite">
        <AppText style={styles.text} numberOfLines={2}>
          {message}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    left: theme.spacing[20],
    right: theme.spacing[20],
    bottom: theme.spacing[24],
    alignItems: "center",
  },
  toast: {
    maxWidth: 480,
    paddingVertical: theme.spacing[12],
    paddingHorizontal: theme.spacing[16],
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
