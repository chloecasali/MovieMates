import { useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";

import { theme } from "@/theme";

type PosterProps = {
  // l'id choisit la couleur de secours, le titre s'écrit dessus
  id: string;
  title: string;
  uri?: string;
  width?: number;
};

// même film → même couleur d'affiche de secours, à chaque rendu
export function posterColor(id: string): string {
  const palette = theme.colors.posters;
  let sum = 0;
  for (const char of id) sum += char.charCodeAt(0);
  return palette[sum % palette.length];
}

// Vue pure : l'affiche du film, ou un fond coloré avec le titre
// si l'adresse manque ou si l'image ne se charge pas
export function Poster({ id, title, uri, width = 120 }: PosterProps) {
  // état d'affichage seulement : l'image n'a pas pu être chargée
  const [failedUri, setFailedUri] = useState<string>();
  const imageFailed = uri !== undefined && failedUri === uri;
  const size = { width, aspectRatio: 2 / 3 };

  if (uri && !imageFailed) {
    return (
      <Image
        source={{ uri }}
        onError={() => setFailedUri(uri)}
        resizeMode="cover"
        style={[styles.poster, size]}
        accessibilityRole="image"
        accessibilityLabel={`Affiche de ${title}`}
      />
    );
  }

  // le texte suit la taille de l'affiche : 9 pour la vignette de 80 du catalogue
  const fontSize = Math.max(9, Math.round(width / 9));

  return (
    <View
      style={[
        styles.poster,
        styles.fallback,
        size,
        { backgroundColor: posterColor(id) },
      ]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Affiche de ${title}`}
    >
      <Text
        style={[styles.label, { fontSize, lineHeight: fontSize }]}
        numberOfLines={3}
      >
        {title.toUpperCase()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  poster: { borderRadius: theme.radius[8], overflow: "hidden" },
  fallback: {
    justifyContent: "flex-end",
    alignItems: "flex-start",
    padding: theme.spacing[6],
  },
  label: {
    color: theme.colors.onPrimary,
    opacity: 0.88,
    fontWeight: theme.typography.weight.bold,
  },
});
