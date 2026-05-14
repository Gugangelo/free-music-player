import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback } from "react";
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { COLORS } from "@/constants/Colors";
import { AudioService } from "@/services/AudioService";
import { usePlayerStore } from "@/store/PlayerStore";

/**
 * MiniPlayer — barra compacta de reprodução exibida acima da bottom tab bar.
 *
 * @remarks
 * - Renderizado pelo `(tabs)/_layout.tsx` somente quando há uma faixa ativa.
 * - Ao tocar na área principal, navega para a tela do player completo.
 * - Expõe botões de play/pause e skip-next sem abrir o player.
 * - Usa `usePlayerStore` para ler estado e `AudioService` para ações de áudio.
 *
 * @example
 * ```tsx
 * // Em _layout.tsx:
 * {currentTrack && <MiniPlayer />}
 * ```
 */
export function MiniPlayer() {
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const playerState = usePlayerStore((s) => s.playerState);
  const skipToNext = usePlayerStore((s) => s.skipToNext);

  const isPlaying = playerState === "playing";

  const handlePlayPause = useCallback(async () => {
    if (isPlaying) {
      await AudioService.pause();
    } else {
      await AudioService.resume();
    }
  }, [isPlaying]);

  const handleSkipNext = useCallback(async () => {
    skipToNext();
    await AudioService.skipToNext();
  }, [skipToNext]);

  if (!currentTrack) return null;

  return (
    <Pressable
      style={styles.container}
      onPress={() => router.push("/player")}
      accessibilityRole="button"
      accessibilityLabel={`Tocando: ${currentTrack.title} de ${currentTrack.artist}. Toque para abrir o player.`}
    >
      {/* Capa do álbum */}
      <View style={styles.thumb}>
        {currentTrack.artwork ? (
          <Image
            source={{ uri: currentTrack.artwork }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
          />
        ) : (
          <Ionicons name="musical-note" size={20} color={COLORS.textMuted} />
        )}
      </View>

      {/* Informações da faixa */}
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>
          {currentTrack.title}
        </Text>
        <Text style={styles.artist} numberOfLines={1}>
          {currentTrack.artist}
        </Text>
      </View>

      {/* Controles */}
      <View style={styles.controls}>
        <TouchableOpacity
          onPress={handlePlayPause}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 6 }}
          accessibilityLabel={isPlaying ? "Pausar" : "Reproduzir"}
          accessibilityRole="button"
        >
          <Ionicons
            name={isPlaying ? "pause" : "play"}
            size={22}
            color={COLORS.textPrimary}
          />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleSkipNext}
          hitSlop={{ top: 10, bottom: 10, left: 6, right: 10 }}
          accessibilityLabel="Próxima faixa"
          accessibilityRole="button"
        >
          <Ionicons
            name="play-skip-forward"
            size={22}
            color={COLORS.textPrimary}
          />
        </TouchableOpacity>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.miniPlayerBg,
    marginHorizontal: 8,
    marginBottom: 4,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  thumb: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: COLORS.miniPlayerThumb,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  info: {
    flex: 1,
    overflow: "hidden",
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: "500",
  },
  artist: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  controls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
});
