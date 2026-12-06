import { useEffect } from "react";
import { StyleSheet, View, type DimensionValue } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

import { theme } from "@/theme";

type SkeletonVariant = "film" | "playlist";

type SkeletonListProps = {
  variant: SkeletonVariant;
  count: number;
  // grille de l'écran Films : même nombre de colonnes que la liste réelle
  columns?: number;
};

// pulsation partagée par toute la liste : les blocs clignotent ensemble
// (Reanimated coupe l'animation si « Réduire les animations » est activé)
function usePulse() {
  const opacity = useSharedValue(1);

  useEffect(() => {
    opacity.value = withRepeat(
      withTiming(0.5, { duration: PULSE_DURATION }),
      -1,
      true,
    );
  }, [opacity]);

  return useAnimatedStyle(() => ({ opacity: opacity.value }));
}

function Bone({
  width,
  height,
  radius = theme.radius[4],
}: {
  width: DimensionValue;
  height: number;
  radius?: number;
}) {
  return (
    <View style={[styles.bone, { width, height, borderRadius: radius }]} />
  );
}

// même gabarit que FilmCard : affiche 80 px, titre, sous-titre, bouton « + »
function FilmSkeleton() {
  return (
    <View style={styles.film}>
      <View style={[styles.bone, styles.poster]} />
      <View style={styles.texts}>
        <Bone width="70%" height={16} />
        <Bone width="40%" height={13} />
      </View>
      <Bone width={ADD_SIZE} height={ADD_SIZE} radius={theme.radius[22]} />
    </View>
  );
}

// même gabarit que PlaylistRow : carte bordée, nom, infos, pastilles
function PlaylistSkeleton() {
  return (
    <View style={styles.playlist}>
      <View style={styles.texts}>
        <Bone width="55%" height={15} />
        <Bone width="35%" height={12} />
      </View>
      <Bone width={AVATAR_SIZE} height={AVATAR_SIZE} radius={AVATAR_SIZE / 2} />
    </View>
  );
}

// Vue pure : silhouettes grises à la place de la liste pendant le chargement
export function SkeletonList({
  variant,
  count,
  columns = 1,
}: SkeletonListProps) {
  const pulse = usePulse();
  const Item = variant === "film" ? FilmSkeleton : PlaylistSkeleton;
  const perRow = Math.max(1, columns);
  const rows = Array.from({ length: Math.ceil(count / perRow) }, (_, r) =>
    Array.from({ length: perRow }, (_, c) => r * perRow + c < count),
  );

  return (
    <Animated.View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Chargement…"
      style={[styles.list, pulse]}
    >
      {rows.map((cells, r) => (
        <View key={r} style={styles.row}>
          {cells.map((filled, c) => (
            // cellule vide en fin de grille : garde la largeur des colonnes
            <View key={c} style={styles.cell}>
              {filled ? <Item /> : null}
            </View>
          ))}
        </View>
      ))}
    </Animated.View>
  );
}

const PULSE_DURATION = 800;
const COVER_SIZE = 80;
const ADD_SIZE = 44;
const AVATAR_SIZE = 28;

const styles = StyleSheet.create({
  list: { gap: theme.spacing[12] },
  row: { flexDirection: "row", gap: theme.spacing[16] },
  cell: { flex: 1, minWidth: 0 },
  bone: { backgroundColor: theme.colors.borderStrong },
  texts: { flex: 1, minWidth: 0, gap: theme.spacing[8] },
  film: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[14],
  },
  poster: {
    width: COVER_SIZE,
    aspectRatio: 2 / 3,
    borderRadius: theme.radius[8],
  },
  playlist: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[12],
    paddingHorizontal: theme.spacing[14],
    paddingVertical: theme.spacing[12],
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius[18],
    backgroundColor: theme.colors.surface,
  },
});
