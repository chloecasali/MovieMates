import { useCallback, useEffect } from "react";
import { router } from "expo-router";
import {
  FlatList,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";

import { FilmCard } from "@/components/film-card";
import { EmptyState } from "@/components/empty-state";
import { FilmFiltersBar } from "@/components/film-filter-bar";
import { PlaylistBadge } from "@/components/playlist-badge";
import { Screen } from "@/components/ui/screen";
import { StatusMessage } from "@/components/ui/status-message";
import { useFilmFilters } from "@/hooks/use-film-filters";
import { useFilms } from "@/hooks/use-films";
import type { Film } from "@/models/film";
import { theme } from "@/theme";

// tableau constant : pas de nouveau tableau à chaque rendu pendant le chargement
const NO_FILMS: Film[] = [];

const keyExtractor = (film: Film) => film.id;

// carte horizontale : 1 colonne sur téléphone, 2 dès 768 px, 3 dès 1100 px
function columnsFor(width: number): number {
  if (width >= 1100) return 3;
  if (width >= 768) return 2;
  return 1;
}

const filmCount = (n: number) => `${n} film${n > 1 ? "s" : ""}`;

export default function Index() {
  // hooks en haut, avant tout retour anticipé
  const { state, reload, loadMore } = useFilms();
  const films = state.status === "success" ? state.films : NO_FILMS;
  const { filters, updateFilters, visibleFilms } = useFilmFilters(films);
  const { width } = useWindowDimensions();
  const columns = columnsFor(width);
  const renderItem = useCallback(
    ({ item }: { item: Film }) => (
      <View style={styles.cell}>
        <FilmCard
          film={item}
          onPress={() => router.push(`/films/${item.id}`)}
        />
      </View>
    ),
    [],
  );

  // les filtres écartent des films : le résultat cherché (un titre en Z,
  // par exemple) peut être sur une page pas encore chargée. On charge
  // alors toutes les pages restantes (l'API n'en a que 21).
  const isFiltering = visibleFilms.length < films.length;
  const searchingMore =
    state.status === "success" &&
    isFiltering &&
    state.hasMore &&
    !state.moreError;

  // se redéclenche après chaque page : loadingMore repasse à false
  const shouldLoadNext =
    searchingMore && state.status === "success" && !state.loadingMore;
  useEffect(() => {
    if (shouldLoadNext) loadMore();
  }, [shouldLoadNext, loadMore]);

  // titre, recherche, genres et compteur : défilent avec la liste
  const header = (
    <View style={styles.header}>
      <View style={styles.titleRow}>
        <Text style={styles.title} accessibilityRole="header">
          Rechercher
        </Text>
        <PlaylistBadge />
      </View>
      <FilmFiltersBar filters={filters} onChange={updateFilters} />
      {state.status === "success" ? (
        <View style={styles.results}>
          <Text style={styles.resultsTitle}>Résultats</Text>
          <Text style={styles.resultsCount}>
            {filmCount(visibleFilms.length)}
          </Text>
        </View>
      ) : null}
    </View>
  );

  // undefined et non null : ListFooterComponent n'accepte pas null
  const footer =
    state.status !== "success" ? undefined : searchingMore ? (
      <StatusMessage kind="loading" message="Recherche dans tous les films…" />
    ) : state.loadingMore ? (
      <StatusMessage kind="loading" message="Chargement…" />
    ) : state.moreError ? (
      <StatusMessage
        kind="error"
        message={state.moreError}
        onRetry={loadMore}
      />
    ) : !state.hasMore ? (
      <StatusMessage kind="info" message="Fin de la liste" />
    ) : undefined;

  return (
    <Screen>
      {state.status === "loading" ? (
        <>
          {header}
          <StatusMessage kind="loading" message="Chargement des films…" />
        </>
      ) : state.status === "error" ? (
        <>
          {header}
          <StatusMessage
            kind="error"
            message={state.message}
            onRetry={reload}
          />
        </>
      ) : (
        <FlatList
          // changer numColumns sans changer key fait planter FlatList
          key={columns}
          data={visibleFilms}
          numColumns={columns}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          ListHeaderComponent={header}
          ListFooterComponent={footer}
          onEndReached={loadMore}
          onEndReachedThreshold={0.5}
          columnWrapperStyle={columns > 1 ? styles.row : undefined}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            // tant qu'il reste des pages à parcourir, le footer affiche
            // le spinner : pas de « aucun film » prématuré
            state.loadingMore || searchingMore ? undefined : (
              <EmptyState
                icon="search-outline"
                title="Aucun résultat"
                message="Aucun film ne correspond aux filtres sélectionnés."
              />
            )
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: theme.spacing[18],
    paddingTop: theme.spacing[12],
    paddingBottom: theme.spacing[6],
  },
  // titre à gauche, badge des playlists à droite
  titleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: {
    color: theme.colors.text,
    fontSize: theme.typography.size[30],
    fontWeight: theme.typography.weight.extrabold,
    letterSpacing: -0.6,
  },
  results: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
  },
  resultsTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.size[18],
    fontWeight: theme.typography.weight.bold,
  },
  resultsCount: {
    color: theme.colors.muted,
    fontSize: theme.typography.size[13],
  },
  list: {
    flexGrow: 1,
    gap: theme.spacing[12],
    paddingBottom: theme.spacing[24],
  },
  row: { gap: theme.spacing[16] },
  cell: { flex: 1, minWidth: 0 },
});
