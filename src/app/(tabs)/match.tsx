import { StyleSheet } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { Screen } from "@/components/ui/screen";
import { theme } from "@/theme";

export default function Match() {
  return (
    <Screen style={styles.content}>
      <AppText variant="title" accessibilityRole="header">
        Match
      </AppText>
      <AppText style={styles.message}>
        Trouvez le film qui plaira à tout le monde. Cette fonctionnalité arrive
        bientôt.
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: theme.spacing[12], paddingTop: theme.spacing[12] },
  message: { color: theme.colors.muted },
});
