import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  useColorScheme,
  Platform,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { Colors } from "@/constants/colors";
import { VenueCard } from "@/components/ui/VenueCard";
import { GameCard } from "@/components/ui/GameCard";
import { buildApiUrl } from "@/hooks/useApi";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";

const logo = require("../../assets/images/logo.png");

function SportCircle({ sport, label, isActive, onPress }: { sport: string; label: string; isActive: boolean; onPress: () => void }) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;

  const iconMap: Record<string, string> = {
    FOOTBALL_5X5: "soccer",
    FOOTBALL_7X7: "soccer",
    TENNIS: "tennis",
    PADEL: "tennis-ball",
    BASKETBALL: "basketball",
  };

  return (
    <TouchableOpacity style={styles.sportCircleWrap} onPress={onPress} activeOpacity={0.8}>
      <View style={[
        styles.sportCircle,
        { backgroundColor: isActive ? Colors.primary : theme.card, borderColor: isActive ? Colors.primary : theme.border },
      ]}>
        <MaterialCommunityIcons
          name={iconMap[sport] as any}
          size={26}
          color={isActive ? "#fff" : Colors.primary}
        />
      </View>
      <Text style={[styles.sportCircleLabel, { color: isActive ? Colors.primary : theme.textSecondary }]} numberOfLines={1}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

export default function HomeScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const { isAuthenticated, user } = useAuth();
  const { t } = useLanguage();
  const [refreshing, setRefreshing] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const SPORTS = [
    { key: "FOOTBALL_5X5", label: "5x5", mcIcon: "soccer" },
    { key: "FOOTBALL_7X7", label: "7x7", mcIcon: "soccer" },
    { key: "TENNIS", label: t("sport_short_TENNIS"), mcIcon: "tennis" },
    { key: "PADEL", label: "Padel", mcIcon: "tennis-ball" },
    { key: "BASKETBALL", label: t("sport_short_BASKETBALL"), mcIcon: "basketball" },
  ];

  const { data: featured, isLoading: featuredLoading, refetch: refetchFeatured } = useQuery({
    queryKey: ["featured-venues"],
    queryFn: async () => {
      const res = await fetch(buildApiUrl("/venues/featured"));
      return res.json();
    },
  });

  const { data: openGames, refetch: refetchGames } = useQuery({
    queryKey: ["open-games-home"],
    queryFn: async () => {
      const res = await fetch(buildApiUrl("/games?limit=4"));
      return res.json();
    },
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refetchFeatured(), refetchGames()]);
    setRefreshing(false);
  };

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return t("home_greeting_morning");
    return t("home_greeting_evening");
  };

  const games = openGames?.games || openGames || [];

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Hero Header */}
      <View style={[styles.hero, { paddingTop: topPad + 16 }]}>
        <View style={styles.heroTop}>
          <View style={styles.heroLeft}>
            {isAuthenticated ? (
              <>
                <Text style={styles.greeting}>{greeting()}</Text>
                <Text style={styles.heroTitle}>{user?.firstName} 👋</Text>
              </>
            ) : (
              <Image source={logo} style={styles.logoImage} resizeMode="contain" tintColor="#fff" />
            )}
            <Text style={styles.heroSub}>{t("home_hero")}</Text>
          </View>
          <TouchableOpacity
            style={styles.avatarBtn}
            onPress={() => router.push("/(tabs)/profile" as any)}
          >
            {isAuthenticated ? (
              <View style={[styles.avatar, { backgroundColor: Colors.accent }]}>
                <Text style={styles.avatarText}>{user?.firstName?.[0] || "U"}</Text>
              </View>
            ) : (
              <View style={[styles.avatar, { backgroundColor: "rgba(255,255,255,0.2)" }]}>
                <Feather name="user" size={22} color="#fff" />
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <TouchableOpacity
          style={styles.searchBar}
          onPress={() => router.push("/(tabs)/search" as any)}
        >
          <Feather name="search" size={18} color={Colors.primary} />
          <Text style={styles.searchPlaceholder}>{t("home_search_placeholder")}</Text>
          <View style={styles.filterIconWrap}>
            <Feather name="sliders" size={15} color={Colors.primary} />
          </View>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="automatic"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} colors={[Colors.accent]} />
        }
        style={{ flex: 1 }}
      >
        {/* Sport Circles */}
        <View style={[styles.section, { paddingBottom: 0 }]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sportCirclesRow}>
            <TouchableOpacity style={styles.sportCircleWrap} onPress={() => router.push("/(tabs)/search" as any)} activeOpacity={0.8}>
              <View style={[styles.sportCircle, { backgroundColor: Colors.primary, borderColor: Colors.primary }]}>
                <MaterialCommunityIcons name="dots-horizontal" size={26} color="#fff" />
              </View>
              <Text style={[styles.sportCircleLabel, { color: Colors.primary }]}>{t("common_all")}</Text>
            </TouchableOpacity>
            {SPORTS.map((s) => (
              <SportCircle
                key={s.key}
                sport={s.key}
                label={s.label}
                isActive={false}
                onPress={() => router.push({ pathname: "/(tabs)/search", params: { sport: s.key } } as any)}
              />
            ))}
          </ScrollView>
        </View>

        {/* Featured Venues */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>{t("home_featured")}</Text>
            <TouchableOpacity onPress={() => router.push("/(tabs)/search" as any)}>
              <Text style={[styles.seeAll, { color: Colors.primary }]}>{t("common_all")} →</Text>
            </TouchableOpacity>
          </View>

          {featuredLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator color={Colors.primary} />
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}
            >
              {(featured || []).map((venue: any) => (
                <VenueCard key={venue.id} venue={venue} compact />
              ))}
              {(!featured || featured.length === 0) && (
                <View style={styles.emptyState}>
                  <Ionicons name="football-outline" size={48} color={theme.textMuted} />
                  <Text style={[styles.emptyText, { color: theme.textMuted }]}>{t("home_loading")}</Text>
                </View>
              )}
            </ScrollView>
          )}
        </View>

        {/* Open Games Section */}
        {games.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>{t("home_open_games")}</Text>
              <TouchableOpacity onPress={() => router.push("/(tabs)/games" as any)}>
                <Text style={[styles.seeAll, { color: Colors.primary }]}>{t("common_all")} →</Text>
              </TouchableOpacity>
            </View>
            {games.slice(0, 3).map((game: any) => (
              <GameCard key={game.id} game={game} />
            ))}
          </View>
        )}

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>{t("home_quick_actions")}</Text>
          <View style={styles.quickActions}>
            <TouchableOpacity
              style={[styles.quickAction, { backgroundColor: Colors.primary }]}
              onPress={() => router.push("/(tabs)/games" as any)}
            >
              <View style={styles.quickActionIcon}>
                <Ionicons name="football" size={26} color={Colors.primary} />
              </View>
              <Text style={styles.quickActionTitle}>Open Games</Text>
              <Text style={styles.quickActionSub}>{t("home_find_company")}</Text>
              <Feather name="arrow-right" size={14} color="rgba(255,255,255,0.6)" style={{ marginTop: 4 }} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.quickAction, { backgroundColor: Colors.accent }]}
              onPress={() => router.push("/(tabs)/bookings" as any)}
            >
              <View style={[styles.quickActionIcon, { backgroundColor: Colors.primary + "30" }]}>
                <Feather name="calendar" size={26} color="#fff" />
              </View>
              <Text style={[styles.quickActionTitle]}>{t("nav_bookings")}</Text>
              <Text style={[styles.quickActionSub, { color: "rgba(255,255,255,0.85)" }]}>{t("home_your_matches")}</Text>
              <Feather name="arrow-right" size={14} color="rgba(255,255,255,0.6)" style={{ marginTop: 4 }} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Join Promo Banner */}
        {!isAuthenticated && (
          <View style={[styles.section, { marginBottom: 0 }]}>
            <TouchableOpacity
              style={[styles.promoBanner, { backgroundColor: Colors.primary }]}
              onPress={() => router.push("/(auth)/register" as any)}
            >
              <Image source={logo} style={styles.promoLogo} resizeMode="contain" tintColor="#fff" />
              <View style={styles.promoContent}>
                <Text style={styles.promoTitle}>{t("home_join_free")}</Text>
                <Text style={styles.promoText}>{t("home_join_body")}</Text>
                <View style={styles.promoCta}>
                  <Text style={styles.promoCtaText}>{t("home_register_now")}</Text>
                  <Feather name="arrow-right" size={14} color={Colors.accent} />
                </View>
              </View>
            </TouchableOpacity>
          </View>
        )}

        <View style={{ height: 110 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  hero: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 14,
  },
  heroTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  heroLeft: { gap: 3, flex: 1 },
  logoImage: { width: 180, height: 50, marginBottom: 2 },
  greeting: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 14,
    fontFamily: "Nunito_400Regular",
  },
  heroTitle: {
    color: "#fff",
    fontSize: 26,
    fontFamily: "Nunito_800ExtraBold",
    marginTop: 2,
  },
  heroSub: {
    color: Colors.accent,
    fontSize: 12,
    fontFamily: "Nunito_600SemiBold",
    marginTop: 2,
  },
  avatarBtn: {},
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: "#fff",
    fontSize: 18,
    fontFamily: "Nunito_800ExtraBold",
  },
  searchBar: {
    backgroundColor: "#fff",
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  searchPlaceholder: {
    flex: 1,
    color: "#9CA3AF",
    fontSize: 14,
    fontFamily: "Nunito_400Regular",
  },
  filterIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: Colors.primary + "15",
    alignItems: "center",
    justifyContent: "center",
  },
  section: {
    paddingHorizontal: 20,
    marginTop: 22,
    gap: 12,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: "Nunito_800ExtraBold",
  },
  seeAll: {
    fontSize: 13,
    fontFamily: "Nunito_700Bold",
  },
  sportCirclesRow: {
    gap: 14,
    paddingRight: 20,
  },
  sportCircleWrap: {
    alignItems: "center",
    gap: 6,
    width: 64,
  },
  sportCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
  },
  sportCircleLabel: {
    fontSize: 11,
    fontFamily: "Nunito_600SemiBold",
    textAlign: "center",
  },
  horizontalList: {
    gap: 12,
    paddingRight: 20,
  },
  loadingContainer: {
    height: 200,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyState: {
    width: 200,
    height: 180,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Nunito_400Regular",
  },
  quickActions: {
    flexDirection: "row",
    gap: 12,
  },
  quickAction: {
    flex: 1,
    borderRadius: 18,
    padding: 16,
    gap: 5,
  },
  quickActionIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  quickActionTitle: {
    color: "#fff",
    fontSize: 15,
    fontFamily: "Nunito_800ExtraBold",
  },
  quickActionSub: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 12,
    fontFamily: "Nunito_400Regular",
  },
  promoBanner: {
    borderRadius: 18,
    overflow: "hidden",
    padding: 20,
    gap: 12,
  },
  promoLogo: {
    width: 120,
    height: 34,
    tintColor: "#fff",
  },
  promoContent: { gap: 6 },
  promoTitle: {
    color: "#fff",
    fontSize: 20,
    fontFamily: "Nunito_800ExtraBold",
  },
  promoText: {
    color: "rgba(255,255,255,0.82)",
    fontSize: 13,
    fontFamily: "Nunito_400Regular",
    lineHeight: 20,
  },
  promoCta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
  },
  promoCtaText: {
    color: Colors.accent,
    fontSize: 13,
    fontFamily: "Nunito_700Bold",
  },
});
