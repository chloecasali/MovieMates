import { router, Stack } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Screen } from "@/components/ui/screen";
import { ScreenHeader } from "@/components/ui/screen-header";
import { TextField } from "@/components/ui/text-field";
import { theme } from "@/theme";

export default function JoinPlaylistScreen() {
  const [code, setCode] = useState("");

  const openInvite = () => {
    const normalizedCode = code.trim().toUpperCase();
    if (!normalizedCode) return;
    router.push({ pathname: "/join/[code]", params: { code: normalizedCode } });
  };

  return (
    <Screen maxContentWidth={560} avoidKeyboard>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="light" />
      <ScreenHeader title="Rejoindre une playlist" />
      <View style={styles.content}>
        <AppText style={styles.description}>
          Saisissez le code d’invitation reçu pour retrouver la playlist.
        </AppText>
        <TextField
          label="Code d’invitation"
          value={code}
          onChangeText={setCode}
          placeholder="Ex. A7K2MP"
          autoCapitalize="characters"
          autoCorrect={false}
          returnKeyType="go"
          onSubmitEditing={openInvite}
          maxLength={6}
        />
        <Button
          label="Rejoindre"
          onPress={openInvite}
          disabled={!code.trim()}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, justifyContent: "center", gap: theme.spacing[20] },
  description: {
    color: theme.colors.muted,
    fontSize: theme.typography.size[16],
    lineHeight: theme.typography.size[22],
  },
});
