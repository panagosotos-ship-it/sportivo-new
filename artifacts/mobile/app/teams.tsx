import React, { useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  useColorScheme, Platform, ActivityIndicator, Modal, TextInput, Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Colors } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { buildApiUrl } from "@/hooks/useApi";
import { SportBadge } from "@/components/ui/SportBadge";
import * as Haptics from "expo-haptics";

const SPORTS = ["", "FOOTBALL_5X5", "FOOTBALL_7X7", "PADEL", "TENNIS", "BASKETBALL"];

const SPORT_LABELS: Record<string, string> = {
  "": "Όλα",
  FOOTBALL_5X5: "5x5",
  FOOTBALL_7X7: "7x7",
  PADEL: "Padel",
  TENNIS: "Tennis",
  BASKETBALL: "Basket",
};

const SPORT_OPTIONS = [
  { value: "FOOTBALL_5X5", label: "Ποδόσφαιρο 5x5" },
  { value: "FOOTBALL_7X7", label: "Ποδόσφαιρο 7x7" },
  { value: "PADEL", label: "Padel" },
  { value: "TENNIS", label: "Tennis" },
  { value: "BASKETBALL", label: "Basketball" },
];

export default function TeamsScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const { token, isAuthenticated } = useAuth();
  const { t } = useLanguage();
  const queryClient = useQueryClient();

  const [selectedSport, setSelectedSport] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newSport, setNewSport] = useState("FOOTBALL_5X5");
  const [newDesc, setNewDesc] = useState("");

  const { data: teamsData, isLoading } = useQuery({
    queryKey: ["teams", selectedSport],
    queryFn: async () => {
      const params = selectedSport ? `?sport=${selectedSport}` : "";
      const res = await fetch(buildApiUrl(`/teams${params}`), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      return res.json();
    },
    staleTime: 30000,
  });

  const teams: any[] = teamsData?.teams || [];

  const joinMutation = useMutation({
    mutationFn: async (teamId: number) => {
      const res = await fetch(buildApiUrl(`/teams/${teamId}/join`), {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error((await res.json()).error);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teams"] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
    onError: (err: Error) => Alert.alert("Σφάλμα", err.message),
  });

  const leaveMutation = useMutation({
    mutationFn: async (teamId: number) => {
      const res = await fetch(buildApiUrl(`/teams/${teamId}/leave`), {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error((await res.json()).error);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teams"] });
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    },
    onError: (err: Error) => Alert.alert("Σφάλμα", err.message),
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(buildApiUrl("/teams"), {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName, sport: newSport, description: newDesc }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teams"] });
      setShowCreate(false);
      setNewName("");
      setNewDesc("");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
    onError: (err: Error) => Alert.alert("Σφάλμα", err.message),
  });

  const handleCreate = () => {
    if (!newName.trim()) { Alert.alert("Σφάλμα", "Εισήγαγε όνομα ομάδας"); return; }
    createMutation.mutate();
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 12, backgroundColor: Colors.primary }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={22} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Ομάδες</Text>
        {isAuthenticated && (
          <TouchableOpacity style={styles.createBtn} onPress={() => setShowCreate(true)}>
            <Feather name="plus" size={22} color={Colors.accent} />
          </TouchableOpacity>
        )}
        {!isAuthenticated && <View style={{ width: 36 }} />}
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

      {/* Teams list */}
      {isLoading ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : teams.length === 0 ? (
        <View style={styles.emptyState}>
          <Feather name="users" size={48} color={theme.textMuted} />
          <Text style={[styles.emptyTitle, { color: theme.text }]}>Δεν υπάρχουν ομάδες</Text>
          <Text style={[styles.emptySubtitle, { color: theme.textMuted }]}>
            {isAuthenticated ? "Δημιούργησε την πρώτη ομάδα!" : "Συνδέσου για να δημιουργήσεις ομάδα"}
          </Text>
          {isAuthenticated && (
            <TouchableOpacity
              style={[styles.createEmptyBtn, { backgroundColor: Colors.primary }]}
              onPress={() => setShowCreate(true)}
            >
              <Feather name="plus" size={16} color="#fff" />
              <Text style={styles.createEmptyBtnText}>Νέα Ομάδα</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
          {teams.map((team: any) => (
            <TeamCard
              key={team.id}
              team={team}
              theme={theme}
              isAuthenticated={isAuthenticated}
              onJoin={() => joinMutation.mutate(team.id)}
              onLeave={() => {
                Alert.alert("Αποχώρηση", `Θέλεις να αποχωρήσεις από την ομάδα "${team.name}";`, [
                  { text: "Άκυρο", style: "cancel" },
                  { text: "Αποχώρηση", style: "destructive", onPress: () => leaveMutation.mutate(team.id) },
                ]);
              }}
              isJoining={joinMutation.isPending}
              isLeaving={leaveMutation.isPending}
            />
          ))}
          <View style={{ height: 100 }} />
        </ScrollView>
      )}

      {/* Create Team Modal */}
      <Modal visible={showCreate} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: theme.background }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Νέα Ομάδα</Text>
              <TouchableOpacity onPress={() => setShowCreate(false)}>
                <Feather name="x" size={22} color={theme.textMuted} />
              </TouchableOpacity>
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>ΟΝΟΜΑ ΟΜΑΔΑΣ</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
                value={newName}
                onChangeText={setNewName}
                placeholder="π.χ. Athens Warriors"
                placeholderTextColor={theme.textMuted}
                maxLength={40}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>ΑΘΛΗΜΑ</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sportPicker}>
                {SPORT_OPTIONS.map((s) => (
                  <TouchableOpacity
                    key={s.value}
                    style={[
                      styles.sportChip,
                      { borderColor: theme.border },
                      newSport === s.value && { backgroundColor: Colors.primary, borderColor: Colors.primary },
                    ]}
                    onPress={() => setNewSport(s.value)}
                  >
                    <Text style={[styles.sportChipLabel, { color: newSport === s.value ? "#fff" : theme.text }]}>
                      {s.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>ΠΕΡΙΓΡΑΦΗ (προαιρετικό)</Text>
              <TextInput
                style={[styles.input, styles.inputMulti, { backgroundColor: theme.card, color: theme.text, borderColor: theme.border }]}
                value={newDesc}
                onChangeText={setNewDesc}
                placeholder="Λίγα λόγια για την ομάδα σου..."
                placeholderTextColor={theme.textMuted}
                multiline
                numberOfLines={3}
                maxLength={200}
              />
            </View>

            <TouchableOpacity
              style={[styles.submitBtn, { backgroundColor: Colors.primary }]}
              onPress={handleCreate}
              disabled={createMutation.isPending}
            >
              {createMutation.isPending ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.submitBtnText}>Δημιουργία Ομάδας</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function TeamCard({
  team, theme, isAuthenticated, onJoin, onLeave, isJoining, isLeaving,
}: {
  team: any; theme: any; isAuthenticated: boolean;
  onJoin: () => void; onLeave: () => void;
  isJoining: boolean; isLeaving: boolean;
}) {
  return (
    <View style={[styles.teamCard, { backgroundColor: theme.card }]}>
      <View style={[styles.teamAvatar, { backgroundColor: Colors.primary + "20" }]}>
        <Text style={[styles.teamInitials, { color: Colors.primary }]}>
          {(team.name || "?").split(" ").map((w: string) => w[0]).join("").slice(0, 2).toUpperCase()}
        </Text>
      </View>

      <View style={styles.teamInfo}>
        <View style={styles.teamNameRow}>
          <Text style={[styles.teamName, { color: theme.text }]} numberOfLines={1}>
            {team.name}
          </Text>
          {team.myRole === "OWNER" && (
            <View style={[styles.ownerBadge, { backgroundColor: Colors.accent + "20" }]}>
              <Text style={[styles.ownerText, { color: Colors.accent }]}>Αρχηγός</Text>
            </View>
          )}
          {team.myRole === "MEMBER" && (
            <View style={[styles.memberBadge, { backgroundColor: Colors.primary + "20" }]}>
              <Text style={[styles.memberText, { color: Colors.primary }]}>Μέλος</Text>
            </View>
          )}
        </View>

        <View style={styles.teamMeta}>
          <SportBadge sport={team.sport} short size="sm" />
          <View style={styles.metaItem}>
            <Feather name="users" size={11} color={theme.textMuted} />
            <Text style={[styles.metaText, { color: theme.textMuted }]}>{team.memberCount} μέλη</Text>
          </View>
          {team.points > 0 && (
            <View style={styles.metaItem}>
              <Feather name="zap" size={11} color={Colors.accent} />
              <Text style={[styles.metaText, { color: Colors.accent }]}>{team.points} pts</Text>
            </View>
          )}
        </View>

        {team.description ? (
          <Text style={[styles.teamDesc, { color: theme.textMuted }]} numberOfLines={2}>
            {team.description}
          </Text>
        ) : null}
      </View>

      {isAuthenticated && (
        <View style={styles.teamAction}>
          {team.isMember ? (
            team.myRole !== "OWNER" ? (
              <TouchableOpacity
                style={[styles.leaveBtn, { borderColor: theme.border }]}
                onPress={onLeave}
                disabled={isLeaving}
              >
                <Text style={[styles.leaveBtnText, { color: theme.textSecondary }]}>Αποχ.</Text>
              </TouchableOpacity>
            ) : null
          ) : (
            <TouchableOpacity
              style={[styles.joinBtn, { backgroundColor: Colors.primary }]}
              onPress={onJoin}
              disabled={isJoining}
            >
              {isJoining ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.joinBtnText}>Εντάξου</Text>
              )}
            </TouchableOpacity>
          )}
        </View>
      )}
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
  createBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  filterBar: { borderBottomWidth: 1 },
  filterContent: { paddingHorizontal: 16, paddingVertical: 10, gap: 8, flexDirection: "row" },
  filterChip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, borderWidth: 1 },
  filterLabel: { fontSize: 13, fontFamily: "Nunito_600SemiBold" },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyState: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, paddingHorizontal: 40 },
  emptyTitle: { fontSize: 20, fontFamily: "Nunito_800ExtraBold", textAlign: "center" },
  emptySubtitle: { fontSize: 14, fontFamily: "Nunito_400Regular", textAlign: "center" },
  createEmptyBtn: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12, marginTop: 8 },
  createEmptyBtnText: { color: "#fff", fontSize: 15, fontFamily: "Nunito_700Bold" },
  list: { padding: 16, gap: 12 },
  teamCard: {
    flexDirection: "row", alignItems: "flex-start", gap: 12, padding: 16,
    borderRadius: 16, shadowColor: "#000", shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06, shadowRadius: 6, elevation: 1,
  },
  teamAvatar: {
    width: 52, height: 52, borderRadius: 14, alignItems: "center", justifyContent: "center",
    flexShrink: 0,
  },
  teamInitials: { fontSize: 20, fontFamily: "Nunito_800ExtraBold" },
  teamInfo: { flex: 1, gap: 6 },
  teamNameRow: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" },
  teamName: { fontSize: 16, fontFamily: "Nunito_700Bold" },
  ownerBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  ownerText: { fontSize: 11, fontFamily: "Nunito_700Bold" },
  memberBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  memberText: { fontSize: 11, fontFamily: "Nunito_700Bold" },
  teamMeta: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaText: { fontSize: 12, fontFamily: "Nunito_600SemiBold" },
  teamDesc: { fontSize: 13, fontFamily: "Nunito_400Regular", lineHeight: 18 },
  teamAction: { flexShrink: 0, paddingTop: 2 },
  joinBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, minWidth: 80, alignItems: "center" },
  joinBtnText: { color: "#fff", fontSize: 13, fontFamily: "Nunito_700Bold" },
  leaveBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, minWidth: 60, alignItems: "center" },
  leaveBtnText: { fontSize: 12, fontFamily: "Nunito_600SemiBold" },
  // Modal
  modalOverlay: {
    flex: 1, backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalCard: {
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 24, gap: 20,
    paddingBottom: 40,
  },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  modalTitle: { fontSize: 20, fontFamily: "Nunito_800ExtraBold" },
  formGroup: { gap: 8 },
  fieldLabel: { fontSize: 11, fontFamily: "Nunito_700Bold", letterSpacing: 1 },
  input: {
    borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 15, fontFamily: "Nunito_400Regular",
  },
  inputMulti: { height: 80, textAlignVertical: "top" },
  sportPicker: { gap: 8, flexDirection: "row" },
  sportChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  sportChipLabel: { fontSize: 13, fontFamily: "Nunito_600SemiBold" },
  submitBtn: { paddingVertical: 16, borderRadius: 14, alignItems: "center", marginTop: 4 },
  submitBtnText: { color: "#fff", fontSize: 16, fontFamily: "Nunito_700Bold" },
});
