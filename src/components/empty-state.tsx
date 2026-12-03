import Ionicons from "@expo/vector-icons/Ionicons";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { theme } from "@/theme";

type EmptyStateProps = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  message: string;
  action?: { label: string; onPress: () => void };
};

export function EmptyState({ icon, title, message, action }: EmptyStateProps) {
  return (
    <View style={styles.box}>
      <Ionicons name={icon} size={48} color={theme.colors.muted} />
      <AppText style={styles.title} accessibilityRole="header">
        {title}
      </AppText>
      <AppText style={styles.message}>{message}</AppText>
      {action ? <Button label={action.label} onPress={action.onPress} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing[12],
    padding: theme.spacing[24],
  },
  title: {
    fontSize: theme.typography.size[18],
    fontWeight: theme.typography.weight.bold,
    textAlign: "center",
  },
  message: {
    color: theme.colors.muted,
    fontSize: theme.typography.size[15],
    textAlign: "center",
  },
});
