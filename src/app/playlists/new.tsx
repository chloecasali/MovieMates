import { router, Stack, useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Screen } from "@/components/ui/screen";
import { ScreenHeader } from "@/components/ui/screen-header";
import { TextField } from "@/components/ui/text-field";
import { useOnline } from "@/hooks/use-online";
import { usePlaylistForm } from "@/hooks/use-playlist-form";
import { usePlaylistsContext } from "@/hooks/use-playlists-context";
import { GENRES, type Film, type Genre } from "@/models/film";
import {
  PLAYLIST_DESCRIPTION_MAX,
  PLAYLIST_NAME_MAX,
  type Visibility,
} from "@/models/playlist";
import { addFilmOnce } from "@/services/playlists";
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

type FilmSnapshot = Pick<Film, "id" | "title" | "year" | "genres" | "coverUrl">;

const GENRE_SET = new Set<string>(GENRES);

function parseFilmSnapshot(
  value: string | string[] | undefined,
): FilmSnapshot | null {
  if (typeof value !== "string") return null;

  try {
    const parsed: unknown = JSON.parse(value);
    if (!parsed || typeof parsed !== "object") return null;

    const candidate = parsed as Record<string, unknown>;
    if (
      typeof candidate.id !== "string" ||
      typeof candidate.title !== "string" ||
      !Array.isArray(candidate.genres) ||
      !candidate.genres.every(
        (genre): genre is Genre =>
          typeof genre === "string" && GENRE_SET.has(genre),
      )
    ) {
      return null;
    }

    return {
      id: candidate.id,
      title: candidate.title,
      ...(typeof candidate.year === "number" ? { year: candidate.year } : {}),
      genres: candidate.genres,
      ...(typeof candidate.coverUrl === "string"
        ? { coverUrl: candidate.coverUrl }
        : {}),
    };
  } catch {
    return null;
  }
}

export default function NewPlaylistScreen() {
  const { create, share, userId } = usePlaylistsContext();
  const { filmSnapshot: filmSnapshotParam } = useLocalSearchParams<{
    filmSnapshot?: string;
  }>();
  const filmToAdd = parseFilmSnapshot(filmSnapshotParam);
  const online = useOnline();
  const createdPlaylistId = useRef<string | null>(null);
  const [playlistCreated, setPlaylistCreated] = useState(false);
  const form = usePlaylistForm(async (values) => {
    if (filmSnapshotParam && !filmToAdd) {
      throw new Error("Film invalide");
    }
    if (filmToAdd && !userId) {
      throw new Error("Connexion nécessaire");
    }

    // hors ligne, Firestore garde l'écriture et l'envoie au retour du réseau,
    // mais sa promesse n'aboutit qu'à ce moment-là : on ne l'attend pas.
    // Refusée plus tard, elle disparaît de l'écran de la playlist, qui écoute
    // Firestore
    const send = async (write: Promise<void>) => {
      if (online) await write;
      else write.catch(() => {});
    };

    let id = createdPlaylistId.current;
    if (!id) {
      const created = create({
        name: values.name,
        description: values.description,
      });
      await send(created.saved);
      id = created.id;
    }
    createdPlaylistId.current = id;
    setPlaylistCreated(true);

    if (values.visibility === "shared") {
      await share(id);
    }

    if (filmToAdd && userId) {
      await send(
        addFilmOnce(id, {
          filmId: filmToAdd.id,
          title: filmToAdd.title,
          ...(filmToAdd.year ? { year: filmToAdd.year } : {}),
          genres: filmToAdd.genres,
          ...(filmToAdd.coverUrl ? { coverUrl: filmToAdd.coverUrl } : {}),
          addedBy: userId,
        }),
      );
    }

    // replace : le retour depuis la playlist ne rouvre pas le formulaire
    router.replace({
      pathname: "/playlists/[id]",
      params: {
        id,
        ...(filmToAdd ? { addedTo: values.name.trim() } : {}),
      },
    });
  }, "Impossible d'enregistrer la playlist. Réessayez.");
  const selected = VISIBILITIES.find(
    (item) => item.id === form.values.visibility,
  );

  return (
    <Screen maxContentWidth={680} avoidKeyboard>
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
          editable={!form.sending && !playlistCreated}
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
          editable={!form.sending && !playlistCreated}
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
                disabled={form.sending || playlistCreated}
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
          label={
            playlistCreated
              ? "Réessayer"
              : filmSnapshotParam
                ? "Créer et ajouter le film"
                : "Créer la playlist"
          }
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
