import { KeyboardAvoidingView, Platform, StyleSheet, View } from "react-native";
import type { ViewProps } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { theme } from "@/theme";

type ScreenProps = ViewProps & {
  children: React.ReactNode;
  maxContentWidth?: number;
  avoidKeyboard?: boolean;
};

export function Screen({
  children,
  style,
  maxContentWidth,
  avoidKeyboard = false,
  ...props
}: ScreenProps) {
  const content = (
    <View
      {...props}
      style={[
        styles.content,
        maxContentWidth ? styles.constrainedContent : undefined,
        maxContentWidth ? { maxWidth: maxContentWidth } : undefined,
        style,
      ]}
    >
      {children}
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      {avoidKeyboard ? (
        <KeyboardAvoidingView
          behavior={Platform.select({ ios: "padding", android: "height" })}
          style={styles.keyboardAvoiding}
        >
          {content}
        </KeyboardAvoidingView>
      ) : (
        content
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: theme.colors.background },
  content: {
    flex: 1,
    paddingHorizontal: theme.spacing.screen,
    backgroundColor: theme.colors.background,
  },
  constrainedContent: { width: "100%", alignSelf: "center" },
  keyboardAvoiding: { flex: 1 },
});
