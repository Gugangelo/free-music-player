import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback } from "react";
import {
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { COLORS } from "@/constants/Colors";
import { AudioService } from "@/services/AudioService";
import { MediaScanner } from "@/services/MediaScanner";
import { useLibraryStore } from "@/store/LibraryStore";
import { usePlayerStore } from "@/store/PlayerStore";
import { Track } from "@/types";

// ─────────────────────────────────────────────
// Subcomponentes locais (pequenos o suficiente
// para ficarem neste arquivo)
// ─────────────────────────────────────────────

/**
 * Chip de filtro horizontal (Para você / Faixas / Playlists / Pastas).
 */
const FilterTab = ({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) => (
  <Pressable
    onPress={onPress}
    style={[styles.filterTab, active && styles.filterTabActive]}
    accessibilityRole="tab"
    accessibilityState={{ selected: active }}
  >
    <Text style={[styles.filterTabText, active && styles.filterTabTextActive]}>
      {label}
    </Text>
  </Pressable>
);

/**
 * Botão de ação rápida (Aleatório, Reproduzir, Escanear, Feedback).
 */
const QuickButton = ({
  icon,
  label,
  onPress,
}: {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
}) => (
  <TouchableOpacity
    style={styles.quickBtn}
    onPress={onPress}
    activeOpacity={0.7}
  >
    {icon}
    <Text style={styles.quickBtnText}>{label}</Text>
  </TouchableOpacity>
);

/**
 * Card de faixa em formato quadrado (usado em "Última adição" e "Em destaque").
 */
const TrackCard = ({
  track,
  onPress,
}: {
  track: Track;
  onPress: () => void;
}) => (
  <TouchableOpacity
    style={styles.trackCard}
    onPress={onPress}
    activeOpacity={0.8}
  >
    <View style={styles.trackThumb}>
      {track.artwork ? (
        <Image
          source={{ uri: track.artwork }}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.trackThumbFallback]}>
          <Ionicons name="musical-note" size={28} color={COLORS.textMuted} />
        </View>
      )}
      {/* Botão play sobre a capa */}
      <View style={styles.playOverlay}>
        <Ionicons name="play" size={14} color="#fff" />
      </View>
    </View>
    <Text style={styles.trackTitle} numberOfLines={1}>
      {track.title}
    </Text>
    <Text style={styles.trackArtist} numberOfLines={1}>
      {track.artist}
    </Text>
  </TouchableOpacity>
);

// ─────────────────────────────────────────────
// Tela principal
// ─────────────────────────────────────────────

/** Filtros disponíveis na HomeScreen. */
const FILTERS = ["Para você", "Faixas", "Playlists", "Pastas"] as const;
type Filter = (typeof FILTERS)[number];

/**
 * HomeScreen — tela inicial do app.
 *
 * @remarks
 * Exibe:
 * - Header com logo e ícones de ação
 * - Chips de filtro (Para você / Faixas / Playlists / Pastas)
 * - Banner de widgets
 * - Botões rápidos (Aleatório, Reproduzir, Escanear, Feedback)
 * - Seção "Última adição" (scroll horizontal)
 * - Seção "Em destaque" (scroll horizontal)
 *
 * O MiniPlayer e a BottomTabBar são injetados pelo layout pai `(tabs)/_layout.tsx`.
 */
