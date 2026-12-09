import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Screen } from "@/components/ui/screen";
import { TextField } from "@/components/ui/text-field";
import { useAuthForm } from "@/hooks/use-auth-form";
import { RegisterValues, validateRegister } from "@/models/validation";
import { signUp } from "@/services/auth";
import { theme } from "@/theme";
import { Link } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";

export default function RegisterScreen() {
  const form = useAuthForm<RegisterValues>({
    initialValues: { name: "", email: "", password: "", confirm: "" },
    validate: validateRegister,
    onSubmit: ({ name, email, password }) => signUp(email, password, name),
  });

  return (
    <Screen maxContentWidth={520} avoidKeyboard>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        <View style={styles.heading}>
          <AppText variant="title" accessibilityRole="header">
            Créer un compte
          </AppText>
          <AppText style={styles.subtitle}>
            Rejoignez vos amis et partagez vos découvertes.
          </AppText>
        </View>

        <View style={styles.fields}>
          <TextField
            label="Nom affiché"
            value={form.values.name}
            onChangeText={(value) => form.setField("name", value)}
            error={form.errors.name}
            autoCapitalize="words"
            textContentType="name"
            autoComplete="name"
            returnKeyType="next"
          />
          <TextField
            label="E-mail"
            value={form.values.email}
            onChangeText={(value) => form.setField("email", value)}
            error={form.errors.email}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="emailAddress"
            autoComplete="email"
            returnKeyType="next"
          />
          <TextField
            label="Mot de passe"
            value={form.values.password}
            onChangeText={(value) => form.setField("password", value)}
            error={form.errors.password}
            autoCapitalize="none"
            secureTextEntry
            textContentType="newPassword"
            autoComplete="new-password"
            returnKeyType="next"
          />
          <TextField
            label="Confirmer le mot de passe"
            value={form.values.confirm}
            onChangeText={(value) => form.setField("confirm", value)}
            error={form.errors.confirm}
            autoCapitalize="none"
            secureTextEntry
            textContentType="newPassword"
            autoComplete="new-password"
            returnKeyType="done"
            onSubmitEditing={() => void form.submit()}
          />
        </View>

        {form.formError ? (
          <AppText accessibilityRole="alert" style={styles.formError}>
            {form.formError}
          </AppText>
        ) : null}

        <Button
          label="Créer mon compte"
          onPress={() => void form.submit()}
          disabled={form.sending}
          loading={form.sending}
        />

        <AppText style={styles.footer}>
          Déjà inscrit ?{" "}
          <Link href="/login" style={styles.link}>
            Se connecter
          </Link>
        </AppText>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: "center",
    gap: theme.spacing[20],
    paddingVertical: theme.spacing[24],
  },
  heading: { gap: theme.spacing[8] },
  subtitle: { color: theme.colors.muted },
  fields: { gap: theme.spacing[16] },
  formError: { color: theme.colors.primary },
  footer: { color: theme.colors.muted, textAlign: "center" },
  link: {
    color: theme.colors.primary,
    fontWeight: theme.typography.weight.semibold,
  },
});
