import React, { useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  useColorScheme, Platform, ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { Colors } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { buildApiUrl } from "@/hooks/useApi";

const SPORTS = ["", "FOOTBALL_5X5", "FOOTBALL_7X7", "PADEL", "TENNIS", "BASKETBALL"];

const SPORT_LABELS: Record<string, string> = {
  "": "Όλα",
  FOOTBALL_5X5: "5x5",
  FOOTBALL_7X7: "7x7",
  PADEL: "Padel",
  TENNIS: "Tennis",
  BASKETBALL: "Basket",
};

const TIER_COLORS: Record<string, string> = {
  Bronze: "#92400E",
  Silver: "#6B7280",
  Gold: "#B45309",
  Elite: "#7C3AED",
};

const TIER_EMOJIS: Record<string, string> = {
  Bronze: "🥉",
  Silver: "🥈",
  Gold: "🥇",
  Elite: "💎",
};

function getTier(points: number) {
  if (points >= 1500) return "Elite";
  if (points >= 600) return "Gold";
  if (points >= 200) return "Silver";
  return "Bronze";
}

export default function LeaderboardScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const { t } = useLanguage();
  const { token, user } = useAuth();
  const [selectedSport, setSelectedSport] = useState("");

  const { data: leaderboardData, isLoading } = useQuery({
    queryKey: ["leaderboard", selectedSport],
    queryFn: async () => {
      const params = selectedSport ? `?sport=${selectedSport}` : "";
      const res = await fetch(buildApiUrl(`/leaderboard${params}`), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      return res.json();
    },
    staleTime: 30000,
  });

  const entries: any[] = leaderboardData?.entries || [];

  const getRankStyle = (rank: number) => {
    if (rank === 1) return { bg: "#FFD700" + "30", text: "#B45309" };
    if (rank === 2) return { bg: "#C0C0C0" + "30", text: "#6B7280" };
    if (rank === 3) return { bg: "#CD7F32" + "30", text: "#92400E" };
    return { bg: theme.border, text: theme.textMuted };
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 12, backgroundColor: Colors.primary }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={22} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("leaderboard_title")}</Text>
        <View style={{ width: 36 }} />
      </View>

      {/* Sport filter */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={[styles.filterBar, { backgroundColor: theme.card, borderBottomColor: theme.border }]}
        contentContainerStyle={styles.filterContent}
      >
        {SPORTS.map((sport) => (
          <TouchableOpacity
            key={sport}
            style={[
              styles.filterChip,
              { borderColor: theme.border },
              selectedSport === sport && { backgroundColor: Colors.primary, borderColor: Colors.primary },
            ]}
            onPress={() => setSelectedSport(sport)}
          >
            <Text style={[
              styles.filterLabel,
              { color: selectedSport === sport ? "#fff" : theme.textSecondary },
            ]}>
              {SPORT_LABELS[sport] || sport}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Leaderboard list */}
      {isLoading ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : entries.length === 0 ? (
        <View style={styles.emptyState}>
          <Feather name="bar-chart-2" size={48} color={theme.textMuted} />
          <Text style={[styles.emptyText, { color: theme.textMuted }]}>{t("leaderboard_empty")}</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        >
          {/* Top 3 podium */}
          {entries.length >= 3 && (
            <View style={styles.podium}>
              {/* 2nd place */}
              <PodiumEntry entry={entries[1]} rank={2} isMe={entries[1]?.isMe ?? false} />
              {/* 1st place */}
              <PodiumEntry entry={entries[0]} rank={1} isMe={entries[0]?.isMe ?? false} tall />
              {/* 3rd place */}
              <PodiumEntry entry={entries[2]} rank={3} isMe={entries[2]?.isMe ?? false} />
            </View>
          )}

          {/* Rest of list */}
          {entries.slice(3).map((entry: any) => {
            const rank = entry.rank ?? entries.indexOf(entry) + 4;
            const rankStyle = getRankStyle(rank);
            const isMe = entry.isMe;
            const tierColor = entry.tierColor || TIER_COLORS[entry.tier] || "#92400E";
            const tierEmoji = entry.tierEmoji || TIER_EMOJIS[entry.tier] || "🥉";
            return (
              <View
                key={entry.userId}
                style={[
                  styles.row,
                  { backgroundColor: isMe ? Colors.primary + "12" : theme.card },
                  isMe && { borderWidth: 1, borderColor: Colors.primary + "40" },
                ]}
              >
                <View style={[styles.rankBadge, { backgroundColor: rankStyle.bg }]}>
                  <Text style={[styles.rankText, { color: rankStyle.text }]}>{rank}</Text>
                </View>

                <View style={[styles.avatarSmall, { backgroundColor: Colors.primary + "20" }]}>
                  <Text style={[styles.avatarInitials, { color: Colors.primary }]}>
                    {(entry.name || "?").split(" ").map((n: string) => n[0]).join("").slice(0, 2)}
                  </Text>
                </View>

                <View style={styles.rowInfo}>
                  <View style={styles.rowNameRow}>
                    <Text style={[styles.rowName, { color: theme.text }]}>{entry.name}</Text>
                    {isMe && (
                      <View style={styles.youBadge}>
                        <Text style={styles.youText}>{t("leaderboard_you")}</Text>
                      </View>
                    )}
                  </View>
                  <Text style={[styles.rowTier, { color: tierColor }]}>
                    {tierEmoji} {entry.tier}
                  </Text>
                </View>

                <View style={styles.pointsGroup}>
                  <Text style={[styles.rowPoints, { color: Colors.primary }]}>{entry.points}</Text>
                  <Text style={[styles.rowPtsLabel, { color: theme.textMuted }]}>pts</Text>
                </View>
              </View>
            );
          })}

          <View style={{ height: 100 }} />
        </ScrollView>
      )}
    </View>
  );
}

function PodiumEntry({
  entry, rank, isMe, tall,
}: { entry: any; rank: number; isMe: boolean; tall?: boolean }) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;

  if (!entry) return <View style={{ flex: 1 }} />;

  const medal = rank === 1 ? "🥇" : rank === 2 ? "🥈" : "🥉";
  const tierColor = entry.tierColor || TIER_COLORS[entry.tier] || "#92400E";
  const initials = (entry.name || "?").split(" ").map((n: string) => n[0]).join("").slice(0, 2);
  const firstName = (entry.name || "").split(" ")[0];

  return (
    <View style={[styles.podiumEntry, tall && styles.podiumEntryTall]}>
      <Text style={styles.podiumMedal}>{medal}</Text>
      <View style={[
        styles.podiumAvatar,
        { backgroundColor: Colors.primary + "20" },
        tall && styles.podiumAvatarTall,
        isMe && { borderWidth: 2, borderColor: Colors.primary },
      ]}>
        <Text style={[styles.podiumInitials, { color: Colors.primary }, tall && { fontSize: 22 }]}>
          {initials}
        </Text>
      </View>
      <Text style={[styles.podiumName, { color: theme.text }]} numberOfLines={1}>
        {firstName}
      </Text>
      <Text style={[styles.podiumPoints, { color: tierColor }]}>{entry.points} pts</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingBottom: 16,
  },
  backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  headerTitle: { color: "#fff", fontSize: 20, fontFamily: "Nunito_800ExtraBold" },
  filterBar: { borderBottomWidth: 1 },
  filterContent: { paddingHorizontal: 16, paddingVertical: 10, gap: 8, flexDirection: "row" },
  filterChip: {
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, borderWidth: 1,
  },
  filterLabel: { fontSize: 13, fontFamily: "Nunito_600SemiBold" },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyState: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  emptyText: { fontSize: 16, fontFamily: "Nunito_600SemiBold" },
  list: { paddingHorizontal: 16, paddingTop: 8 },
  podium: {
    flexDirection: "row", alignItems: "flex-end", justifyContent: "center",
    gap: 8, marginVertical: 24,
  },
  podiumEntry: {
    flex: 1, alignItems: "center", gap: 6,
  },
  podiumEntryTall: { marginBottom: -12 },
  podiumMedal: { fontSize: 28 },
  podiumAvatar: {
    width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center",
  },
  podiumAvatarTall: { width: 64, height: 64, borderRadius: 32 },
  podiumInitials: { fontSize: 18, fontFamily: "Nunito_800ExtraBold", color: Colors.primary },
  podiumName: { fontSize: 13, fontFamily: "Nunito_700Bold", textAlign: "center" },
  podiumPoints: { fontSize: 12, fontFamily: "Nunito_600SemiBold" },
  row: {
    flexDirection: "row", alignItems: "center", gap: 12,
    padding: 12, borderRadius: 14, marginBottom: 8,
  },
  rankBadge: {
    width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center",
  },
  rankText: { fontSize: 13, fontFamily: "Nunito_800ExtraBold" },
  avatarSmall: {
    width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center",
  },
  avatarInitials: { fontSize: 15, fontFamily: "Nunito_700Bold" },
  rowInfo: { flex: 1, gap: 2 },
  rowNameRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  rowName: { fontSize: 15, fontFamily: "Nunito_700Bold" },
  youBadge: { backgroundColor: Colors.primary + "20", paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6 },
  youText: { color: Colors.primary, fontSize: 10, fontFamily: "Nunito_700Bold" },
  rowTier: { fontSize: 12, fontFamily: "Nunito_600SemiBold" },
  pointsGroup: { alignItems: "flex-end" },
  rowPoints: { fontSize: 20, fontFamily: "Nunito_800ExtraBold" },
  rowPtsLabel: { fontSize: 10, fontFamily: "Nunito_600SemiBold" },
});
