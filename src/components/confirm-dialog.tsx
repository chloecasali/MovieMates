import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from "react-native";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { theme } from "@/theme";

type ConfirmDialogProps = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  error?: string;
  busy?: boolean;
  children?: ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  error,
  busy = false,
  children,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!busy) onCancel();
      }}
    >
      <KeyboardAvoidingView
        accessibilityViewIsModal
        behavior={Platform.select({ ios: "padding", android: "height" })}
        style={styles.backdrop}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fermer la boîte de dialogue"
          accessibilityState={{ disabled: busy }}
          disabled={busy}
          onPress={onCancel}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.dialog}>
          <AppText style={styles.title} accessibilityRole="header">
            {title}
          </AppText>
          <AppText style={styles.message}>{message}</AppText>
          {children}
          {error ? (
            <AppText accessibilityRole="alert" style={styles.error}>
              {error}
            </AppText>
          ) : null}
          <View style={styles.actions}>
            <Button
              label="Annuler"
              variant="secondary"
              disabled={busy}
              onPress={onCancel}
            />
            <Button label={confirmLabel} onPress={onConfirm} loading={busy} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "center",
    padding: theme.spacing[24],
    backgroundColor: theme.colors.overlay,
  },
  dialog: {
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    gap: theme.spacing[12],
    padding: theme.spacing[20],
    borderRadius: theme.radius[18],
    backgroundColor: theme.colors.surface,
  },
  title: {
    color: theme.colors.text,
    fontSize: theme.typography.size[18],
    fontWeight: theme.typography.weight.bold,
  },
  message: { color: theme.colors.textSecondary },
  error: { color: theme.colors.primary },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: theme.spacing[8],
    marginTop: theme.spacing[4],
  },
});
