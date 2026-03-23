import React, { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, useColorScheme, ActivityIndicator, Alert,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Colors } from "@/constants/colors";
import { buildApiUrl } from "@/hooks/useApi";
import { useAuth } from "@/context/AuthContext";

export default function SubmitResultScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const { token } = useAuth();
  const queryClient = useQueryClient();

  const [scoreA, setScoreA] = useState("");
  const [scoreB, setScoreB] = useState("");
  const [teams, setTeams] = useState<Record<number, "TEAM_A" | "TEAM_B" | "NONE">>({});

  const { data: match, isLoading } = useQuery({
    queryKey: ["match", id],
    queryFn: async () => {
      const res = await fetch(buildApiUrl(`/matches/${id}`), {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.json();
    },
    enabled: !!id && !!token,
    staleTime: 0,
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      const teamAssignments = Object.entries(teams).map(([userId, team]) => ({ userId: parseInt(userId), team }));
      const res = await fetch(buildApiUrl(`/matches/${id}/result`), {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          scoreTeamA: parseInt(scoreA) || 0,
          scoreTeamB: parseInt(scoreB) || 0,
          teams: teamAssignments,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Σφάλμα");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["match", id] });
      queryClient.invalidateQueries({ queryKey: ["matches"] });
      Alert.alert("Επιτυχία!", "Το αποτέλεσμα καταχωρήθηκε.", [
        { text: "OK", onPress: () => router.back() },
      ]);
    },
    onError: (err: any) => Alert.alert("Σφάλμα", err.message),
  });

  if (isLoading) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  const participants = match?.participants || [];

  function cycleTeam(userId: number) {
    setTeams((prev) => {
      const current = prev[userId] || "NONE";
      const next = current === "NONE" ? "TEAM_A" : current === "TEAM_A" ? "TEAM_B" : "NONE";
      return { ...prev, [userId]: next };
    });
  }

  const TEAM_COLORS: Record<string, string> = {
    TEAM_A: Colors.primary,
    TEAM_B: Colors.accent,
    NONE: "#9CA3AF",
  };

  const TEAM_LABELS: Record<string, string> = {
    TEAM_A: "Ομάδα Α",
    TEAM_B: "Ομάδα Β",
    NONE: "Αδιάκριτο",
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 12, backgroundColor: Colors.primary }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Καταχώρηση Αποτελέσματος</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Score Input */}
        <View style={[styles.card, { backgroundColor: theme.card }]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>Σκορ</Text>
          <View style={styles.scoreRow}>
            <View style={styles.scoreInputGroup}>
              <Text style={[styles.scoreLabel, { color: Colors.primary }]}>Ομάδα Α</Text>
              <TextInput
                style={[styles.scoreInput, { backgroundColor: theme.background, color: theme.text, borderColor: Colors.primary }]}
                value={scoreA}
                onChangeText={setScoreA}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor={theme.textMuted}
                maxLength={3}
              />
            </View>
            <Text style={[styles.scoreSep, { color: theme.textMuted }]}>:</Text>
            <View style={styles.scoreInputGroup}>
              <Text style={[styles.scoreLabel, { color: Colors.accent }]}>Ομάδα Β</Text>
              <TextInput
                style={[styles.scoreInput, { backgroundColor: theme.background, color: theme.text, borderColor: Colors.accent }]}
                value={scoreB}
                onChangeText={setScoreB}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor={theme.textMuted}
                maxLength={3}
              />
            </View>
          </View>
        </View>

        {/* Team Assignment */}
        <View style={[styles.card, { backgroundColor: theme.card }]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>Ανάθεση Ομάδων</Text>
          <Text style={[styles.cardHint, { color: theme.textMuted }]}>
            Πάτησε στον παίκτη για να αλλάξεις ομάδα
          </Text>
          <View style={styles.playersList}>
            {participants.map((p: any) => {
              const team = teams[p.userId] ?? (p.team !== "NONE" ? p.team : "NONE");
              const color = TEAM_COLORS[team];
              const label = TEAM_LABELS[team];
              const initials = p.userName.split(" ").map((w: string) => w[0]).join("").slice(0, 2).toUpperCase();
              return (
                <TouchableOpacity
                  key={p.id}
                  style={[styles.playerRow, { borderColor: color, borderWidth: 1.5 }]}
                  onPress={() => cycleTeam(p.userId)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.avatar, { backgroundColor: color + "20" }]}>
                    <Text style={[styles.avatarText, { color }]}>{initials}</Text>
                  </View>
                  <Text style={[styles.playerName, { color: theme.text }]}>{p.userName}</Text>
                  <View style={[styles.teamBadge, { backgroundColor: color + "20" }]}>
                    <Text style={[styles.teamBadgeText, { color }]}>{label}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <TouchableOpacity
          style={[styles.submitBtn, { backgroundColor: Colors.primary, opacity: submitMutation.isPending ? 0.7 : 1 }]}
          onPress={() => submitMutation.mutate()}
          disabled={submitMutation.isPending}
        >
          {submitMutation.isPending ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Feather name="check-circle" size={18} color="#fff" />
              <Text style={styles.submitBtnText}>Αποθήκευση Αποτελέσματος</Text>
            </>
          )}
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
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
  headerTitle: { flex: 1, textAlign: "center", color: "#fff", fontSize: 18, fontFamily: "Nunito_800ExtraBold" },
  content: { padding: 20, gap: 16 },
  card: { borderRadius: 16, padding: 18, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2, gap: 14 },
  cardTitle: { fontSize: 17, fontFamily: "Nunito_800ExtraBold" },
  cardHint: { fontSize: 13, fontFamily: "Nunito_400Regular", marginTop: -8 },
  scoreRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12 },
  scoreInputGroup: { alignItems: "center", gap: 8 },
  scoreLabel: { fontSize: 13, fontFamily: "Nunito_700Bold" },
  scoreInput: {
    width: 80, height: 80, borderRadius: 16,
    textAlign: "center", fontSize: 32, fontFamily: "Nunito_800ExtraBold",
    borderWidth: 2,
  },
  scoreSep: { fontSize: 32, fontFamily: "Nunito_700Bold", marginTop: 18 },
  playersList: { gap: 10 },
  playerRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    padding: 12, borderRadius: 12,
  },
  avatar: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 13, fontFamily: "Nunito_700Bold" },
  playerName: { flex: 1, fontSize: 14, fontFamily: "Nunito_600SemiBold" },
  teamBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  teamBadgeText: { fontSize: 12, fontFamily: "Nunito_700Bold" },
  submitBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 10, padding: 16, borderRadius: 14,
  },
  submitBtnText: { color: "#fff", fontSize: 16, fontFamily: "Nunito_700Bold" },
});
