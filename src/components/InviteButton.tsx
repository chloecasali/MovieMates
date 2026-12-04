import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { invite } from "@/services/share";
import { theme } from "@/theme";

export function InviteButton({ code }: { code: string }) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string>();
  const [failed, setFailed] = useState(false);

  const handleInvite = async () => {
    setLoading(true);
    setMessage(undefined);
    setFailed(false);

    try {
      const result = await invite(code);
      if (result === "copied") setMessage("Lien copié dans le presse-papiers.");
    } catch {
      setFailed(true);
      setMessage("Impossible de partager le lien. Réessayez.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.codeBlock}>
        <AppText variant="caption">Code d’invitation</AppText>
        <AppText selectable style={styles.code}>
          {code}
        </AppText>
      </View>
      <Button
        label="Inviter"
        variant="secondary"
        loading={loading}
        onPress={handleInvite}
      />
      {message ? (
        <AppText
          accessibilityRole={failed ? "alert" : undefined}
          style={[styles.message, failed && styles.error]}
        >
          {message}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: theme.spacing[10],
    padding: theme.spacing[14],
    borderRadius: theme.radius[14],
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  codeBlock: { gap: theme.spacing[4] },
  code: {
    fontSize: theme.typography.size[20],
    fontWeight: theme.typography.weight.bold,
    letterSpacing: 2,
  },
  message: { color: theme.colors.success },
  error: { color: theme.colors.primary },
});
