import React, { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  useColorScheme, Platform, ActivityIndicator, Alert,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Colors } from "@/constants/colors";
import { buildApiUrl } from "@/hooks/useApi";
import { useAuth } from "@/context/AuthContext";

export default function BookCourtScreen() {
  const { slug, courtId } = useLocalSearchParams<{ slug: string; courtId: string }>();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const { token } = useAuth();

  const today = new Date();
  const [selectedDate, setSelectedDate] = useState(today);
  const [selectedSlot, setSelectedSlot] = useState<any>(null);

  // Build date strings for the next 7 days
  const dates = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    return d;
  });

  const dateStr = selectedDate.toISOString().split("T")[0];

  const { data: slotsData, isLoading: slotsLoading } = useQuery({
    queryKey: ["slots", courtId, dateStr],
    queryFn: async () => {
      const res = await fetch(buildApiUrl(`/courts/${courtId}/slots?date=${dateStr}`), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      return res.json();
    },
    enabled: !!courtId,
  });

  const { data: court } = useQuery({
    queryKey: ["court", courtId],
    queryFn: async () => {
      const res = await fetch(buildApiUrl(`/courts/${courtId}`));
      return res.json();
    },
    enabled: !!courtId,
  });

  const bookMutation = useMutation({
    mutationFn: async () => {
      if (!selectedSlot) return;
      const res = await fetch(buildApiUrl("/bookings"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          courtId: parseInt(courtId),
          startTime: selectedSlot.startTime,
          endTime: selectedSlot.endTime,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Booking failed");
      return data;
    },
    onSuccess: (data) => {
      Alert.alert(
        "Κράτηση Επιτυχής! 🎉",
        `Η κράτησή σου επιβεβαιώθηκε. Κόστος: €${data.totalPrice?.toFixed(2)}`,
        [
          {
            text: "OK",
            onPress: () => {
              router.replace("/(tabs)/bookings" as any);
            },
          },
        ]
      );
    },
    onError: (err: any) => {
      Alert.alert("Σφάλμα", err.message || "Η κράτηση απέτυχε. Δοκίμασε ξανά.");
    },
  });

  const slots = slotsData?.slots || [];
  const availableSlots = slots.filter((s: any) => s.available);

  const formatDayLabel = (date: Date) => {
    const day = date.toLocaleDateString("el-GR", { weekday: "short" });
    const num = date.getDate();
    return { day, num };
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 12, backgroundColor: Colors.primary }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>Κράτηση</Text>
          <Text style={styles.headerSub}>{court?.name || "Γήπεδο"}</Text>
        </View>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Date Picker */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Επιλογή Ημερομηνίας</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dateScroll}>
            {dates.map((date, i) => {
              const { day, num } = formatDayLabel(date);
              const isSelected = date.toDateString() === selectedDate.toDateString();
              return (
                <TouchableOpacity
                  key={i}
                  style={[
                    styles.datePill,
                    { borderColor: theme.border, backgroundColor: theme.card },
                    isSelected && { backgroundColor: Colors.primary, borderColor: Colors.primary },
                  ]}
                  onPress={() => { setSelectedDate(date); setSelectedSlot(null); }}
                >
                  <Text style={[styles.dayLabel, { color: isSelected ? "rgba(255,255,255,0.8)" : theme.textMuted }]}>
                    {day}
                  </Text>
                  <Text style={[styles.dayNum, { color: isSelected ? "#fff" : theme.text }]}>{num}</Text>
                  {i === 0 && <Text style={[styles.todayLabel, { color: isSelected ? Colors.accent : Colors.accent }]}>Σήμερα</Text>}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Time Slots */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Διαθέσιμες Ώρες</Text>

          {slotsLoading ? (
            <ActivityIndicator color={Colors.primary} />
          ) : slots.length === 0 ? (
            <Text style={[styles.noSlots, { color: theme.textMuted }]}>
              Δεν υπάρχουν διαθέσιμες ώρες για αυτή την ημερομηνία
            </Text>
          ) : (
            <View style={styles.slotsGrid}>
              {slots.map((slot: any, i: number) => {
                const isSelected = selectedSlot?.startTime === slot.startTime;
                const start = new Date(slot.startTime).toLocaleTimeString("el-GR", { hour: "2-digit", minute: "2-digit" });
                const end = new Date(slot.endTime).toLocaleTimeString("el-GR", { hour: "2-digit", minute: "2-digit" });

                return (
                  <TouchableOpacity
                    key={i}
                    disabled={!slot.available}
                    style={[
                      styles.slotPill,
                      { borderColor: theme.border, backgroundColor: theme.card },
                      isSelected && { backgroundColor: Colors.primary, borderColor: Colors.primary },
                      !slot.available && { opacity: 0.4, backgroundColor: theme.background },
                    ]}
                    onPress={() => setSelectedSlot(slot)}
                  >
                    <Text style={[styles.slotTime, { color: isSelected ? "#fff" : theme.text }]}>
                      {start}
                    </Text>
                    <Text style={[styles.slotDash, { color: isSelected ? "rgba(255,255,255,0.6)" : theme.textMuted }]}>–</Text>
                    <Text style={[styles.slotTime, { color: isSelected ? "#fff" : theme.text }]}>
                      {end}
                    </Text>
                    {slot.available && (
                      <Text style={[styles.slotPrice, { color: isSelected ? Colors.accent : Colors.primary }]}>
                        €{parseFloat(slot.pricePerSlot || 0).toFixed(0)}
                      </Text>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>

        {/* Summary */}
        {selectedSlot && (
          <View style={[styles.summaryCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.summaryTitle, { color: theme.text }]}>Σύνοψη Κράτησης</Text>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: theme.textMuted }]}>Γήπεδο:</Text>
              <Text style={[styles.summaryValue, { color: theme.text }]}>{court?.name}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: theme.textMuted }]}>Ημερομηνία:</Text>
              <Text style={[styles.summaryValue, { color: theme.text }]}>
                {selectedDate.toLocaleDateString("el-GR", { weekday: "long", day: "numeric", month: "long" })}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: theme.textMuted }]}>Ώρα:</Text>
              <Text style={[styles.summaryValue, { color: theme.text }]}>
                {new Date(selectedSlot.startTime).toLocaleTimeString("el-GR", { hour: "2-digit", minute: "2-digit" })}
                {" – "}
                {new Date(selectedSlot.endTime).toLocaleTimeString("el-GR", { hour: "2-digit", minute: "2-digit" })}
              </Text>
            </View>
            <View style={[styles.divider, { backgroundColor: theme.border }]} />
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: theme.textMuted }]}>Συνολικό κόστος:</Text>
              <Text style={[styles.totalPrice, { color: Colors.primary }]}>
                €{parseFloat(selectedSlot.pricePerSlot || 0).toFixed(2)}
              </Text>
            </View>
            <Text style={[styles.feeNote, { color: theme.textMuted }]}>
              * Συμπεριλαμβάνεται χρέωση πλατφόρμας 5%
            </Text>
          </View>
        )}

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Bottom CTA */}
      {selectedSlot && (
        <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 12 }]}>
          <TouchableOpacity
            style={[styles.confirmBtn, { backgroundColor: Colors.primary }, bookMutation.isPending && styles.btnDisabled]}
            onPress={() => bookMutation.mutate()}
            disabled={bookMutation.isPending}
          >
            {bookMutation.isPending ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.confirmBtnText}>Επιβεβαίωση Κράτησης</Text>
            )}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center", gap: 14,
    paddingHorizontal: 20, paddingBottom: 20,
  },
  headerInfo: { flex: 1 },
  headerTitle: { color: "#fff", fontSize: 20, fontFamily: "Nunito_800ExtraBold" },
  headerSub: { color: "rgba(255,255,255,0.75)", fontSize: 13, fontFamily: "Nunito_400Regular" },
  section: { padding: 20, gap: 14 },
  sectionTitle: { fontSize: 18, fontFamily: "Nunito_800ExtraBold" },
  dateScroll: { marginHorizontal: -20, paddingHorizontal: 20 },
  datePill: {
    width: 60, paddingVertical: 10, borderRadius: 12, borderWidth: 1,
    alignItems: "center", marginRight: 10, gap: 2,
  },
  dayLabel: { fontSize: 11, fontFamily: "Nunito_600SemiBold" },
  dayNum: { fontSize: 20, fontFamily: "Nunito_800ExtraBold" },
  todayLabel: { fontSize: 9, fontFamily: "Nunito_700Bold" },
  noSlots: { fontSize: 14, fontFamily: "Nunito_400Regular", textAlign: "center", paddingVertical: 20 },
  slotsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  slotPill: {
    flexDirection: "row", alignItems: "center", gap: 4,
    paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10, borderWidth: 1,
    minWidth: "45%",
  },
  slotTime: { fontSize: 14, fontFamily: "Nunito_700Bold" },
  slotDash: { fontSize: 12 },
  slotPrice: { fontSize: 13, fontFamily: "Nunito_800ExtraBold", marginLeft: "auto" },
  summaryCard: {
    margin: 20, borderRadius: 16, borderWidth: 1, padding: 16, gap: 10,
  },
  summaryTitle: { fontSize: 16, fontFamily: "Nunito_800ExtraBold" },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  summaryLabel: { fontSize: 13, fontFamily: "Nunito_400Regular" },
  summaryValue: { fontSize: 13, fontFamily: "Nunito_600SemiBold", textAlign: "right", flex: 1, marginLeft: 12 },
  divider: { height: 1 },
  totalPrice: { fontSize: 22, fontFamily: "Nunito_800ExtraBold" },
  feeNote: { fontSize: 11, fontFamily: "Nunito_400Regular" },
  bottomBar: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    padding: 20, backgroundColor: "transparent",
  },
  confirmBtn: {
    paddingVertical: 16, borderRadius: 14, alignItems: "center",
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6,
  },
  btnDisabled: { opacity: 0.6 },
  confirmBtnText: { color: "#fff", fontSize: 16, fontFamily: "Nunito_800ExtraBold" },
});
