import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Screen } from "@/components/ui/screen";
import { TextField } from "@/components/ui/text-field";
import { useAuthForm } from "@/hooks/use-auth-form";
import { LoginValues, validateLogin } from "@/models/validation";
import { signIn } from "@/services/auth";
import { theme } from "@/theme";
import { Link } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";

export default function LoginScreen() {
  const form = useAuthForm<LoginValues>({
    initialValues: { email: "", password: "" },
    validate: validateLogin,
    onSubmit: ({ email, password }) => signIn(email, password),
  });

  return (
    <Screen maxContentWidth={520} avoidKeyboard>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        <View style={styles.heading}>
          <AppText variant="title" accessibilityRole="header">
            Bon retour parmi nous
          </AppText>
          <AppText style={styles.subtitle}>
            Connectez-vous pour retrouver vos films et playlists.
          </AppText>
        </View>

        <View style={styles.fields}>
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
            textContentType="password"
            autoComplete="current-password"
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
          label="Se connecter"
          onPress={() => void form.submit()}
          disabled={form.sending}
          loading={form.sending}
        />

        <AppText style={styles.footer}>
          Pas encore de compte ?{" "}
          <Link href="/register" style={styles.link}>
            S’inscrire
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
