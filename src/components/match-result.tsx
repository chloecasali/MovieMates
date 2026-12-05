import { router } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";

import { Poster } from "@/components/poster";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { StatusMessage } from "@/components/ui/status-message";
import { useFilm } from "@/hooks/use-film-id";
import { theme } from "@/theme";

type MatchResultProps = {
  movieId: string;
  onRestart: () => void;
  restarting?: boolean;
  restartError?: string;
};

export function MatchResult({
  movieId,
  onRestart,
  restarting = false,
  restartError,
}: MatchResultProps) {
  const { state, reload } = useFilm(movieId);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.heading}>
        <AppText style={styles.eyebrow}>RÉSULTAT DU MATCH</AppText>
        <AppText style={styles.title} accessibilityRole="header">
          C&apos;est un match !
        </AppText>
        <AppText style={styles.subtitle}>
          Vous avez trouvé un film qui plaît à tout le monde.
        </AppText>
      </View>

      <View style={styles.filmCard}>
        {state.status === "loading" ? (
          <StatusMessage kind="loading" message="Chargement du film…" />
        ) : state.status === "error" ? (
          <StatusMessage
            kind="error"
            message={state.message}
            onRetry={reload}
          />
        ) : state.status === "not-found" ? (
          <StatusMessage
            kind="error"
            message="La fiche de ce film est introuvable."
            onRetry={reload}
          />
        ) : (
          <>
            <Poster
              id={state.film.id}
              title={state.film.title}
              uri={state.film.coverUrl}
              width={196}
            />
            <AppText
              style={styles.filmTitle}
              accessibilityRole="header"
              numberOfLines={3}
            >
              {state.film.title}
            </AppText>
            <AppText style={styles.filmDetails}>
              {[
                state.film.year,
                state.film.duration
                  ? `${state.film.duration.hours}h${String(state.film.duration.minutes).padStart(2, "0")}`
                  : undefined,
              ]
                .filter(Boolean)
                .join(" · ")}
            </AppText>
            <Button
              label="Voir le film"
              onPress={() =>
                router.push({
                  pathname: "/films/[id]",
                  params: { id: state.film.id },
                })
              }
            />
          </>
        )}
      </View>

      {restartError ? (
        <AppText style={styles.error} accessibilityRole="alert">
          {restartError}
        </AppText>
      ) : null}
      <Button
        label="Nouvelle session"
        variant="secondary"
        onPress={onRestart}
        loading={restarting}
        disabled={restarting}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: "center",
    gap: theme.spacing[20],
    paddingVertical: theme.spacing[20],
  },
  heading: { alignItems: "center", gap: theme.spacing[8] },
  eyebrow: {
    color: theme.colors.primary,
    fontSize: theme.typography.size[12],
    fontWeight: theme.typography.weight.bold,
    letterSpacing: 1.4,
  },
  title: {
    fontSize: theme.typography.size[30],
    fontWeight: theme.typography.weight.extrabold,
    textAlign: "center",
  },
  subtitle: {
    color: theme.colors.muted,
    fontSize: theme.typography.size[15],
    textAlign: "center",
  },
  filmCard: {
    alignItems: "center",
    gap: theme.spacing[12],
    padding: theme.spacing[18],
    borderRadius: theme.radius[24],
    backgroundColor: theme.colors.surface,
  },
  filmTitle: {
    fontSize: theme.typography.size[22],
    fontWeight: theme.typography.weight.bold,
    textAlign: "center",
  },
  filmDetails: { color: theme.colors.muted, textAlign: "center" },
  error: { color: theme.colors.primary, textAlign: "center" },
});
