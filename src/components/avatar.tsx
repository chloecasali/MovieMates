import { StyleSheet, Text, View } from "react-native";

import { theme } from "@/theme";

type AvatarProps = {
  name: string;
  size?: number;
};

// "Kerim Kasikci" → "KK", "chloé" → "C" : les deux premiers mots au plus
function initials(name: string): string {
  const letters = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
  return letters || "?";
}

// même nom → même couleur de pastille, à chaque rendu
function avatarColor(name: string): string {
  const palette = theme.colors.avatars;
  let sum = 0;
  for (const char of name) sum += char.charCodeAt(0);
  return palette[sum % palette.length];
}

// Vue pure : pastille ronde avec les initiales, pour les membres d'une playlist
export function Avatar({ name, size = 32 }: AvatarProps) {
  return (
    <View
      accessibilityLabel={name}
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: avatarColor(name),
        },
      ]}
    >
      <Text style={[styles.initials, { fontSize: Math.round(size * 0.4) }]}>
        {initials(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: "center", justifyContent: "center" },
  // texte sombre : les couleurs des pastilles sont claires
  initials: {
    color: theme.colors.background,
    fontWeight: theme.typography.weight.bold,
  },
});
