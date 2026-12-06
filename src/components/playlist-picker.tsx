import Ionicons from "@expo/vector-icons/Ionicons";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  View,
} from "react-native";

import { EmptyState } from "@/components/empty-state";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import type { Playlist } from "@/models/playlist";
import { theme } from "@/theme";

type PlaylistPickerProps = {
  // titre du film à ajouter ; null = sélecteur fermé
  filmTitle: string | null;
  playlists: Playlist[];
  containing: Set<string>;
  loading: boolean;
  busyId: string | null;
  error: string | null;
  onToggle: (playlist: Playlist) => void;
  onCreatePlaylist: () => void;
  onClose: () => void;
};

const keyExtractor = (playlist: Playlist) => playlist.id;

// Vue pure : la liste des playlists, cochées si elles contiennent déjà le film.
// Toute la logique vient de l'écran (useFilmPlaylists).
export function PlaylistPicker({
  filmTitle,
  playlists,
  containing,
  loading,
  busyId,
  error,
  onToggle,
  onCreatePlaylist,
  onClose,
}: PlaylistPickerProps) {
  return (
    <Modal
      visible={filmTitle !== null}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop} accessibilityViewIsModal>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fermer le sélecteur de playlist"
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.headerText}>
              <AppText style={styles.title} accessibilityRole="header">
                Ajouter à une playlist
              </AppText>
              <AppText variant="caption" numberOfLines={1}>
                {filmTitle}
              </AppText>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fermer"
              onPress={onClose}
              style={styles.close}
            >
              <Ionicons name="close" size={20} color={theme.colors.text} />
            </Pressable>
          </View>

          {error ? (
            <AppText accessibilityRole="alert" style={styles.error}>
              {error}
            </AppText>
          ) : null}

          {loading ? (
            <ActivityIndicator
              style={styles.loading}
              color={theme.colors.primary}
            />
          ) : (
            <FlatList
              data={playlists}
              keyExtractor={keyExtractor}
              style={styles.list}
              contentContainerStyle={styles.listContent}
              renderItem={({ item }) => {
                const checked = containing.has(item.id);
                const busy = busyId === item.id;
                return (
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityLabel={
                      checked
                        ? `${item.name}, déjà dans cette playlist`
                        : `Ajouter à ${item.name}`
                    }
                    accessibilityState={{ checked, busy }}
                    disabled={busyId !== null}
                    onPress={() => onToggle(item)}
                    style={({ pressed }) => [
                      styles.row,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View style={styles.rowText}>
                      <AppText style={styles.rowName} numberOfLines={1}>
                        {item.name}
                      </AppText>
                      {checked ? (
                        <AppText variant="caption" style={styles.rowStatus}>
                          Déjà dans cette playlist
                        </AppText>
                      ) : null}
                    </View>
                    {busy ? (
                      <ActivityIndicator color={theme.colors.primary} />
                    ) : (
                      <Ionicons
                        name={checked ? "checkmark-circle" : "ellipse-outline"}
                        size={24}
                        color={
                          checked ? theme.colors.success : theme.colors.muted
                        }
                      />
                    )}
                  </Pressable>
                );
              }}
              ListEmptyComponent={
                <EmptyState
                  icon="albums-outline"
                  title="Aucune playlist"
                  message="Créez une playlist pour y ajouter ce film."
                />
              }
            />
          )}

          <Button
            label="Nouvelle playlist"
            variant="secondary"
            onPress={onCreatePlaylist}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: theme.colors.overlay,
  },
  sheet: {
    width: "100%",
    maxWidth: 560,
    maxHeight: "75%",
    alignSelf: "center",
    gap: theme.spacing[14],
    padding: theme.spacing[20],
    paddingBottom: theme.spacing[24],
    borderTopLeftRadius: theme.radius[24],
    borderTopRightRadius: theme.radius[24],
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[12],
  },
  headerText: { flex: 1, minWidth: 0, gap: theme.spacing[2] },
  title: {
    fontSize: theme.typography.size[18],
    fontWeight: theme.typography.weight.bold,
  },
  close: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radius[18],
    backgroundColor: theme.colors.surface,
  },
  error: { color: theme.colors.primary },
  loading: { paddingVertical: theme.spacing[24] },
  list: { flexGrow: 0 },
  listContent: { gap: theme.spacing[8] },
  row: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing[12],
    paddingHorizontal: theme.spacing[14],
    borderRadius: theme.radius[14],
    backgroundColor: theme.colors.surface,
  },
  pressed: { opacity: 0.8 },
  rowText: { flex: 1, minWidth: 0, gap: theme.spacing[2] },
  rowName: { flex: 1, minWidth: 0 },
  rowStatus: { color: theme.colors.textSecondary },
});
