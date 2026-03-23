import React from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Image, useColorScheme, ActivityIndicator, Alert,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { Colors } from "@/constants/colors";
import { buildApiUrl } from "@/hooks/useApi";
import { useAuth } from "@/context/AuthContext";
import { SportBadge } from "@/components/ui/SportBadge";

const SPORT_LABELS: Record<string, string> = {
  FOOTBALL_5X5: "Ποδ. 5x5", FOOTBALL_7X7: "Ποδ. 7x7", FOOTBALL_11X11: "Ποδ. 11x11",
  PADEL: "Padel", TENNIS: "Τένις", BASKETBALL: "Μπάσκετ",
};

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  PENDING: { label: "Αναμένεται", color: "#F59E0B" },
  COMPLETED: { label: "Ολοκληρώθηκε", color: "#22C55E" },
  DISPUTED: { label: "Αμφισβητούμενο", color: "#EF4444" },
  CANCELLED: { label: "Ακυρώθηκε", color: "#9CA3AF" },
};

const TEAM_LABELS: Record<string, string> = {
  TEAM_A: "Ομάδα Α", TEAM_B: "Ομάδα Β", NONE: "Αδιάκριτο",
};

export default function MatchDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const { token, user } = useAuth();

  const { data: match, isLoading } = useQuery({
    queryKey: ["match", id],
    queryFn: async () => {
      const res = await fetch(buildApiUrl(`/matches/${id}`), {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.json();
    },
    enabled: !!id && !!token,
  });

  if (isLoading) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (!match || match.error) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: theme.background }]}>
        <Text style={{ color: theme.text }}>Ο αγώνας δεν βρέθηκε</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={{ color: Colors.primary, marginTop: 12 }}>← Πίσω</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const statusCfg = STATUS_CONFIG[match.status] || { label: match.status, color: "#9CA3AF" };
  const isOrganizer = match.organizerId === user?.id;
  const isParticipant = match.myParticipation != null;
  const canSubmit = (isOrganizer || isParticipant) && match.status === "PENDING";
  const canRate = isParticipant && match.status === "COMPLETED";

  const teamA = (match.participants || []).filter((p: any) => p.team === "TEAM_A");
  const teamB = (match.participants || []).filter((p: any) => p.team === "TEAM_B");
  const unassigned = (match.participants || []).filter((p: any) => p.team === "NONE");

  const scheduledDate = new Date(match.scheduledAt);
  const dateStr = scheduledDate.toLocaleDateString("el-GR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const timeStr = scheduledDate.toLocaleTimeString("el-GR", { hour: "2-digit", minute: "2-digit" });

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 12, backgroundColor: Colors.primary }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Αγώνας</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Venue Card */}
        <View style={[styles.card, { backgroundColor: theme.card }]}>
          {match.venueImage && (
            <Image source={{ uri: match.venueImage }} style={styles.venueImage} />
          )}
          <View style={styles.cardBody}>
            <SportBadge sport={match.sport} size="sm" />
            <Text style={[styles.venueName, { color: theme.text }]}>{match.venueName}</Text>
            {match.courtName ? (
              <Text style={[styles.courtName, { color: theme.textSecondary }]}>{match.courtName}</Text>
            ) : null}
          </View>
        </View>

        {/* Status + Date */}
        <View style={[styles.card, { backgroundColor: theme.card, gap: 14 }]}>
          <View style={styles.detailRow}>
            <View style={[styles.statusDot, { backgroundColor: statusCfg.color }]} />
            <Text style={[styles.statusText, { color: statusCfg.color }]}>{statusCfg.label}</Text>
          </View>
          <View style={styles.detailRow}>
            <Feather name="calendar" size={18} color={Colors.primary} />
            <View>
              <Text style={[styles.detailLabel, { color: theme.textMuted }]}>Ημερομηνία</Text>
              <Text style={[styles.detailValue, { color: theme.text }]}>{dateStr}</Text>
            </View>
          </View>
          <View style={styles.detailRow}>
            <Feather name="clock" size={18} color={Colors.primary} />
            <View>
              <Text style={[styles.detailLabel, { color: theme.textMuted }]}>Ώρα</Text>
              <Text style={[styles.detailValue, { color: theme.text }]}>{timeStr}</Text>
            </View>
          </View>
        </View>

        {/* Score */}
        {match.status === "COMPLETED" && (
          <View style={[styles.scoreCard, { backgroundColor: Colors.primary }]}>
            <View style={styles.scoreTeam}>
              <Text style={styles.scoreTeamLabel}>Ομάδα Α</Text>
              <Text style={styles.scoreNumber}>{match.scoreTeamA ?? "-"}</Text>
            </View>
            <Text style={styles.scoreSeparator}>:</Text>
            <View style={styles.scoreTeam}>
              <Text style={styles.scoreTeamLabel}>Ομάδα Β</Text>
              <Text style={styles.scoreNumber}>{match.scoreTeamB ?? "-"}</Text>
            </View>
          </View>
        )}

        {/* Teams */}
        {(teamA.length > 0 || teamB.length > 0) ? (
          <View style={[styles.card, { backgroundColor: theme.card, gap: 14 }]}>
            <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>ΟΜΑΔΕΣ</Text>
            <View style={styles.teamsRow}>
              <View style={styles.teamCol}>
                <Text style={[styles.teamHeader, { color: Colors.primary }]}>Ομάδα Α</Text>
                {teamA.map((p: any) => (
                  <PlayerRow key={p.id} player={p} theme={theme} />
                ))}
              </View>
              <View style={styles.teamDivider} />
              <View style={styles.teamCol}>
                <Text style={[styles.teamHeader, { color: Colors.accent }]}>Ομάδα Β</Text>
                {teamB.map((p: any) => (
                  <PlayerRow key={p.id} player={p} theme={theme} />
                ))}
              </View>
            </View>
          </View>
        ) : null}

        {/* Unassigned */}
        {unassigned.length > 0 && (
          <View style={[styles.card, { backgroundColor: theme.card, gap: 10 }]}>
            <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>ΠΑΙΚΤΕΣ</Text>
            {unassigned.map((p: any) => (
              <PlayerRow key={p.id} player={p} theme={theme} />
            ))}
          </View>
        )}

        {/* Notes */}
        {match.notes && (
          <View style={[styles.card, { backgroundColor: theme.card }]}>
            <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>ΣΗΜΕΙΩΣΕΙΣ</Text>
            <Text style={[styles.notes, { color: theme.text }]}>{match.notes}</Text>
          </View>
        )}

        {/* Actions */}
        {canSubmit && (
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: Colors.primary }]}
            onPress={() => router.push(`/match/${id}/submit-result` as any)}
          >
            <Feather name="check-circle" size={18} color="#fff" />
            <Text style={styles.actionBtnText}>Καταχώρηση Αποτελέσματος</Text>
          </TouchableOpacity>
        )}

        {canRate && (
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: Colors.accent }]}
            onPress={() => router.push(`/match/${id}/rate-players` as any)}
          >
            <Feather name="star" size={18} color="#fff" />
            <Text style={styles.actionBtnText}>Αξιολόγησε τους Παίκτες</Text>
          </TouchableOpacity>
        )}

        <View style={{ height: 32 }} />
      </ScrollView>
    </View>
  );
}

