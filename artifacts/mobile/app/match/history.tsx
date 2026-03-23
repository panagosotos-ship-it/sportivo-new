import React, { useState } from "react";
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  useColorScheme, ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { Colors } from "@/constants/colors";
import { buildApiUrl } from "@/hooks/useApi";
import { useAuth } from "@/context/AuthContext";
import { SportBadge } from "@/components/ui/SportBadge";

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  PENDING: { label: "Αναμένεται", color: "#F59E0B" },
  COMPLETED: { label: "Ολοκληρώθηκε", color: "#22C55E" },
  DISPUTED: { label: "Αμφισβητούμενο", color: "#EF4444" },
  CANCELLED: { label: "Ακυρώθηκε", color: "#9CA3AF" },
};

export default function MatchHistoryScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const { token } = useAuth();
  const [filter, setFilter] = useState<"all" | "COMPLETED" | "PENDING">("all");

  const { data, isLoading } = useQuery({
    queryKey: ["matches"],
    queryFn: async () => {
      const res = await fetch(buildApiUrl("/matches"), {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.json();
    },
    enabled: !!token,
  });

  const matches: any[] = data?.matches || [];
  const filtered = filter === "all" ? matches : matches.filter((m) => m.status === filter);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 12, backgroundColor: Colors.primary }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Ιστορικό Αγώνων</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Filter Pills */}
      <View style={[styles.filterRow, { backgroundColor: theme.card, borderBottomColor: theme.background }]}>
        {[
          { key: "all", label: "Όλοι" },
          { key: "COMPLETED", label: "Ολοκληρωμένοι" },
          { key: "PENDING", label: "Αναμένεται" },
        ].map((f) => (
          <TouchableOpacity
            key={f.key}
            style={[styles.filterPill, filter === f.key && { backgroundColor: Colors.primary }]}
            onPress={() => setFilter(f.key as any)}
          >
            <Text style={[styles.filterPillText, { color: filter === f.key ? "#fff" : theme.textMuted }]}>{f.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : filtered.length === 0 ? (
        <View style={styles.center}>
          <Feather name="activity" size={48} color={theme.textMuted} />
          <Text style={[styles.emptyTitle, { color: theme.text }]}>Δεν βρέθηκαν αγώνες</Text>
          <Text style={[styles.emptyBody, { color: theme.textMuted }]}>
            Οι αγώνες σου θα εμφανιστούν εδώ μετά την ολοκλήρωσή τους.
          </Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => <MatchCard match={item} theme={theme} />}
        />
      )}
    </View>
  );
}

function MatchCard({ match, theme }: { match: any; theme: any }) {
  const statusCfg = STATUS_CONFIG[match.status] || { label: match.status, color: "#9CA3AF" };
  const scheduledDate = new Date(match.scheduledAt);
  const dateStr = scheduledDate.toLocaleDateString("el-GR", { day: "numeric", month: "short", year: "numeric" });
  const timeStr = scheduledDate.toLocaleTimeString("el-GR", { hour: "2-digit", minute: "2-digit" });

  return (
    <TouchableOpacity
      style={[styles.matchCard, { backgroundColor: theme.card }]}
      onPress={() => router.push(`/match/${match.id}` as any)}
      activeOpacity={0.85}
    >
      <View style={styles.matchTop}>
        <SportBadge sport={match.sport} short size="sm" />
        <View style={[styles.statusBadge, { backgroundColor: statusCfg.color + "20" }]}>
          <View style={[styles.statusDot, { backgroundColor: statusCfg.color }]} />
          <Text style={[styles.statusText, { color: statusCfg.color }]}>{statusCfg.label}</Text>
        </View>
      </View>

      <Text style={[styles.venueName, { color: theme.text }]}>{match.venueName}</Text>
      <Text style={[styles.dateStr, { color: theme.textMuted }]}>{dateStr} · {timeStr}</Text>

      {match.status === "COMPLETED" && match.scoreTeamA !== null && (
        <View style={styles.scoreRow}>
          <Text style={[styles.scoreText, { color: theme.text }]}>
            Ομάδα Α  <Text style={{ color: Colors.primary, fontSize: 18 }}>{match.scoreTeamA}</Text>
            {" : "}
            <Text style={{ color: Colors.accent, fontSize: 18 }}>{match.scoreTeamB}</Text>
            {"  Ομάδα Β"}
          </Text>
        </View>
      )}

      <View style={styles.matchBottom}>
        <View style={styles.playersRow}>
          <Feather name="users" size={14} color={theme.textMuted} />
          <Text style={[styles.playersText, { color: theme.textMuted }]}>{match.participants?.length || 0} παίκτες</Text>
        </View>
        <Feather name="chevron-right" size={18} color={theme.textMuted} />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center", gap: 14,
    paddingHorizontal: 20, paddingBottom: 20,
  },
  headerTitle: { flex: 1, textAlign: "center", color: "#fff", fontSize: 20, fontFamily: "Nunito_800ExtraBold" },
  filterRow: {
    flexDirection: "row", gap: 8, paddingHorizontal: 20, paddingVertical: 12,
    borderBottomWidth: 1,
  },
  filterPill: {
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20,
    backgroundColor: "transparent",
  },
  filterPillText: { fontSize: 13, fontFamily: "Nunito_700Bold" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 40 },
  emptyTitle: { fontSize: 20, fontFamily: "Nunito_800ExtraBold" },
  emptyBody: { fontSize: 14, fontFamily: "Nunito_400Regular", textAlign: "center", lineHeight: 22 },
  list: { padding: 20, gap: 14 },
  matchCard: {
    borderRadius: 16, padding: 16,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
    gap: 8,
  },
  matchTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  statusBadge: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 12, fontFamily: "Nunito_700Bold" },
  venueName: { fontSize: 16, fontFamily: "Nunito_700Bold" },
  dateStr: { fontSize: 13, fontFamily: "Nunito_400Regular" },
  scoreRow: { paddingVertical: 4 },
  scoreText: { fontSize: 14, fontFamily: "Nunito_600SemiBold" },
  matchBottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 4 },
  playersRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  playersText: { fontSize: 13, fontFamily: "Nunito_400Regular" },
});
