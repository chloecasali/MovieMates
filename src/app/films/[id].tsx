import { useState } from "react";
import { Image, ScrollView, StyleSheet, View } from "react-native";
import { Stack, useLocalSearchParams } from "expo-router";

import { AppText } from "@/components/ui/app-text";
import { Screen } from "@/components/ui/screen";
import { StatusMessage } from "@/components/ui/status-message";
import { useFilm } from "@/hooks/use-film-id";
import { GENRE_TYPE_LABELS } from "@/models/film";
import type { Duration } from "@/models/time";
import { theme } from "@/theme";

function formatDuration(duration?: Duration): string {
  if (!duration) return "? min";

  const totalMinutes = (duration.hours ?? 0) * 60 + (duration.minutes ?? 0);
  return totalMinutes > 0 ? `${totalMinutes} min` : "? min";
}

export default function FilmDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, reload } = useFilm(id);
  const [coverFailed, setCoverFailed] = useState(false);

  const screenTitle =
    state.status === "success" ? state.film.title : "Détail du film";

  return (
    <>
      <Stack.Screen options={{ title: screenTitle }} />
      <Screen>
        {state.status === "loading" ? (
          <StatusMessage kind="loading" message="Chargement du film…" />
        ) : state.status === "not-found" ? (
          <StatusMessage kind="empty" message="Ce film est introuvable." />
        ) : state.status === "error" ? (
          <StatusMessage
            kind="error"
            message={state.message}
            onRetry={reload}
          />
        ) : (
          <ScrollView contentContainerStyle={styles.page}>
            {state.film.coverUrl && !coverFailed ? (
              <Image
                accessibilityLabel={`Affiche de ${state.film.title}`}
                source={{ uri: state.film.coverUrl }}
                resizeMode="cover"
                onError={() => setCoverFailed(true)}
                style={styles.poster}
              />
            ) : (
              <View style={[styles.poster, styles.posterFallback]}>
                <AppText style={styles.posterTitle}>
                  {state.film.title}
                </AppText>
              </View>
            )}

            <AppText variant="title" accessibilityRole="header">
              {state.film.title}
            </AppText>
            <AppText variant="caption">
              {state.film.year ?? "Année inconnue"} ·{" "}
              {formatDuration(state.film.duration)}
              {" · "}
              {state.film.genres
                .map((genre) => GENRE_TYPE_LABELS[genre])
                .join(", ") || "Genre inconnu"}
            </AppText>
            <AppText style={styles.rating}>
              ★ {state.film.rating?.toFixed(1) ?? "—"} / 10
            </AppText>
            <AppText>
              {state.film.description || "Résumé indisponible."}
            </AppText>
          </ScrollView>
        )}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  page: {
    flexGrow: 1,
    gap: theme.spacing[16],
    paddingTop: theme.spacing[16],
    paddingBottom: theme.spacing[24],
  },
  poster: {
    width: "100%",
    maxWidth: 420,
    height: 360,
    alignSelf: "center",
    borderRadius: theme.radius[8],
    backgroundColor: theme.colors.surface,
  },
  posterFallback: {
    justifyContent: "center",
    alignItems: "center",
    padding: theme.spacing[24],
  },
  posterTitle: {
    color: theme.colors.muted,
    textAlign: "center",
  },
  rating: {
    color: theme.colors.primary,
    fontSize: theme.typography.size[16],
    fontWeight: theme.typography.weight.bold,
  },
});