function PlayerRow({ player, theme }: { player: any; theme: any }) {
  const initials = player.userName.split(" ").map((w: string) => w[0]).join("").slice(0, 2).toUpperCase();
  return (
    <View style={styles.playerRow}>
      <View style={[styles.avatar, { backgroundColor: Colors.primary + "20" }]}>
        <Text style={[styles.avatarText, { color: Colors.primary }]}>{initials}</Text>
      </View>
      <Text style={[styles.playerName, { color: theme.text }]}>{player.userName}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { alignItems: "center", justifyContent: "center" },
  header: {
    flexDirection: "row", alignItems: "center", gap: 14,
    paddingHorizontal: 20, paddingBottom: 20,
  },
  headerTitle: { flex: 1, textAlign: "center", color: "#fff", fontSize: 20, fontFamily: "Nunito_800ExtraBold" },
  content: { padding: 20, gap: 14 },
  card: { borderRadius: 16, padding: 16, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  venueImage: { width: "100%", height: 140, borderRadius: 10, marginBottom: 12 },
  cardBody: { gap: 6 },
  venueName: { fontSize: 18, fontFamily: "Nunito_800ExtraBold" },
  courtName: { fontSize: 13, fontFamily: "Nunito_400Regular" },
  detailRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  statusText: { fontSize: 14, fontFamily: "Nunito_700Bold" },
  detailLabel: { fontSize: 12, fontFamily: "Nunito_400Regular" },
  detailValue: { fontSize: 14, fontFamily: "Nunito_700Bold", marginTop: 2 },
  scoreCard: {
    borderRadius: 16, padding: 24,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 24,
  },
  scoreTeam: { alignItems: "center", flex: 1 },
  scoreTeamLabel: { color: "rgba(255,255,255,0.7)", fontSize: 12, fontFamily: "Nunito_600SemiBold", marginBottom: 8 },
  scoreNumber: { color: "#fff", fontSize: 52, fontFamily: "Nunito_800ExtraBold" },
  scoreSeparator: { color: "rgba(255,255,255,0.5)", fontSize: 36, fontFamily: "Nunito_700Bold" },
  sectionLabel: { fontSize: 11, fontFamily: "Nunito_700Bold", letterSpacing: 1.2, marginBottom: 4 },
  teamsRow: { flexDirection: "row", gap: 12 },
  teamCol: { flex: 1, gap: 8 },
  teamDivider: { width: 1, backgroundColor: "#E5E7EB" },
  teamHeader: { fontSize: 13, fontFamily: "Nunito_700Bold", marginBottom: 4 },
  playerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  avatar: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 12, fontFamily: "Nunito_700Bold" },
  playerName: { fontSize: 14, fontFamily: "Nunito_600SemiBold" },
  notes: { fontSize: 14, fontFamily: "Nunito_400Regular", lineHeight: 22 },
  actionBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, padding: 16, borderRadius: 14 },
  actionBtnText: { color: "#fff", fontSize: 16, fontFamily: "Nunito_700Bold" },
});
