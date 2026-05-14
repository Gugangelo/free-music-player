import { Ionicons } from "@expo/vector-icons";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { Tabs } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { MiniPlayer } from "@/components/MiniPlayer";
import { COLORS } from "@/constants/Colors";
import { usePlayerStore } from "@/store/PlayerStore";

// ─────────────────────────────────────────────
// Configuração das abas
// ─────────────────────────────────────────────

type TabName = "index" | "library" | "search" | "liked" | "profile";

const TAB_CONFIG: Record<
  TabName,
  { label: string; icon: string; iconActive: string }
> = {
  index: { label: "Início", icon: "home-outline", iconActive: "home" },
  library: {
    label: "Biblioteca",
    icon: "musical-notes-outline",
    iconActive: "musical-notes",
  },
  search: { label: "Buscar", icon: "search-outline", iconActive: "search" },
  liked: { label: "Curtidas", icon: "heart-outline", iconActive: "heart" },
  profile: { label: "Perfil", icon: "person-outline", iconActive: "person" },
};

// ─────────────────────────────────────────────
// Tab bar customizada
// ─────────────────────────────────────────────

/**
 * CustomTabBar — renderiza o MiniPlayer acima das abas de navegação.
 *
 * @remarks
 * Recebe `BottomTabBarProps` do `@react-navigation/bottom-tabs` v7,
 * que é a versão que acompanha `expo-router ~6.0.23`.
 * A prop `descriptors` foi substituída por acesso direto às `options`
 * via `props.state.routes` + `props.descriptors`.
 */
function CustomTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const currentTrack = usePlayerStore((s) => s.currentTrack);

  return (
    <View>
      {/* MiniPlayer aparece acima das tabs quando há música tocando */}
      {currentTrack && <MiniPlayer />}

      <View
        style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, 8) }]}
      >
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const config = TAB_CONFIG[route.name as TabName];

          if (!config) return null;

          return (
            <TouchableOpacity
              key={route.key}
              style={styles.tabItem}
              onPress={() => navigation.navigate(route.name)}
              accessibilityRole="button"
              accessibilityLabel={config.label}
              accessibilityState={{ selected: isFocused }}
            >
              <Ionicons
                name={(isFocused ? config.iconActive : config.icon) as any}
                size={24}
                color={isFocused ? COLORS.accent : COLORS.textMuted}
              />
              <Text
                style={[
                  styles.tabLabel,
                  { color: isFocused ? COLORS.textPrimary : COLORS.textMuted },
                ]}
              >
                {config.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────
// Layout raiz das tabs
// ─────────────────────────────────────────────

/**
 * TabLayout — layout raiz do grupo de abas do app.
 *
 * @remarks
 * - Usa `expo-router ~6.0.23` com file-based routing.
 * - `tabBar` customizado injeta o MiniPlayer acima da barra de navegação
 *   em todas as telas, sem duplicação de renderização.
 * - `headerShown: false` em todas as telas — cada tela gerencia seu próprio header.
 */
export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <CustomTabBar {...props} />}
    >
      <Tabs.Screen name="index" options={{ title: "Início" }} />
      <Tabs.Screen name="library" options={{ title: "Biblioteca" }} />
      <Tabs.Screen name="search" options={{ title: "Buscar" }} />
      <Tabs.Screen name="liked" options={{ title: "Curtidas" }} />
      <Tabs.Screen name="profile" options={{ title: "Perfil" }} />
    </Tabs>
  );
}

// ─────────────────────────────────────────────
// Estilos
// ─────────────────────────────────────────────

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: COLORS.tabBar,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
    flexDirection: "row",
    paddingTop: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: "500",
  },
});
