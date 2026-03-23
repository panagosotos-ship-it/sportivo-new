import React from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Image,
  useColorScheme, ActivityIndicator, Alert,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Colors } from "@/constants/colors";
import { SportBadge } from "@/components/ui/SportBadge";
import { buildApiUrl } from "@/hooks/useApi";
import { useAuth } from "@/context/AuthContext";
import { useShare } from "@/hooks/useShare";

const SKILL_LABELS: Record<string, string> = {
  BEGINNER: "Αρχάριοι", INTERMEDIATE: "Μεσαίοι", ADVANCED: "Προχωρημένοι", PRO: "Pro", ANY: "Όλα τα επίπεδα",
};

const GENDER_LABELS: Record<string, string> = {
  MIXED: "Μεικτό", MALE_ONLY: "Ανδρών", FEMALE_ONLY: "Γυναικών",
};

export default function GameDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const { isAuthenticated, token, user } = useAuth();
  const queryClient = useQueryClient();

  const { data: game, isLoading } = useQuery({
    queryKey: ["game", id],
    queryFn: async () => {
      const res = await fetch(buildApiUrl(`/games/${id}`), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      return res.json();
    },
    enabled: !!id,
  });

  const joinMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(buildApiUrl(`/games/${id}/join`), {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["game", id] });
      Alert.alert("Επιτυχία 🎉", "Μπήκες στο παιχνίδι!");
    },
    onError: (err: any) => Alert.alert("Σφάλμα", err.message),
  });

  const leaveMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(buildApiUrl(`/games/${id}/leave`), {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["game", id] });
      Alert.alert("OK", "Αποχώρησες από το παιχνίδι.");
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

  if (!game || game.error) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: theme.background }]}>
        <Text style={{ color: theme.text }}>Το παιχνίδι δεν βρέθηκε</Text>
      </View>
    );
  }

  const { shareGame } = useShare();

  const startDate = new Date(game.startTime);
  const dateStr = startDate.toLocaleDateString("el-GR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const timeStr = startDate.toLocaleTimeString("el-GR", { hour: "2-digit", minute: "2-digit" });
  const isFull = game.currentPlayers >= game.maxPlayers;
  const myStatus = game.myStatus;
  const isOrganizer = game.organizerId === user?.id;

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 12, backgroundColor: Colors.primary }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Open Game</Text>
        <TouchableOpacity
          onPress={() => shareGame({
            sport: game.sport,
            venueName: game.venueName,
            dateStr: startDate.toLocaleDateString("el-GR", { weekday: "short", day: "numeric", month: "short" }),
            timeStr,
            openSpots: game.maxPlayers - game.currentPlayers,
            pricePerPlayer: game.pricePerPlayer,
            gameId: game.id,
          })}
        >
          <Feather name="share-2" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Game Image */}
        {game.venueImage ? (
          <Image source={{ uri: game.venueImage }} style={styles.heroImage} />
        ) : (
          <View style={[styles.heroPlaceholder, { backgroundColor: Colors.primary + "20" }]}>
            <Ionicons name="football" size={60} color={Colors.primary} />
          </View>
        )}

        <View style={styles.content}>
          {/* Sport + Status */}
          <View style={styles.topRow}>
            <SportBadge sport={game.sport} />
            <View style={[
              styles.statusBadge,
              { backgroundColor: isFull ? Colors.accent + "20" : "#22C55E20" },
            ]}>
              <Text style={{ color: isFull ? Colors.accent : "#22C55E", fontSize: 12, fontFamily: "Nunito_700Bold" }}>
                {isFull ? "Πλήρες" : "Ανοιχτό"}
              </Text>
            </View>
          </View>

          {/* Players Progress */}
          <View style={[styles.playersCard, { backgroundColor: theme.card }]}>
            <View style={styles.playersHeader}>
              <Text style={[styles.playersLabel, { color: theme.text }]}>Παίκτες</Text>
              <Text style={[styles.playersCount, { color: Colors.primary }]}>
                {game.currentPlayers}/{game.maxPlayers}
              </Text>
            </View>
            <View style={styles.dotsRow}>
              {Array.from({ length: game.maxPlayers }).map((_, i) => (
                <View
                  key={i}
                  style={[
                    styles.playerDot,
                    {
                      backgroundColor: i < game.currentPlayers
                        ? Colors.accent
                        : i < game.minPlayers
                          ? Colors.primary + "30"
                          : theme.border,
                    },
                  ]}
                />
              ))}
            </View>
            <Text style={[styles.minNote, { color: theme.textMuted }]}>
              Ελάχιστοι: {game.minPlayers} παίκτες για να ξεκινήσει
            </Text>
          </View>

          {/* Details Grid */}
          <View style={[styles.detailGrid, { backgroundColor: theme.card }]}>
            <View style={styles.detailItem}>
              <Feather name="calendar" size={16} color={Colors.primary} />
              <View>
                <Text style={[styles.detailLabel, { color: theme.textMuted }]}>Ημερομηνία</Text>
                <Text style={[styles.detailValue, { color: theme.text }]}>{dateStr}</Text>
              </View>
            </View>
            <View style={styles.detailItem}>
              <Feather name="clock" size={16} color={Colors.primary} />
              <View>
                <Text style={[styles.detailLabel, { color: theme.textMuted }]}>Ώρα</Text>
                <Text style={[styles.detailValue, { color: theme.text }]}>{timeStr}</Text>
              </View>
            </View>
            <View style={styles.detailItem}>
              <Ionicons name="trophy-outline" size={16} color={Colors.primary} />
              <View>
                <Text style={[styles.detailLabel, { color: theme.textMuted }]}>Επίπεδο</Text>
                <Text style={[styles.detailValue, { color: theme.text }]}>{SKILL_LABELS[game.skillLevel] || game.skillLevel}</Text>
              </View>
            </View>
            <View style={styles.detailItem}>
              <Ionicons name="people-outline" size={16} color={Colors.primary} />
              <View>
                <Text style={[styles.detailLabel, { color: theme.textMuted }]}>Φύλο</Text>
                <Text style={[styles.detailValue, { color: theme.text }]}>{GENDER_LABELS[game.genderPreference] || game.genderPreference}</Text>
              </View>
            </View>
          </View>

          {/* Venue */}
          <View style={[styles.venueCard, { backgroundColor: theme.card }]}>
            <Feather name="map-pin" size={16} color={Colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.venueName, { color: theme.text }]}>{game.venueName}</Text>
              <Text style={[styles.venueAddress, { color: theme.textMuted }]}>{game.courtName}</Text>
            </View>
            <TouchableOpacity onPress={() => router.push(`/venue/${game.venueSlug}` as any)}>
              <Text style={{ color: Colors.primary, fontSize: 12, fontFamily: "Nunito_700Bold" }}>Δες γήπεδο →</Text>
            </TouchableOpacity>
          </View>

          {/* Price */}
          <View style={[styles.priceCard, { backgroundColor: Colors.primary }]}>
            <Text style={styles.priceBig}>€{game.pricePerPlayer?.toFixed(0)}</Text>
            <Text style={styles.priceLabel}>ανά παίκτη</Text>
            {game.description && (
              <Text style={[styles.priceNote, { color: "rgba(255,255,255,0.8)" }]}>
                Αυτόματη διαίρεση κόστους: €{(game.totalCourtCost || 0).toFixed(0)} / {game.maxPlayers} παίκτες
              </Text>
            )}
          </View>

          {/* Players List */}
          {game.players && game.players.length > 0 && (
            <View>
              <Text style={[styles.subTitle, { color: theme.text }]}>Παίκτες</Text>
              <View style={[styles.playerList, { backgroundColor: theme.card }]}>
                {game.players.map((p: any, i: number) => (
                  <View key={p.userId || i} style={[styles.playerRow, i !== 0 && { borderTopWidth: 1, borderTopColor: theme.border }]}>
                    <View style={[styles.playerAvatar, { backgroundColor: Colors.primary + "20" }]}>
                      <Text style={[styles.playerAvatarText, { color: Colors.primary }]}>
                        {p.name?.[0] || "?"}
                      </Text>
                    </View>
                    <Text style={[styles.playerName, { color: theme.text }]}>{p.name}</Text>
                    {p.isOrganizer && (
                      <View style={[styles.organizerBadge, { backgroundColor: Colors.accent + "20" }]}>
                        <Text style={{ color: Colors.accent, fontSize: 10, fontFamily: "Nunito_700Bold" }}>Διοργανωτής</Text>
                      </View>
                    )}
                  </View>
                ))}
              </View>
            </View>
          )}

          {game.description && (
            <View>
              <Text style={[styles.subTitle, { color: theme.text }]}>Σχόλια</Text>
              <Text style={[styles.description, { color: theme.textSecondary }]}>{game.description}</Text>
            </View>
          )}
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Bottom Action */}
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 12 }]}>
        {!isAuthenticated ? (
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: Colors.primary }]}
            onPress={() => router.push("/(auth)/login" as any)}
          >
            <Text style={styles.actionBtnText}>Σύνδεση για Συμμετοχή</Text>
          </TouchableOpacity>
        ) : isOrganizer ? (
          <View style={[styles.actionBtn, { backgroundColor: "#E5E7EB" }]}>
            <Text style={{ color: "#6B7280", fontSize: 15, fontFamily: "Nunito_700Bold" }}>Είσαι ο Διοργανωτής</Text>
          </View>
        ) : myStatus === "CONFIRMED" || myStatus === "WAITLIST" ? (
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: "#EF4444" }]}
            onPress={() => leaveMutation.mutate()}
            disabled={leaveMutation.isPending}
          >
            {leaveMutation.isPending ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.actionBtnText}>
                {myStatus === "WAITLIST" ? "Ακύρωση (Αναμονή)" : "Αποχώρηση από Παιχνίδι"}
              </Text>
            )}
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: isFull ? Colors.accent : Colors.primary }]}
            onPress={() => joinMutation.mutate()}
            disabled={joinMutation.isPending}
          >
            {joinMutation.isPending ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.actionBtnText}>
                {isFull ? "Είσοδος σε Λίστα Αναμονής" : "Συμμετοχή — €" + game.pricePerPlayer?.toFixed(0)}
              </Text>
            )}
          </TouchableOpacity>
        )}
      </View>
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
  heroImage: { width: "100%", height: 220, resizeMode: "cover" },
  heroPlaceholder: { width: "100%", height: 220, alignItems: "center", justifyContent: "center" },
  content: { padding: 20, gap: 14 },
  topRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  playersCard: { borderRadius: 14, padding: 16, gap: 10 },
  playersHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  playersLabel: { fontSize: 15, fontFamily: "Nunito_700Bold" },
  playersCount: { fontSize: 20, fontFamily: "Nunito_800ExtraBold" },
  dotsRow: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  playerDot: { width: 12, height: 12, borderRadius: 6 },
  minNote: { fontSize: 11, fontFamily: "Nunito_400Regular" },
  detailGrid: { borderRadius: 14, padding: 16, gap: 14 },
  detailItem: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  detailLabel: { fontSize: 11, fontFamily: "Nunito_400Regular" },
  detailValue: { fontSize: 14, fontFamily: "Nunito_700Bold" },
  venueCard: { borderRadius: 14, padding: 14, flexDirection: "row", alignItems: "center", gap: 10 },
  venueName: { fontSize: 14, fontFamily: "Nunito_700Bold" },
  venueAddress: { fontSize: 12, fontFamily: "Nunito_400Regular" },
  priceCard: { borderRadius: 16, padding: 20, alignItems: "center", gap: 4 },
  priceBig: { color: "#fff", fontSize: 36, fontFamily: "Nunito_800ExtraBold" },
  priceLabel: { color: "rgba(255,255,255,0.8)", fontSize: 14, fontFamily: "Nunito_400Regular" },
  priceNote: { fontSize: 12, fontFamily: "Nunito_400Regular", textAlign: "center" },
  subTitle: { fontSize: 18, fontFamily: "Nunito_800ExtraBold", marginBottom: 4 },
  playerList: { borderRadius: 14, overflow: "hidden" },
  playerRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12 },
  playerAvatar: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  playerAvatarText: { fontSize: 14, fontFamily: "Nunito_800ExtraBold" },
  playerName: { flex: 1, fontSize: 14, fontFamily: "Nunito_600SemiBold" },
  organizerBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  description: { fontSize: 14, fontFamily: "Nunito_400Regular", lineHeight: 22 },
  bottomBar: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    padding: 20,
  },
  actionBtn: { paddingVertical: 16, borderRadius: 14, alignItems: "center" },
  actionBtnText: { color: "#fff", fontSize: 16, fontFamily: "Nunito_800ExtraBold" },
});
