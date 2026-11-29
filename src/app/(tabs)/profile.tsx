import { StyleSheet } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { Screen } from "@/components/ui/screen";
import { theme } from "@/theme";

export default function Profile() {
  return (
    <Screen style={styles.content}>
      <AppText variant="title" accessibilityRole="header">
        Profil
      </AppText>
      <AppText style={styles.message}>
        Votre profil et vos préférences apparaîtront ici.
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: theme.spacing[12], paddingTop: theme.spacing[12] },
  message: { color: theme.colors.muted },
});
