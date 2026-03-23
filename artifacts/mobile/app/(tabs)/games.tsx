import React, { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  useColorScheme, Platform, ActivityIndicator, FlatList,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { Colors } from "@/constants/colors";
import { GameCard } from "@/components/ui/GameCard";
import { buildApiUrl } from "@/hooks/useApi";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";

export default function GamesScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const { isAuthenticated } = useAuth();
  const { t } = useLanguage();
  const [selectedSport, setSelectedSport] = useState("");

  const SPORTS = [
    { key: "", label: t("common_all") },
    { key: "FOOTBALL_5X5", label: "5x5" },
    { key: "FOOTBALL_7X7", label: "7x7" },
    { key: "TENNIS", label: t("sport_short_TENNIS") },
    { key: "PADEL", label: "Padel" },
    { key: "BASKETBALL", label: t("sport_short_BASKETBALL") },
  ];

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["open-games", selectedSport],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedSport) params.set("sport", selectedSport);
      const res = await fetch(buildApiUrl(`/games?${params}`));
      return res.json();
    },
  });

  const games = data?.games || [];

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, backgroundColor: theme.backgroundSecondary }]}>
        <View style={styles.headerTop}>
          <View>
            <Text style={[styles.title, { color: theme.text }]}>{t("games_title")}</Text>
            <Text style={[styles.subtitle, { color: theme.textMuted }]}>{t("games_subtitle")}</Text>
          </View>
          {isAuthenticated && (
            <TouchableOpacity
              style={[styles.createBtn, { backgroundColor: Colors.primary }]}
              onPress={() => router.push("/game/create" as any)}
            >
              <Feather name="plus" size={20} color="#fff" />
            </TouchableOpacity>
          )}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {SPORTS.map((s) => (
            <TouchableOpacity
              key={s.key}
              style={[
                styles.filterPill,
                selectedSport === s.key && { backgroundColor: Colors.primary, borderColor: Colors.primary },
                { borderColor: theme.border },
              ]}
              onPress={() => setSelectedSport(s.key)}
            >
              <Text style={[
                styles.filterText,
                { color: selectedSport === s.key ? "#fff" : theme.textSecondary },
              ]}>
                {s.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {isLoading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={Colors.primary} size="large" />
        </View>
      ) : games.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="football-outline" size={60} color={theme.textMuted} />
          <Text style={[styles.emptyTitle, { color: theme.text }]}>{t("games_empty_title")}</Text>
          <Text style={[styles.emptyText, { color: theme.textMuted }]}>
            {t("games_empty_body")}
          </Text>
          {isAuthenticated && (
            <TouchableOpacity
              style={[styles.createFullBtn, { backgroundColor: Colors.primary }]}
              onPress={() => router.push("/game/create" as any)}
            >
              <Feather name="plus" size={16} color="#fff" />
              <Text style={styles.createBtnText}>{t("games_new")}</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <FlatList
          data={games}
          keyExtractor={(item: any) => item.id.toString()}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          onRefresh={refetch}
          refreshing={false}
          renderItem={({ item }) => <GameCard game={item} />}
          ListFooterComponent={<View style={{ height: 100 }} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    gap: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: {
    fontSize: 28,
    fontFamily: "Nunito_800ExtraBold",
  },
  subtitle: {
    fontSize: 13,
    fontFamily: "Nunito_400Regular",
    marginTop: 2,
  },
  createBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: 8,
  },
  filterText: {
    fontSize: 13,
    fontFamily: "Nunito_600SemiBold",
  },
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: "Nunito_700Bold",
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Nunito_400Regular",
    textAlign: "center",
  },
  createFullBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 8,
  },
  createBtnText: {
    color: "#fff",
    fontSize: 14,
    fontFamily: "Nunito_700Bold",
  },
  list: {
    padding: 20,
    paddingBottom: 20,
  },
});
