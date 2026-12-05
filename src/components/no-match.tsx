import { router } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";

import { Poster } from "@/components/poster";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { StatusMessage } from "@/components/ui/status-message";
import { useFilm } from "@/hooks/use-film-id";
import type { FilmLikes } from "@/models/match";
import { theme } from "@/theme";

type NoMatchProps = {
  ranking: FilmLikes[];
  onRestart: () => void;
  restarting?: boolean;
  restartError?: string;
};

function RankedFilm({ item, place }: { item: FilmLikes; place: number }) {
  const { state } = useFilm(item.filmId);

  return (
    <View style={styles.rankedFilm}>
      <AppText style={styles.place}>#{place}</AppText>
      {state.status === "success" ? (
        <>
          <Poster
            id={state.film.id}
            title={state.film.title}
            uri={state.film.coverUrl}
            width={66}
          />
          <View style={styles.rankedDetails}>
            <AppText style={styles.rankedTitle} numberOfLines={2}>
              {state.film.title}
            </AppText>
            <AppText variant="caption">
              {item.likes} J&apos;aime{item.likes > 1 ? "s" : ""}
            </AppText>
          </View>
          <Button
            label="Voir"
            variant="ghost"
            onPress={() =>
              router.push({
                pathname: "/films/[id]",
                params: { id: item.filmId },
              })
            }
          />
        </>
      ) : state.status === "loading" ? (
        <AppText style={styles.loadingFilm}>Chargement du film…</AppText>
      ) : (
        <View style={styles.rankedDetails}>
          <AppText style={styles.rankedTitle}>Film indisponible</AppText>
          <AppText variant="caption">
            {item.likes} J&apos;aime{item.likes > 1 ? "s" : ""}
          </AppText>
        </View>
      )}
    </View>
  );
}

export function NoMatch({
  ranking,
  onRestart,
  restarting = false,
  restartError,
}: NoMatchProps) {
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.heading}>
        <AppText style={styles.eyebrow}>RÉSULTAT DU MATCH</AppText>
        <AppText style={styles.title} accessibilityRole="header">
          Pas de match cette fois
        </AppText>
        <AppText style={styles.subtitle}>
          Voici les films qui ont reçu le plus de J&apos;aime.
        </AppText>
      </View>

      <View style={styles.ranking}>
        {ranking.length > 0 ? (
          ranking.map((item, index) => (
            <RankedFilm key={item.filmId} item={item} place={index + 1} />
          ))
        ) : (
          <StatusMessage
            kind="info"
            message="Aucun film n’a reçu de J’aime pendant cette session."
          />
        )}
      </View>

      {restartError ? (
        <AppText style={styles.error} accessibilityRole="alert">
          {restartError}
        </AppText>
      ) : null}
      <Button
        label="Nouvelle session"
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
    gap: theme.spacing[18],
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
    fontSize: theme.typography.size[26],
    fontWeight: theme.typography.weight.extrabold,
    textAlign: "center",
  },
  subtitle: {
    color: theme.colors.muted,
    fontSize: theme.typography.size[15],
    textAlign: "center",
  },
  ranking: { gap: theme.spacing[10] },
  rankedFilm: {
    minHeight: 92,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[10],
    padding: theme.spacing[10],
    borderRadius: theme.radius[16],
    backgroundColor: theme.colors.surface,
  },
  place: {
    width: 28,
    color: theme.colors.primary,
    fontSize: theme.typography.size[16],
    fontWeight: theme.typography.weight.bold,
  },
  rankedDetails: { flex: 1, gap: theme.spacing[4] },
  rankedTitle: { fontWeight: theme.typography.weight.semibold },
  loadingFilm: { flex: 1, color: theme.colors.muted },
  error: { color: theme.colors.primary, textAlign: "center" },
});
