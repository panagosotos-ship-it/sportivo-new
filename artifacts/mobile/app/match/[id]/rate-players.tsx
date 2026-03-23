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

const FEEDBACK_TAGS = ["Στην ώρα του", "Fair play", "Ομαδικό πνεύμα", "Τεχνικός", "Φιλικός"];

export default function RatePlayersScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const { token, user } = useAuth();
  const queryClient = useQueryClient();

  const [ratings, setRatings] = useState<Record<number, { rating: number; feedback: string }>>({});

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

  const submitMutation = useMutation({
    mutationFn: async () => {
      const ratingsArray = Object.entries(ratings).map(([userId, r]) => ({
        userId: parseInt(userId),
        rating: r.rating,
        feedback: r.feedback || null,
      }));
      const res = await fetch(buildApiUrl(`/matches/${id}/rate`), {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ ratings: ratingsArray }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Σφάλμα");
      }
      return res.json();
    },
    onSuccess: () => {
      Alert.alert("Ευχαριστούμε!", "Οι αξιολογήσεις αποστάλθηκαν.", [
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

  const others = (match?.participants || []).filter((p: any) => p.userId !== user?.id);

  function setRating(userId: number, rating: number) {
    setRatings((prev) => ({ ...prev, [userId]: { ...prev[userId], rating, feedback: prev[userId]?.feedback || "" } }));
  }

  function toggleTag(userId: number, tag: string) {
    setRatings((prev) => {
      const current = prev[userId]?.feedback || "";
      const tags = current ? current.split(", ") : [];
      const idx = tags.indexOf(tag);
      const updated = idx >= 0 ? tags.filter((t) => t !== tag) : [...tags, tag];
      return { ...prev, [userId]: { ...prev[userId], rating: prev[userId]?.rating || 0, feedback: updated.join(", ") } };
    });
  }

  const hasRatings = Object.values(ratings).some((r) => r.rating > 0);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 12, backgroundColor: Colors.primary }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Αξιολόγηση Παικτών</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[styles.intro, { color: theme.textMuted }]}>
          Αξιολόγησε τους συμπαίκτες και αντιπάλους σου με βάση τη συμπεριφορά τους.
        </Text>

        {others.map((p: any) => {
          const r = ratings[p.userId] || { rating: 0, feedback: "" };
          const initials = p.userName.split(" ").map((w: string) => w[0]).join("").slice(0, 2).toUpperCase();
          const tags = r.feedback ? r.feedback.split(", ") : [];

          return (
            <View key={p.id} style={[styles.card, { backgroundColor: theme.card }]}>
              <View style={styles.playerHeader}>
                <View style={[styles.avatar, { backgroundColor: Colors.primary + "20" }]}>
                  <Text style={[styles.avatarText, { color: Colors.primary }]}>{initials}</Text>
                </View>
                <Text style={[styles.playerName, { color: theme.text }]}>{p.userName}</Text>
                {p.team !== "NONE" && (
                  <View style={[styles.teamBadge, { backgroundColor: p.team === "TEAM_A" ? Colors.primary + "20" : Colors.accent + "20" }]}>
                    <Text style={[styles.teamBadgeText, { color: p.team === "TEAM_A" ? Colors.primary : Colors.accent }]}>
                      {p.team === "TEAM_A" ? "Ομάδα Α" : "Ομάδα Β"}
                    </Text>
                  </View>
                )}
              </View>

              <Text style={[styles.starLabel, { color: theme.textSecondary }]}>Βαθμολογία Αθλητικής Συμπεριφοράς</Text>
              <View style={styles.stars}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <TouchableOpacity key={n} onPress={() => setRating(p.userId, n)}>
                    <Feather name="star" size={32} color={n <= r.rating ? "#F59E0B" : "#E5E7EB"} style={{ marginRight: 4 }} />
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[styles.tagLabel, { color: theme.textSecondary }]}>Σχόλια (προαιρετικά)</Text>
              <View style={styles.tags}>
                {FEEDBACK_TAGS.map((tag) => (
                  <TouchableOpacity
                    key={tag}
                    style={[styles.tag, tags.includes(tag) ? { backgroundColor: Colors.primary } : { backgroundColor: theme.background, borderColor: theme.textMuted, borderWidth: 1 }]}
                    onPress={() => toggleTag(p.userId, tag)}
                  >
                    <Text style={[styles.tagText, { color: tags.includes(tag) ? "#fff" : theme.textMuted }]}>{tag}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          );
        })}

        {others.length === 0 && (
          <View style={[styles.card, styles.emptyCard, { backgroundColor: theme.card }]}>
            <Feather name="users" size={40} color={theme.textMuted} />
            <Text style={[styles.emptyText, { color: theme.textMuted }]}>Δεν υπάρχουν άλλοι παίκτες να αξιολογήσεις</Text>
          </View>
        )}

        {others.length > 0 && (
          <TouchableOpacity
            style={[styles.submitBtn, { backgroundColor: hasRatings ? Colors.primary : "#9CA3AF" }]}
            onPress={() => submitMutation.mutate()}
            disabled={!hasRatings || submitMutation.isPending}
          >
            {submitMutation.isPending ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Feather name="send" size={18} color="#fff" />
                <Text style={styles.submitBtnText}>Αποστολή Αξιολογήσεων</Text>
              </>
            )}
          </TouchableOpacity>
        )}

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
  intro: { fontSize: 14, fontFamily: "Nunito_400Regular", lineHeight: 22 },
  card: { borderRadius: 16, padding: 18, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2, gap: 12 },
  playerHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 14, fontFamily: "Nunito_700Bold" },
  playerName: { flex: 1, fontSize: 16, fontFamily: "Nunito_700Bold" },
  teamBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  teamBadgeText: { fontSize: 11, fontFamily: "Nunito_700Bold" },
  starLabel: { fontSize: 13, fontFamily: "Nunito_600SemiBold" },
  stars: { flexDirection: "row", alignItems: "center" },
  tagLabel: { fontSize: 13, fontFamily: "Nunito_600SemiBold" },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tag: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  tagText: { fontSize: 13, fontFamily: "Nunito_600SemiBold" },
  emptyCard: { alignItems: "center", justifyContent: "center", paddingVertical: 40, gap: 12 },
  emptyText: { fontSize: 14, fontFamily: "Nunito_400Regular", textAlign: "center" },
  submitBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 10, padding: 16, borderRadius: 14,
  },
  submitBtnText: { color: "#fff", fontSize: 16, fontFamily: "Nunito_700Bold" },
});
