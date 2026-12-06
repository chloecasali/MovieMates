import { EmptyState } from "@/components/empty-state";
import { PlaylistPicker } from "@/components/playlist-picker";
import { Toast } from "@/components/toast";
import { AppText } from "@/components/ui/app-text";
import { Screen } from "@/components/ui/screen";
import { StatusMessage } from "@/components/ui/status-message";
import { useFilm } from "@/hooks/use-film-id";
import { useFilmPlaylists } from "@/hooks/use-film-playlists";
import { useToast } from "@/hooks/use-toast";
import { GENRE_TYPE_LABELS } from "@/models/film";
import type { Duration } from "@/models/time";
import { theme } from "@/theme";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, View } from "react-native";

function formatDuration(duration?: Duration): string | undefined {
  if (!duration) return undefined;

  const hours = duration.hours ?? 0;
  const minutes = duration.minutes ?? 0;
  if (hours > 0) return `${hours}h${String(minutes).padStart(2, "0")}`;
  return minutes > 0 ? `${minutes} min` : undefined;
}

export default function FilmDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, reload } = useFilm(id);
  const [coverFailed, setCoverFailed] = useState(false);
  // le sélecteur de playlists est-il ouvert ?
  const [picking, setPicking] = useState(false);
  const toast = useToast();
  const film = state.status === "success" ? state.film : null;
  // après un ajout, le sélecteur se ferme pour laisser voir la confirmation
  const picker = useFilmPlaylists(
    picking ? film : null,
    (name) => {
      setPicking(false);
      toast.show(`Ajouté à ${name}`);
    },
    (name) => {
      setPicking(false);
      toast.show(`Déjà dans ${name}`);
    },
  );

  const backToCatalog = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <Screen maxContentWidth={1080} style={styles.screen}>
        <StatusBar style="light" />
        {state.status === "loading" ? (
          <StatusMessage kind="loading" message="Chargement du film…" />
        ) : state.status === "not-found" ? (
          <EmptyState
            icon="film-outline"
            title="Film introuvable"
            message="Ce film est introuvable."
          />
        ) : state.status === "error" ? (
          <StatusMessage
            kind="error"
            message={state.message}
            onRetry={reload}
          />
        ) : (
          <ScrollView contentContainerStyle={styles.page}>
            <View style={styles.hero}>
              {state.film.coverUrl && !coverFailed ? (
                <Image
                  accessibilityLabel={`Affiche de ${state.film.title}`}
                  source={{ uri: state.film.coverUrl }}
                  resizeMode="cover"
                  onError={() => setCoverFailed(true)}
                  style={styles.heroImage}
                />
              ) : (
                <View style={styles.heroFallback} />
              )}
              <View pointerEvents="none" style={styles.heroScrim} />

              <View style={styles.heroControls}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Retour au catalogue"
                  hitSlop={8}
                  onPress={backToCatalog}
                  style={styles.iconButton}
                >
                  <Ionicons
                    name="chevron-back"
                    size={21}
                    color={theme.colors.text}
                  />
                </Pressable>
                <View style={styles.iconButton}>
                  <Ionicons
                    name="share-outline"
                    size={19}
                    color={theme.colors.text}
                  />
                </View>
              </View>

              <View pointerEvents="none" style={styles.trailerPrompt}>
                <View style={styles.playButton}>
                  <Ionicons name="play" size={20} color={theme.colors.text} />
                </View>
                <AppText style={styles.trailerLabel}>
                  Bande-annonce indisponible
                </AppText>
              </View>
            </View>

            <View style={styles.content}>
              <View style={styles.summary}>
                {state.film.coverUrl && !coverFailed ? (
                  <Image
                    accessibilityLabel={`Affiche de ${state.film.title}`}
                    source={{ uri: state.film.coverUrl }}
                    resizeMode="cover"
                    style={styles.poster}
                  />
                ) : (
                  <View
                    accessible
                    accessibilityRole="image"
                    accessibilityLabel={`Affiche de ${state.film.title}`}
                    style={[styles.poster, styles.posterFallback]}
                  >
                    <AppText style={styles.posterTitle} numberOfLines={3}>
                      {state.film.originalTitle.toUpperCase()}
                    </AppText>
                  </View>
                )}
                <View style={styles.summaryText}>
                  <AppText
                    variant="title"
                    accessibilityRole="header"
                    numberOfLines={3}
                    style={styles.title}
                  >
                    {state.film.title}
                  </AppText>
                  <AppText variant="caption" style={styles.metadata}>
                    {[
                      state.film.year?.toString(),
                      formatDuration(state.film.duration),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </AppText>
                </View>
              </View>

              {state.film.genres.length > 0 || (state.film.rating ?? 0) > 0 ? (
                <View style={styles.genres}>
                  {state.film.genres.map((genre) => (
                    <View key={genre} style={styles.genreChip}>
                      <AppText style={styles.genreLabel}>
                        {GENRE_TYPE_LABELS[genre]}
                      </AppText>
                    </View>
                  ))}
                  {state.film.rating !== undefined && state.film.rating > 0 ? (
                    <View style={styles.genreChip}>
                      <AppText style={styles.genreLabel}>
                        Note {state.film.rating?.toFixed(1)}
                      </AppText>
                    </View>
                  ) : null}
                </View>
              ) : null}

              <View style={styles.actions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Ajouter à une playlist"
                  onPress={() => setPicking(true)}
                  style={({ pressed }) => [
                    styles.primaryAction,
                    pressed && styles.pressed,
                  ]}
                >
                  <Ionicons
                    name="add"
                    size={20}
                    color={theme.colors.onPrimary}
                  />
                  <AppText style={styles.primaryActionLabel}>
                    Ajouter à une playlist
                  </AppText>
                </Pressable>
                <View style={styles.secondaryActions}>
                  <View style={styles.secondaryAction}>
                    <Ionicons
                      name="checkmark"
                      size={16}
                      color={theme.colors.text}
                    />
                    <AppText style={styles.secondaryActionLabel}>
                      Déjà vu ?
                    </AppText>
                  </View>
                  <View style={styles.secondaryAction}>
                    <Ionicons
                      name="arrow-forward"
                      size={16}
                      color={theme.colors.text}
                    />
                    <AppText style={styles.secondaryActionLabel}>
                      Proposer à un ami
                    </AppText>
                  </View>
                </View>
              </View>

              <View style={styles.section}>
                <AppText style={styles.sectionTitle}>Synopsis</AppText>
                <AppText style={styles.description}>
                  {state.film.description || "Résumé indisponible."}
                </AppText>
              </View>

              {state.film.platforms?.length ? (
                <View style={styles.section}>
                  <AppText style={styles.sectionTitle}>Où le regarder</AppText>
                  <View style={styles.platforms}>
                    {state.film.platforms.map((platform) => (
                      <View key={platform} style={styles.platformCard}>
                        <View style={styles.platformIcon}>
                          <Ionicons
                            name="tv-outline"
                            size={18}
                            color={theme.colors.textSecondary}
                          />
                        </View>
                        <AppText style={styles.platformName} numberOfLines={1}>
                          {platform}
                        </AppText>
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}

              {state.film.casting?.length ? (
                <View style={styles.section}>
                  <AppText style={styles.sectionTitle}>Casting</AppText>
                  <View style={styles.cast}>
                    {state.film.casting.map((name) => {
                      const initials = name
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((part) => part[0])
                        .join("")
                        .toUpperCase();

                      return (
                        <View key={name} style={styles.castMember}>
                          <View style={styles.castAvatar}>
                            <AppText style={styles.castInitials}>
                              {initials}
                            </AppText>
                          </View>
                          <AppText style={styles.castName} numberOfLines={2}>
                            {name}
                          </AppText>
                        </View>
                      );
                    })}
                  </View>
                </View>
              ) : null}
            </View>
          </ScrollView>
        )}
        <PlaylistPicker
          filmTitle={picking && film ? film.title : null}
          playlists={picker.playlists}
          containing={picker.containing}
          loading={picker.loading}
          busyId={picker.busyId}
          error={picker.error}
          onRetry={picker.retry}
          onToggle={picker.toggle}
          onCreatePlaylist={() => {
            if (!film) return;
            const filmSnapshot = {
              id: film.id,
              title: film.title,
              ...(film.year ? { year: film.year } : {}),
              genres: film.genres,
              ...(film.coverUrl ? { coverUrl: film.coverUrl } : {}),
            };
            setPicking(false);
            router.push({
              pathname: "/playlists/new",
              params: { filmSnapshot: JSON.stringify(filmSnapshot) },
            });
          }}
          onClose={() => setPicking(false)}
        />
        <Toast message={toast.message} />
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingHorizontal: 0,
    backgroundColor: theme.colors.background,
  },
  page: {
    flexGrow: 1,
    paddingBottom: theme.spacing[24],
  },
  hero: {
    height: 280,
    position: "relative",
    overflow: "hidden",
    backgroundColor: "#57452a",
  },
  heroImage: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0.78,
  },
  heroFallback: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "#57452a",
  },
  heroScrim: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(15, 14, 19, 0.22)",
  },
  heroControls: {
    position: "absolute",
    top: theme.spacing[12],
    left: theme.spacing[14],
    right: theme.spacing[14],
    flexDirection: "row",
    justifyContent: "space-between",
  },
  iconButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius[20],
    backgroundColor: "rgba(15, 14, 19, 0.58)",
  },
  trailerPrompt: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing[24],
    paddingTop: theme.spacing[24],
  },
  playButton: {
    width: 60,
    height: 60,
    alignItems: "center",
    justifyContent: "center",
    paddingLeft: 3,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.82)",
    borderRadius: theme.radius[34],
    backgroundColor: "rgba(15, 14, 19, 0.22)",
  },
  trailerLabel: {
    color: theme.colors.text,
    fontSize: theme.typography.size[12],
    textShadowColor: "rgba(0,0,0,0.45)",
    textShadowRadius: 4,
  },
  content: {
    paddingHorizontal: 14,
  },
  summary: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[14],
    marginTop: -28,
    marginBottom: theme.spacing[18],
    zIndex: 1,
  },
  poster: {
    width: 96,
    height: 140,
    borderRadius: theme.radius[10],
    backgroundColor: theme.colors.surface,
  },
  posterFallback: {
    justifyContent: "flex-end",
    padding: theme.spacing[10],
  },
  posterTitle: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size[12],
    fontWeight: theme.typography.weight.bold,
  },
  summaryText: {
    flex: 1,
    minWidth: 0,
    gap: theme.spacing[4],
    paddingTop: theme.spacing[20],
  },
  title: {
    fontSize: theme.typography.size[20],
    lineHeight: 22,
  },
  metadata: {
    fontSize: theme.typography.size[12],
  },
  genres: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing[8],
    marginBottom: theme.spacing[18],
  },
  genreChip: {
    minHeight: 30,
    justifyContent: "center",
    paddingHorizontal: theme.spacing[12],
    borderWidth: 1,
    borderColor: theme.colors.borderStrong,
    borderRadius: theme.radius[16],
  },
  genreLabel: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size[11],
  },
  actions: {
    gap: theme.spacing[8],
    marginBottom: theme.spacing[22],
  },
  primaryAction: {
    height: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing[6],
    borderRadius: theme.radius[14],
    backgroundColor: theme.colors.primaryBackground,
  },
  pressed: { opacity: 0.8 },
  primaryActionLabel: {
    color: theme.colors.onPrimary,
    fontSize: theme.typography.size[13],
    fontWeight: theme.typography.weight.semibold,
  },
  secondaryActions: {
    flexDirection: "row",
    gap: theme.spacing[8],
  },
  secondaryAction: {
    flex: 1,
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing[6],
    paddingHorizontal: theme.spacing[8],
    borderRadius: theme.radius[14],
    backgroundColor: theme.colors.surface,
  },
  secondaryActionLabel: {
    color: theme.colors.text,
    fontSize: theme.typography.size[11],
    fontWeight: theme.typography.weight.medium,
  },
  section: {
    gap: theme.spacing[10],
    marginBottom: theme.spacing[22],
  },
  sectionTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.size[16],
    fontWeight: theme.typography.weight.bold,
  },
  description: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size[12],
    lineHeight: 18,
  },
  platforms: {
    gap: theme.spacing[8],
  },
  platformCard: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[10],
    paddingHorizontal: theme.spacing[12],
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius[14],
  },
  platformIcon: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius[8],
    backgroundColor: theme.colors.surface,
  },
  platformName: {
    flex: 1,
    color: theme.colors.text,
    fontSize: theme.typography.size[13],
  },
  cast: {
    flexDirection: "row",
    gap: theme.spacing[12],
  },
  castMember: {
    flex: 1,
    alignItems: "center",
    gap: theme.spacing[6],
  },
  castAvatar: {
    width: 52,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius[28],
    backgroundColor: theme.colors.surface,
  },
  castInitials: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size[13],
    fontWeight: theme.typography.weight.semibold,
  },
  castName: {
    color: theme.colors.text,
    textAlign: "center",
    fontSize: theme.typography.size[11],
    lineHeight: 14,
  },
});
