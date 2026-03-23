import React, { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput,
  useColorScheme, Platform, ActivityIndicator, Alert,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Colors } from "@/constants/colors";
import { buildApiUrl } from "@/hooks/useApi";
import { useAuth } from "@/context/AuthContext";
import { SportBadge } from "@/components/ui/SportBadge";

const SPORTS = ["FOOTBALL_5X5", "FOOTBALL_7X7", "FOOTBALL_11X11", "TENNIS", "PADEL", "BASKETBALL"];
const SKILL_LEVELS = [
  { key: "ANY", label: "Όλα τα επίπεδα" },
  { key: "BEGINNER", label: "Αρχάριοι" },
  { key: "INTERMEDIATE", label: "Μεσαίοι" },
  { key: "ADVANCED", label: "Προχωρημένοι" },
];
const GENDERS = [
  { key: "MIXED", label: "Μεικτό" },
  { key: "MALE_ONLY", label: "Ανδρών" },
  { key: "FEMALE_ONLY", label: "Γυναικών" },
];

export default function CreateGameScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const { token } = useAuth();
  const queryClient = useQueryClient();

  const [sport, setSport] = useState("FOOTBALL_5X5");
  const [selectedVenueId, setSelectedVenueId] = useState<number | null>(null);
  const [selectedCourtId, setSelectedCourtId] = useState<number | null>(null);
  const [dateStr, setDateStr] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split("T")[0];
  });
  const [startTime, setStartTime] = useState("18:00");
  const [maxPlayers, setMaxPlayers] = useState("10");
  const [minPlayers, setMinPlayers] = useState("6");
  const [skillLevel, setSkillLevel] = useState("ANY");
  const [genderPref, setGenderPref] = useState("MIXED");
  const [description, setDescription] = useState("");

  const { data: venuesData } = useQuery({
    queryKey: ["venues-for-game", sport],
    queryFn: async () => {
      const res = await fetch(buildApiUrl(`/venues?sport=${sport}&limit=10`));
      return res.json();
    },
  });

  const { data: courtsData } = useQuery({
    queryKey: ["courts-for-venue", selectedVenueId],
    queryFn: async () => {
      if (!selectedVenueId) return null;
      const venues = venuesData?.venues || [];
      const venue = venues.find((v: any) => v.id === selectedVenueId);
      if (!venue) return null;
      const res = await fetch(buildApiUrl(`/venues/${venue.slug}`));
      return res.json();
    },
    enabled: !!selectedVenueId,
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!selectedCourtId) throw new Error("Επίλεξε γήπεδο");
      const startISO = new Date(`${dateStr}T${startTime}:00.000Z`).toISOString();
      const res = await fetch(buildApiUrl("/games"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          courtId: selectedCourtId,
          sport,
          startTime: startISO,
          maxPlayers: parseInt(maxPlayers),
          minPlayers: parseInt(minPlayers),
          skillLevel,
          genderPreference: genderPref,
          description: description || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Σφάλμα δημιουργίας");
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["open-games"] });
      Alert.alert("Επιτυχία! 🎉", "Το παιχνίδι δημιουργήθηκε!", [
        { text: "OK", onPress: () => router.replace(`/game/${data.id}` as any) },
      ]);
    },
    onError: (err: any) => Alert.alert("Σφάλμα", err.message),
  });

  const venues = venuesData?.venues || [];

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 12, backgroundColor: Colors.primary }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Νέο Παιχνίδι</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Sport */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: theme.text }]}>Άθλημα</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {SPORTS.map((s) => (
              <TouchableOpacity
                key={s}
                style={[styles.optionPill, sport === s && { borderColor: Colors.primary }]}
                onPress={() => { setSport(s); setSelectedVenueId(null); setSelectedCourtId(null); }}
              >
                <SportBadge sport={s} short size="sm" />
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Venue */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: theme.text }]}>Γήπεδο</Text>
          {venues.length === 0 ? (
            <Text style={[styles.hint, { color: theme.textMuted }]}>Δεν βρέθηκαν γήπεδα για αυτό το άθλημα</Text>
          ) : (
            venues.map((v: any) => (
              <TouchableOpacity
                key={v.id}
                style={[
                  styles.venueOption,
                  { backgroundColor: theme.card, borderColor: selectedVenueId === v.id ? Colors.primary : theme.border },
                ]}
                onPress={() => { setSelectedVenueId(v.id); setSelectedCourtId(null); }}
              >
                <Text style={[styles.venueName, { color: theme.text }]}>{v.name}</Text>
                <Text style={[styles.venueAddr, { color: theme.textMuted }]}>{v.address}</Text>
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* Court */}
        {selectedVenueId && courtsData?.courts && (
          <View style={styles.section}>
            <Text style={[styles.label, { color: theme.text }]}>Επιλογή Γηπέδου</Text>
            {courtsData.courts.filter((c: any) => c.sport === sport).map((court: any) => (
              <TouchableOpacity
                key={court.id}
                style={[
                  styles.venueOption,
                  { backgroundColor: theme.card, borderColor: selectedCourtId === court.id ? Colors.primary : theme.border },
                ]}
                onPress={() => setSelectedCourtId(court.id)}
              >
                <Text style={[styles.venueName, { color: theme.text }]}>{court.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Date & Time */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: theme.text }]}>Ημερομηνία & Ώρα</Text>
          <View style={styles.row}>
            <View style={[styles.inputGroup, { borderColor: theme.border, backgroundColor: theme.card, flex: 2 }]}>
              <Feather name="calendar" size={16} color={theme.textMuted} />
              <TextInput
                style={[styles.input, { color: theme.text }]}
                value={dateStr}
                onChangeText={setDateStr}
                placeholder="2026-03-22"
                placeholderTextColor={theme.textMuted}
              />
            </View>
            <View style={[styles.inputGroup, { borderColor: theme.border, backgroundColor: theme.card, flex: 1 }]}>
              <Feather name="clock" size={16} color={theme.textMuted} />
              <TextInput
                style={[styles.input, { color: theme.text }]}
                value={startTime}
                onChangeText={setStartTime}
                placeholder="18:00"
                placeholderTextColor={theme.textMuted}
              />
            </View>
          </View>
        </View>

        {/* Players */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: theme.text }]}>Αριθμός Παικτών</Text>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.subLabel, { color: theme.textMuted }]}>Ελάχιστοι</Text>
              <View style={[styles.inputGroup, { borderColor: theme.border, backgroundColor: theme.card }]}>
                <TextInput
                  style={[styles.input, { color: theme.text }]}
                  value={minPlayers}
                  onChangeText={setMinPlayers}
                  keyboardType="number-pad"
                />
              </View>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.subLabel, { color: theme.textMuted }]}>Μέγιστοι</Text>
              <View style={[styles.inputGroup, { borderColor: theme.border, backgroundColor: theme.card }]}>
                <TextInput
                  style={[styles.input, { color: theme.text }]}
                  value={maxPlayers}
                  onChangeText={setMaxPlayers}
                  keyboardType="number-pad"
                />
              </View>
            </View>
          </View>
        </View>

        {/* Skill Level */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: theme.text }]}>Επίπεδο</Text>
          <View style={styles.optionRow}>
            {SKILL_LEVELS.map((s) => (
              <TouchableOpacity
                key={s.key}
                style={[
                  styles.optionBtn,
                  { borderColor: theme.border, backgroundColor: theme.card },
                  skillLevel === s.key && { borderColor: Colors.primary, backgroundColor: Colors.primary + "10" },
                ]}
                onPress={() => setSkillLevel(s.key)}
              >
                <Text style={[styles.optionText, { color: skillLevel === s.key ? Colors.primary : theme.textSecondary }]}>
                  {s.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Gender */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: theme.text }]}>Φύλο</Text>
          <View style={styles.optionRow}>
            {GENDERS.map((g) => (
              <TouchableOpacity
                key={g.key}
                style={[
                  styles.optionBtn,
                  { borderColor: theme.border, backgroundColor: theme.card },
                  genderPref === g.key && { borderColor: Colors.primary, backgroundColor: Colors.primary + "10" },
                ]}
                onPress={() => setGenderPref(g.key)}
              >
                <Text style={[styles.optionText, { color: genderPref === g.key ? Colors.primary : theme.textSecondary }]}>
                  {g.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Description */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: theme.text }]}>Σχόλια (προαιρετικό)</Text>
          <TextInput
            style={[styles.textarea, { borderColor: theme.border, backgroundColor: theme.card, color: theme.text }]}
            value={description}
            onChangeText={setDescription}
            placeholder="Πρόσθεσε πληροφορίες για το παιχνίδι..."
            placeholderTextColor={theme.textMuted}
            multiline
            numberOfLines={3}
          />
        </View>

        <TouchableOpacity
          style={[styles.createBtn, { backgroundColor: Colors.primary }, createMutation.isPending && { opacity: 0.6 }]}
          onPress={() => createMutation.mutate()}
          disabled={createMutation.isPending}
        >
          {createMutation.isPending ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.createBtnText}>Δημιουργία Παιχνιδιού</Text>
          )}
        </TouchableOpacity>

        <View style={{ height: 60 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center", gap: 14,
    paddingHorizontal: 20, paddingBottom: 20,
  },
  headerTitle: { flex: 1, textAlign: "center", color: "#fff", fontSize: 20, fontFamily: "Nunito_800ExtraBold" },
  content: { padding: 20, gap: 4 },
  section: { gap: 10, marginBottom: 16 },
  label: { fontSize: 16, fontFamily: "Nunito_800ExtraBold" },
  subLabel: { fontSize: 12, fontFamily: "Nunito_400Regular", marginBottom: 4 },
  hint: { fontSize: 13, fontFamily: "Nunito_400Regular" },
  optionPill: { borderWidth: 2, borderRadius: 10, padding: 6, marginRight: 8, borderColor: "transparent" },
  venueOption: { borderWidth: 1.5, borderRadius: 12, padding: 12, gap: 3 },
  venueName: { fontSize: 14, fontFamily: "Nunito_700Bold" },
  venueAddr: { fontSize: 12, fontFamily: "Nunito_400Regular" },
  row: { flexDirection: "row", gap: 10 },
  inputGroup: {
    flexDirection: "row", alignItems: "center", gap: 8,
    borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12,
  },
  input: { flex: 1, fontSize: 14, fontFamily: "Nunito_400Regular" },
  optionRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  optionBtn: { borderWidth: 1.5, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
  optionText: { fontSize: 13, fontFamily: "Nunito_600SemiBold" },
  textarea: {
    borderWidth: 1, borderRadius: 12, padding: 14,
    fontSize: 14, fontFamily: "Nunito_400Regular",
    minHeight: 80, textAlignVertical: "top",
  },
  createBtn: { paddingVertical: 16, borderRadius: 14, alignItems: "center", marginTop: 8 },
  createBtnText: { color: "#fff", fontSize: 16, fontFamily: "Nunito_800ExtraBold" },
});
