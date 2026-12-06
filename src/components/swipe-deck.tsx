import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { EmptyState } from "@/components/empty-state";
import { SwipeCard } from "@/components/swipe-card";
import type { MatchCandidate } from "@/models/match";
import { theme } from "@/theme";

type SwipeDeckProps = {
  cards: MatchCandidate[];
  // vers la droite (ou ♥) : liked = true ; vers la gauche (ou ✕) : false
  onSwipe: (card: MatchCandidate, liked: boolean) => void;
  // bouton ⓘ ; absent = bouton caché
  onOpenDetails?: (card: MatchCandidate) => void;
};

// distance à dépasser pour qu'un glissé compte comme un vote
const THRESHOLD = 120;
// un geste vif compte même s'il est court
const FLICK_VELOCITY = 800;
const EXIT_DURATION = 220;

// Vue pure : la pile de cartes (maquette Swipe). Le vote part par onSwipe ;
// la pile retire aussitôt la carte, sans attendre la réponse de Firestore.
export function SwipeDeck({ cards, onSwipe, onOpenDetails }: SwipeDeckProps) {
  const { width } = useWindowDimensions();
  // la carte sort complètement de l'écran, rotation comprise
  const exitX = width * 1.5;

  // cartes déjà votées ici : elles disparaissent avant que le parent
  // ne reçoive le vote enregistré
  const [gone, setGone] = useState<string[]>([]);
  const visible = cards.filter((card) => !gone.includes(card.filmId));
  const top = visible[0];
  const next = visible[1];
  const topId = top?.filmId;

  const x = useSharedValue(0);

  // nouvelle carte du dessus : elle repart du centre
  useEffect(() => {
    x.set(0);
  }, [topId, x]);

  // films déjà envoyés à onSwipe : un double appui ne vote pas deux fois,
  // même si l'écran ne s'est pas encore redessiné entre les deux
  const votedRef = useRef(new Set<string>());

  const finish = (filmId: string, liked: boolean) => {
    if (votedRef.current.has(filmId)) return;
    const card = cards.find((item) => item.filmId === filmId);
    if (!card) return;
    votedRef.current.add(filmId);
    setGone((current) => [...current, filmId]);
    onSwipe(card, liked);
  };

  const pan = usePanGesture({
    enabled: !!topId,
    // un léger mouvement vertical n'est pas un glissé
    activeOffsetX: [-10, 10],
    onUpdate: (event) => {
      x.set(event.translationX);
    },
    onDeactivate: (event) => {
      const flick = Math.abs(event.velocityX) > FLICK_VELOCITY;
      if (!topId || (Math.abs(x.get()) < THRESHOLD && !flick)) {
        x.set(withSpring(0));
        return;
      }
      const liked = (flick ? event.velocityX : x.get()) > 0;
      x.set(
        withTiming(
          liked ? exitX : -exitX,
          { duration: EXIT_DURATION },
          (finished) => {
            if (finished) scheduleOnRN(finish, topId, liked);
          },
        ),
      );
    },
  });

  // boutons ✕ et ♥ : même sortie que le glissé
  const swipe = (liked: boolean) => {
    if (!topId) return;
    x.set(
      withTiming(
        liked ? exitX : -exitX,
        { duration: EXIT_DURATION },
        (finished) => {
          if (finished) scheduleOnRN(finish, topId, liked);
        },
      ),
    );
  };

  const topStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { rotate: `${x.get() / 20}deg` }],
  }));

  // la carte suivante se redresse à mesure que celle du dessus s'en va
  const nextStyle = useAnimatedStyle(() => {
    const progress = interpolate(
      Math.abs(x.get()),
      [0, THRESHOLD],
      [0, 1],
      Extrapolation.CLAMP,
    );
    return {
      opacity: 0.6 + 0.4 * progress,
      transform: [{ rotate: `${3 * (1 - progress)}deg` }],
    };
  });

  return (
    <View style={styles.container}>
      <View style={styles.stack}>
        {!top ? (
          <EmptyState
            icon="checkmark-done-outline"
            title="Vous avez voté pour tous les films"
            message="Le résultat s'affiche dès que tout le monde a fini."
          />
        ) : (
          <>
            {next ? (
              <Animated.View
                key={next.filmId}
                pointerEvents="none"
                style={[styles.next, nextStyle]}
              >
                <SwipeCard card={next} />
              </Animated.View>
            ) : null}
            <GestureDetector gesture={pan}>
              <Animated.View key={top.filmId} style={[styles.top, topStyle]}>
                <SwipeCard card={top} />
              </Animated.View>
            </GestureDetector>
          </>
        )}
      </View>

      <View style={styles.buttons}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Pas ce soir"
          accessibilityState={{ disabled: !top }}
          disabled={!top}
          onPress={() => swipe(false)}
          style={({ pressed }) => [
            styles.round,
            styles.pass,
            pressed && styles.pressed,
            !top && styles.disabled,
          ]}
        >
          <Ionicons name="close" size={30} color={theme.colors.text} />
        </Pressable>
        {onOpenDetails ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Détails du film"
            accessibilityState={{ disabled: !top }}
            disabled={!top}
            onPress={() => top && onOpenDetails(top)}
            style={({ pressed }) => [
              styles.info,
              pressed && styles.pressed,
              !top && styles.disabled,
            ]}
          >
            <Ionicons
              name="information-circle-outline"
              size={24}
              color={theme.colors.textSecondary}
            />
          </Pressable>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="J'ai envie"
          accessibilityState={{ disabled: !top }}
          disabled={!top}
          onPress={() => swipe(true)}
          style={({ pressed }) => [
            styles.round,
            styles.like,
            pressed && styles.pressed,
            !top && styles.disabled,
          ]}
        >
          <Ionicons name="heart" size={30} color={theme.colors.onPrimary} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  stack: { flex: 1, marginTop: theme.spacing[20] },
  // carte suivante, un peu en retrait et penchée (maquette)
  next: {
    position: "absolute",
    top: 0,
    bottom: theme.spacing[18],
    left: theme.spacing[16],
    right: theme.spacing[16],
  },
  top: {
    position: "absolute",
    top: theme.spacing[8],
    bottom: 0,
    left: 0,
    right: 0,
    shadowColor: theme.colors.background,
    shadowOpacity: 0.55,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 24 },
    elevation: 12,
  },
  buttons: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing[22],
    paddingTop: theme.spacing[24],
    paddingBottom: theme.spacing[24],
  },
  round: {
    width: 68,
    height: 68,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 34,
  },
  pass: {
    borderWidth: 1.5,
    borderColor: theme.colors.borderInput,
    backgroundColor: theme.colors.surface,
  },
  like: { backgroundColor: theme.colors.primaryBackground },
  info: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: theme.colors.borderInput,
    borderRadius: theme.radius[24],
  },
  pressed: { opacity: 0.8 },
  disabled: { opacity: 0.4 },
});
