import { router } from "expo-router";
import { useCallback, useState } from "react";
import {
  FlatList,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";

import { EmptyState } from "@/components/empty-state";
import { FilmCard } from "@/components/film-card";
import { FilmFiltersBar } from "@/components/film-filter-bar";
import { PlaylistBadge } from "@/components/playlist-badge";
import { PlaylistPicker } from "@/components/playlist-picker";
import { SkeletonList } from "@/components/skeleton";
import { Toast } from "@/components/toast";
import { Screen } from "@/components/ui/screen";
import { StatusMessage } from "@/components/ui/status-message";
import { useFilmFilters } from "@/hooks/use-film-filters";
import { useFilmPlaylists } from "@/hooks/use-film-playlists";
import { useFilms } from "@/hooks/use-films";
import { useToast } from "@/hooks/use-toast";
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
  // film dont on choisit la playlist ; null = sélecteur fermé
  const [picking, setPicking] = useState<Film | null>(null);
  const toast = useToast();
  // après un ajout, le sélecteur se ferme pour laisser voir la confirmation
  const picker = useFilmPlaylists(
    picking,
    (name) => {
      setPicking(null);
      toast.show(`Ajouté à ${name}`);
    },
    (name) => {
      setPicking(null);
      toast.show(`Déjà dans ${name}`);
    },
  );
  // hooks en haut, avant tout retour anticipé
  const { state, reload, loadMore } = useFilms();
  const films = state.status === "success" ? state.films : NO_FILMS;
  const { filters, updateFilters, visibleFilms, search } =
    useFilmFilters(films);
  const { width } = useWindowDimensions();
  const columns = columnsFor(width);
  const renderItem = useCallback(
    ({ item }: { item: Film }) => (
      <View style={styles.cell}>
        <FilmCard
          film={item}
          onPress={() => router.push(`/films/${item.id}`)}
          onAdd={() => setPicking(item)}
        />
      </View>
    ),
    [],
  );

  // Une recherche textuelle filtre le catalogue complet après 300 ms;
  // sans texte, la liste paginée reste celle de la découverte.
  const searching = filters.query.trim() !== "";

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
    state.status !== "success" ? undefined : search.state.status ===
      "loading" ? (
      <SkeletonList variant="film" count={4} columns={columns} />
    ) : search.state.status === "error" ? (
      <StatusMessage
        kind="error"
        message={search.state.message}
        onRetry={search.reload}
      />
    ) : searching ? undefined : state.loadingMore ? (
      <SkeletonList variant="film" count={6} columns={columns} />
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
    <Screen maxContentWidth={1120} avoidKeyboard>
      {state.status === "loading" ? (
        <>
          {header}
          <SkeletonList variant="film" count={6} columns={columns} />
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
          onEndReached={searching ? undefined : loadMore}
          onEndReachedThreshold={0.5}
          columnWrapperStyle={columns > 1 ? styles.row : undefined}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            // Le footer gère le chargement et les erreurs de recherche.
            // Ne pas afficher un état vide tant que le résultat est inconnu.
            state.loadingMore ||
            search.state.status === "loading" ||
            search.state.status === "error" ? undefined : (
              <EmptyState
                icon="search-outline"
                title="Aucun résultat"
                message="Aucun film ne correspond aux filtres sélectionnés."
              />
            )
          }
        />
      )}
      <PlaylistPicker
        filmTitle={picking?.title ?? null}
        playlists={picker.playlists}
        containing={picker.containing}
        loading={picker.loading}
        busyId={picker.busyId}
        error={picker.error}
        onRetry={picker.retry}
        onToggle={picker.toggle}
        onCreatePlaylist={() => {
          if (!picking) return;
          const filmSnapshot = {
            id: picking.id,
            title: picking.title,
            ...(picking.year ? { year: picking.year } : {}),
            genres: picking.genres,
            ...(picking.coverUrl ? { coverUrl: picking.coverUrl } : {}),
          };
          setPicking(null);
          router.push({
            pathname: "/playlists/new",
            params: { filmSnapshot: JSON.stringify(filmSnapshot) },
          });
        }}
        onClose={() => setPicking(null)}
      />
      <Toast message={toast.message} />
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
