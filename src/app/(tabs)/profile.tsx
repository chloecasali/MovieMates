import { Redirect } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { Avatar } from "@/components/avatar";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Screen } from "@/components/ui/screen";
import { StatusMessage } from "@/components/ui/status-message";
import { TextField } from "@/components/ui/text-field";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profile";
import { signOut } from "@/services/auth";
import { renameUser } from "@/services/users";
import { theme } from "@/theme";

export default function Profile() {
  const authState = useAuth();
  const uid = authState.status === "signedIn" ? authState.user.uid : null;
  const { state, reload } = useProfile(uid);
  const [edit, setEdit] = useState<{
    uid: string;
    originalName: string;
    value: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const editedName =
    state.status === "success" &&
    edit?.uid === uid &&
    edit.originalName === state.profile.displayName
      ? edit.value
      : null;
  const displayName =
    state.status === "success" ? (editedName ?? state.profile.displayName) : "";

  async function handleSignOut() {
    if (saving) return;
    setSigningOut(true);
    setMessage(null);
    try {
      await signOut();
    } catch {
      setMessage("Impossible de vous déconnecter. Réessayez.");
      setSigningOut(false);
    }
  }

  async function handleRename() {
    if (!uid || state.status !== "success" || signingOut || saving) return;
    const nextName = displayName.trim();
    if (!nextName) {
      setMessage("Le nom ne peut pas être vide.");
      return;
    }
    if (nextName === state.profile.displayName) return;

    setSaving(true);
    setMessage(null);
    try {
      await renameUser(uid, nextName);
      setMessage("Nom mis à jour.");
    } catch {
      setMessage("Impossible d'enregistrer votre nom. Réessayez.");
    } finally {
      setSaving(false);
    }
  }

  if (authState.status === "loading") {
    return (
      <Screen maxContentWidth={560}>
        <StatusMessage kind="loading" message="Vérification de la session…" />
      </Screen>
    );
  }

  if (authState.status === "signedOut") {
    return <Redirect href="/login" />;
  }

  return (
    <Screen maxContentWidth={560} avoidKeyboard style={styles.content}>
      <AppText variant="title" accessibilityRole="header">
        Profil
      </AppText>
      {state.status === "loading" ? (
        <StatusMessage kind="loading" message="Chargement du profil…" />
      ) : state.status === "signed-out" ? (
        <Redirect href="/login" />
      ) : state.status === "error" ? (
        <StatusMessage kind="error" message={state.message} onRetry={reload} />
      ) : state.status === "success" ? (
        <ScrollView
          contentContainerStyle={styles.profile}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.identity}>
            <Avatar name={state.profile.displayName} size={88} />
            <AppText style={styles.name} accessibilityRole="header">
              {state.profile.displayName}
            </AppText>
            <AppText style={styles.email}>{state.profile.email}</AppText>
          </View>

          <View style={styles.form}>
            <TextField
              label="Nom"
              value={displayName}
              onChangeText={(value) => {
                if (!uid) return;
                setEdit({
                  uid,
                  originalName: state.profile.displayName,
                  value,
                });
                setMessage(null);
              }}
              autoCapitalize="words"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={handleRename}
            />
            <Button
              label="Enregistrer le nom"
              onPress={handleRename}
              disabled={
                editedName === null ||
                !editedName.trim() ||
                editedName.trim() === state.profile.displayName ||
                signingOut
              }
              loading={saving}
            />
          </View>

          {message ? (
            <AppText
              accessibilityLiveRegion="polite"
              style={
                message === "Nom mis à jour." ? styles.success : styles.error
              }
            >
              {message}
            </AppText>
          ) : null}

          <Button
            label="Se déconnecter"
            variant="secondary"
            onPress={handleSignOut}
            loading={signingOut}
            disabled={saving}
          />
        </ScrollView>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: theme.spacing[12], paddingTop: theme.spacing[12] },
  profile: {
    flexGrow: 1,
    gap: theme.spacing[24],
    paddingTop: theme.spacing[12],
    paddingBottom: theme.spacing[24],
  },
  identity: { alignItems: "center", gap: theme.spacing[8] },
  name: {
    marginTop: theme.spacing[8],
    fontSize: theme.typography.size[20],
    fontWeight: theme.typography.weight.bold,
  },
  email: { color: theme.colors.muted },
  form: { gap: theme.spacing[12] },
  success: { color: theme.colors.success, textAlign: "center" },
  error: { color: theme.colors.primary, textAlign: "center" },
});
