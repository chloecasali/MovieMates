import { router, Stack } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Screen } from "@/components/ui/screen";
import { ScreenHeader } from "@/components/ui/screen-header";
import { TextField } from "@/components/ui/text-field";
import { usePlaylistForm } from "@/hooks/use-playlist-form";
import { usePlaylistsContext } from "@/hooks/use-playlists-context";
import {
  PLAYLIST_DESCRIPTION_MAX,
  PLAYLIST_NAME_MAX,
  type Visibility,
} from "@/models/playlist";
import { theme } from "@/theme";

const VISIBILITIES: { id: Visibility; label: string; hint: string }[] = [
  {
    id: "private",
    label: "Privée",
    hint: "Vous seul la voyez.",
  },
  {
    id: "shared",
    label: "Partagée",
    hint: "Un code d'invitation est créé pour inviter vos amis.",
  },
];

export default function NewPlaylistScreen() {
  const { create } = usePlaylistsContext();
  const form = usePlaylistForm(async (values) => {
    const id = await create(values);
    // replace : le retour depuis la playlist ne rouvre pas le formulaire
    router.replace({ pathname: "/playlists/[id]", params: { id } });
  });
  const selected = VISIBILITIES.find(
    (item) => item.id === form.values.visibility,
  );

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      <ScreenHeader title="Nouvelle playlist" />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <TextField
          label="Nom"
          value={form.values.name}
          onChangeText={(name) => form.setField("name", name)}
          error={form.errors.name}
          placeholder="Ex. Soirée SF"
          maxLength={PLAYLIST_NAME_MAX}
          autoFocus
          returnKeyType="next"
          editable={!form.sending}
        />
        <TextField
          label="Description (facultative)"
          value={form.values.description}
          onChangeText={(description) =>
            form.setField("description", description)
          }
          error={form.errors.description}
          placeholder="De quoi parle cette playlist ?"
          maxLength={PLAYLIST_DESCRIPTION_MAX}
          multiline
          editable={!form.sending}
          style={styles.description}
        />
        <View style={styles.visibility}>
          <AppText variant="caption" style={styles.label}>
            Visibilité
          </AppText>
          <View style={styles.chips}>
            {VISIBILITIES.map((item) => (
              <Chip
                key={item.id}
                label={item.label}
                selected={form.values.visibility === item.id}
                disabled={form.sending}
                onPress={() => form.setField("visibility", item.id)}
              />
            ))}
          </View>
          <AppText variant="caption">{selected?.hint}</AppText>
        </View>
        {form.formError ? (
          <AppText accessibilityRole="alert" style={styles.error}>
            {form.formError}
          </AppText>
        ) : null}
        <Button
          label="Créer la playlist"
          onPress={form.submit}
          loading={form.sending}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: theme.spacing[20],
    paddingTop: theme.spacing[8],
    paddingBottom: theme.spacing[24],
  },
  description: {
    minHeight: 96,
    paddingTop: theme.spacing[12],
    textAlignVertical: "top",
  },
  visibility: { gap: theme.spacing[8] },
  label: { color: theme.colors.textSecondary },
  chips: { flexDirection: "row", gap: theme.spacing[8] },
  error: { color: theme.colors.primary },
});