export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const [activeFilter, setActiveFilter] = React.useState<Filter>("Para você");

  const recentlyAdded = useLibraryStore((s) => s.recentlyAdded);
  const tracks = useLibraryStore((s) => s.tracks);
  const isScanning = useLibraryStore((s) => s.isScanning);
  const setQueue = usePlayerStore((s) => s.setQueue);

  /** Toca uma faixa específica, montando a fila completa a partir da lista de origem. */
  const handlePlayTrack = useCallback(
    async (track: Track, list: Track[]) => {
      const index = list.findIndex((t) => t.id === track.id);
      setQueue(list, index);
      await AudioService.playFromQueue(list, index);
      router.push("/player");
    },
    [setQueue],
  );

  /** Reproduz toda a biblioteca em ordem. */
  const handlePlayAll = useCallback(async () => {
    if (!tracks.length) return;
    setQueue(tracks, 0);
    await AudioService.playFromQueue(tracks, 0);
    router.push("/player");
  }, [tracks, setQueue]);

  /** Reproduz toda a biblioteca em ordem aleatória. */
  const handleShuffle = useCallback(async () => {
    if (!tracks.length) return;
    const shuffled = [...tracks].sort(() => Math.random() - 0.5);
    setQueue(shuffled, 0);
    await AudioService.playFromQueue(shuffled, 0);
    router.push("/player");
  }, [tracks, setQueue]);

  /** Inicia o scan de músicas locais via MediaScanner (roda em background). */
  const handleScan = useCallback(() => {
    MediaScanner.scan();
  }, []);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* ── Header ── */}
      <View style={styles.header}>
        {/* Logo — nome será definido posteriormente */}
        <Text style={styles.logo}>
          <Text style={styles.logoAccent}>APP</Text>MUSIC
        </Text>
        <View style={styles.headerIcons}>
          <Ionicons name="diamond" size={20} color="#E8C44A" />
          <Ionicons
            name="search-outline"
            size={20}
            color={COLORS.textSecondary}
          />
          <Ionicons
            name="play-circle-outline"
            size={20}
            color={COLORS.textSecondary}
          />
          <Ionicons
            name="settings-outline"
            size={20}
            color={COLORS.textSecondary}
          />
        </View>
      </View>

      {/* ── Filtros ── */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
        style={styles.filterScroll}
      >
        {FILTERS.map((f) => (
          <FilterTab
            key={f}
            label={f}
            active={activeFilter === f}
            onPress={() => setActiveFilter(f)}
          />
        ))}
      </ScrollView>

      {/* ── Conteúdo rolável ── */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Banner de widgets */}
        <TouchableOpacity style={styles.widgetBanner} activeOpacity={0.8}>
          <View style={styles.widgetBannerLeft}>
            <Ionicons name="grid-outline" size={18} color={COLORS.accent} />
            <Text style={styles.widgetBannerText}>
              Adicione widgets à sua tela inicial
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={COLORS.accent} />
        </TouchableOpacity>

        {/* Botões rápidos 2x2 */}
        <View style={styles.quickGrid}>
          <QuickButton
            icon={
              <MaterialCommunityIcons
                name="shuffle"
                size={20}
                color={COLORS.accent}
              />
            }
            label="Aleatório"
            onPress={handleShuffle}
          />
          <QuickButton
            icon={
              <Ionicons
                name="play-circle-outline"
                size={20}
                color={COLORS.accent}
              />
            }
            label="Reproduzir"
            onPress={handlePlayAll}
          />
          <QuickButton
            icon={
              <MaterialCommunityIcons
                name="radar"
                size={20}
                color={COLORS.accent}
              />
            }
            label={isScanning ? "Escaneando…" : "Escanear Música"}
            onPress={handleScan}
          />
          <QuickButton
            icon={
              <Ionicons
                name="chatbubble-outline"
                size={20}
                color={COLORS.accent}
              />
            }
            label="Feedback"
            onPress={() => {
              /* TODO: abrir modal de feedback */
            }}
          />
        </View>

        {/* ── Seção: Última adição ── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Última adição</Text>
          <TouchableOpacity
            style={styles.sectionAction}
            onPress={() => router.push("/library")}
          >
            <Ionicons
              name="chevron-forward"
              size={16}
              color={COLORS.textMuted}
            />
          </TouchableOpacity>
        </View>

        <FlatList
          data={recentlyAdded}
          keyExtractor={(item) => item.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.trackListContent}
          ItemSeparatorComponent={() => <View style={{ width: 10 }} />}
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              Nenhuma música encontrada. Toque em `&quot;`Escanear Música`&quot;` para buscar faixas no seu dispositivo.
            </Text>
          }
          renderItem={({ item }) => (
            <TrackCard
              track={item}
              onPress={() => handlePlayTrack(item, recentlyAdded)}
            />
          )}
          scrollEnabled={false} // controlado pelo ScrollView pai
        />

        {/* ── Seção: Em destaque ── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Em destaque</Text>
          <TouchableOpacity
            style={styles.sectionAction}
            onPress={handleShuffle}
          >
            <MaterialCommunityIcons
              name="shuffle"
              size={14}
              color={COLORS.accent}
            />
            <Text style={styles.sectionActionText}>Aleatório</Text>
          </TouchableOpacity>
        </View>

        <FlatList
          data={tracks.slice(0, 10)}
          keyExtractor={(item) => item.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.trackListContent}
          ItemSeparatorComponent={() => <View style={{ width: 10 }} />}
          ListEmptyComponent={
            <Text style={styles.emptyText}>Biblioteca vazia.</Text>
          }
          renderItem={({ item }) => (
            <TrackCard
              track={item}
              onPress={() => handlePlayTrack(item, tracks)}
            />
          )}
          scrollEnabled={false}
        />
      </ScrollView>
    </View>
  );
}

// ─────────────────────────────────────────────
// Estilos
// ─────────────────────────────────────────────
const TRACK_CARD_SIZE = 100;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  logo: {
    fontSize: 20,
    fontWeight: "700",
    color: "#fff",
    letterSpacing: -0.5,
  },
  logoAccent: {
    color: COLORS.accent,
  },
  headerIcons: {
    flexDirection: "row",
    gap: 14,
    alignItems: "center",
  },

  // Filtros
  filterScroll: {
    flexGrow: 0,
  },
  filterRow: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 8,
    flexDirection: "row",
  },
  filterTab: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: "transparent",
  },
  filterTabActive: {
    backgroundColor: "#fff",
  },
  filterTabText: {
    fontSize: 13,
    fontWeight: "500",
    color: COLORS.textMuted,
  },
  filterTabTextActive: {
    color: "#111",
  },

  // Scroll principal
  scrollContent: {
    paddingBottom: 16,
  },

  // Banner
  widgetBanner: {
    marginHorizontal: 16,
    marginBottom: 14,
    backgroundColor: COLORS.accentSubtle,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  widgetBannerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  widgetBannerText: {
    color: COLORS.accent,
    fontSize: 13,
  },

  // Botões rápidos
  quickGrid: {
    marginHorizontal: 16,
    marginBottom: 20,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  quickBtn: {
    width: "48%",
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  quickBtnText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "500",
  },

  // Seções
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  sectionTitle: {
    flex: 1,
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  sectionAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sectionActionText: {
    color: COLORS.accent,
    fontSize: 12,
  },

  // Track cards
  trackListContent: {
    paddingHorizontal: 16,
    paddingBottom: 18,
  },
  trackCard: {
    width: TRACK_CARD_SIZE,
  },
  trackThumb: {
    width: TRACK_CARD_SIZE,
    height: TRACK_CARD_SIZE,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceElevated,
    overflow: "hidden",
    marginBottom: 6,
  },
  trackThumbFallback: {
    alignItems: "center",
    justifyContent: "center",
  },
  playOverlay: {
    position: "absolute",
    bottom: 6,
    right: 6,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
  },
  trackTitle: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "500",
  },
  trackArtist: {
    color: COLORS.textMuted,
    fontSize: 10,
    marginTop: 2,
  },

  // Empty state
  emptyText: {
    color: COLORS.textMuted,
    fontSize: 13,
    paddingVertical: 20,
  },
});
