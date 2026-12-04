import * as Clipboard from "expo-clipboard";
import * as Linking from "expo-linking";
import { Platform, Share } from "react-native";

export async function invite(code: string): Promise<"copied" | "shared"> {
  const normalizedCode = code.trim().toUpperCase();
  const url = Linking.createURL(`/join/${normalizedCode}`);

  if (Platform.OS === "web") {
    await Clipboard.setStringAsync(url);
    return "copied";
  }

  await Share.share({
    message: `Rejoins ma playlist : ${url} (code ${normalizedCode})`,
  });
  return "shared";
}
