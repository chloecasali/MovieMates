import { Image, StyleSheet, View } from "react-native";

import { posterColor } from "@/components/poster";
import { AppText } from "@/components/ui/app-text";
import { GENRE_TYPE_LABELS } from "@/models/film";
import type { MatchCandidate } from "@/models/match";
import { theme } from "@/theme";

// année et genres : « 2023 · Drame · Thriller »
function candidateMeta(card: MatchCandidate): string {
  return [card.year, ...card.genres.map((genre) => GENRE_TYPE_LABELS[genre])]
    .filter(Boolean)
    .join(" · ");
}

// Vue pure : une carte de la pile (maquette Swipe). L'affiche remplit la
// carte ; sans affiche, un fond coloré avec le titre en grand.
export function SwipeCard({ card }: { card: MatchCandidate }) {
  return (
    <View
      style={[styles.card, { backgroundColor: posterColor(card.filmId) }]}
      accessibilityLabel={`${card.title}, ${candidateMeta(card)}, ajouté par ${card.addedBy}`}
    >
      {card.coverUrl ? (
        <Image
          source={{ uri: card.coverUrl }}
          resizeMode="cover"
          style={StyleSheet.absoluteFill}
        />
      ) : null}

      <View style={styles.top}>
        <View style={styles.tags}>
          {card.genres.slice(0, 2).map((genre) => (
            <View key={genre} style={styles.tag}>
              <AppText style={styles.tagLabel}>
                {GENRE_TYPE_LABELS[genre]}
              </AppText>
            </View>
          ))}
        </View>
        {card.coverUrl ? null : (
          <AppText style={styles.bigTitle} numberOfLines={4}>
            {card.title.toUpperCase()}
          </AppText>
        )}
      </View>

      <View style={styles.info}>
        <AppText style={styles.title} numberOfLines={2}>
          {card.title}
        </AppText>
        <AppText style={styles.meta} numberOfLines={1}>
          {candidateMeta(card)}
        </AppText>
        <AppText style={styles.addedBy} numberOfLines={1}>
          Ajouté par {card.addedBy}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    overflow: "hidden",
    borderRadius: 26,
  },
  top: {
    flex: 1,
    justifyContent: "space-between",
    padding: theme.spacing[22],
  },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: theme.spacing[6] },
  tag: {
    height: 28,
    justifyContent: "center",
    paddingHorizontal: theme.spacing[12],
    borderRadius: theme.radius[14],
    backgroundColor: theme.colors.overlay,
  },
  tagLabel: {
    fontSize: theme.typography.size[12],
    fontWeight: theme.typography.weight.semibold,
  },
  bigTitle: {
    color: theme.colors.text,
    opacity: 0.92,
    fontSize: theme.typography.size[46],
    lineHeight: 44,
    fontWeight: theme.typography.weight.extrabold,
    letterSpacing: -1.5,
  },
  info: {
    gap: theme.spacing[6],
    paddingTop: theme.spacing[18],
    paddingHorizontal: theme.spacing[22],
    paddingBottom: theme.spacing[22],
    backgroundColor: theme.colors.background,
  },
  title: {
    fontSize: theme.typography.size[24],
    fontWeight: theme.typography.weight.bold,
  },
  meta: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.size[14],
  },
  addedBy: { color: theme.colors.muted, fontSize: theme.typography.size[13] },
});
