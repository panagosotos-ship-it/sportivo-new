import React from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Image,
  useColorScheme, ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Colors } from "@/constants/colors";
import { buildApiUrl } from "@/hooks/useApi";
import { useAuth } from "@/context/AuthContext";
import { SportBadge } from "@/components/ui/SportBadge";

const STATUS_COLORS: Record<string, string> = {
  CONFIRMED: "#22C55E",
  PENDING: "#F59E0B",
  CANCELLED: "#EF4444",
  COMPLETED: "#6B7280",
  EXPIRED: "#9CA3AF",
};

const STATUS_LABELS: Record<string, string> = {
  CONFIRMED: "Επιβεβαιωμένη",
  PENDING: "Εκκρεμής",
  CANCELLED: "Ακυρωμένη",
  COMPLETED: "Ολοκληρωμένη",
  EXPIRED: "Έληξε",
};

export default function BookingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const { token } = useAuth();
  const queryClient = useQueryClient();

  const { data: booking, isLoading } = useQuery({
    queryKey: ["booking", id],
    queryFn: async () => {
      const res = await fetch(buildApiUrl(`/bookings/${id}`), {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.json();
    },
    enabled: !!id,
  });

  const cancelMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(buildApiUrl(`/bookings/${id}/cancel`), {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["booking", id] });
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
    },
  });

  if (isLoading) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (!booking || booking.error) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: theme.background }]}>
        <Text style={{ color: theme.text }}>Η κράτηση δεν βρέθηκε</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={{ color: Colors.primary, marginTop: 12 }}>← Πίσω</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const start = new Date(booking.startTime);
  const end = new Date(booking.endTime);
  const dateStr = start.toLocaleDateString("el-GR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const timeStr = `${start.toLocaleTimeString("el-GR", { hour: "2-digit", minute: "2-digit" })} – ${end.toLocaleTimeString("el-GR", { hour: "2-digit", minute: "2-digit" })}`;
  const statusColor = STATUS_COLORS[booking.status] || "#9CA3AF";

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 12, backgroundColor: Colors.primary }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Κράτηση</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Status Banner */}
        <View style={[styles.statusBanner, { backgroundColor: statusColor + "15" }]}>
          <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
          <Text style={[styles.statusText, { color: statusColor }]}>
            {STATUS_LABELS[booking.status] || booking.status}
          </Text>
        </View>

        {/* Venue Card */}
        <View style={[styles.card, { backgroundColor: theme.card }]}>
          {booking.venueImage && (
            <Image source={{ uri: booking.venueImage }} style={styles.venueImage} />
          )}
          <View style={styles.cardBody}>
            <Text style={[styles.venueName, { color: theme.text }]}>{booking.venueName}</Text>
            <Text style={[styles.courtName, { color: theme.textSecondary }]}>{booking.courtName}</Text>
            <SportBadge sport={booking.sport} short size="sm" />
          </View>
        </View>

        {/* Details */}
        <View style={[styles.card, { backgroundColor: theme.card, gap: 14 }]}>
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
          <View style={styles.detailRow}>
            <Feather name="credit-card" size={18} color={Colors.primary} />
            <View>
              <Text style={[styles.detailLabel, { color: theme.textMuted }]}>Συνολικό κόστος</Text>
              <Text style={[styles.priceValue, { color: Colors.primary }]}>€{parseFloat(booking.totalPrice || 0).toFixed(2)}</Text>
            </View>
          </View>
        </View>

        {/* Actions */}
        {booking.status === "CONFIRMED" && (
          <TouchableOpacity
            style={[styles.cancelBtn, { borderColor: "#EF4444" }]}
            onPress={() => cancelMutation.mutate()}
            disabled={cancelMutation.isPending}
          >
            {cancelMutation.isPending ? (
              <ActivityIndicator color="#EF4444" />
            ) : (
              <Text style={styles.cancelBtnText}>Ακύρωση Κράτησης</Text>
            )}
          </TouchableOpacity>
        )}

        {(booking.status === "CONFIRMED" || booking.status === "COMPLETED") &&
          new Date(booking.startTime) < new Date() && (
          <TouchableOpacity
            style={[styles.matchBtn, { backgroundColor: Colors.accent }]}
            onPress={() => router.push(`/match/new?bookingId=${booking.id}` as any)}
          >
            <Feather name="activity" size={18} color="#fff" />
            <Text style={styles.matchBtnText}>Αρχείο Αγώνα</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[styles.venueBtn, { backgroundColor: Colors.primary }]}
          onPress={() => router.push(`/venue/${booking.venueSlug}` as any)}
        >
          <Text style={styles.venueBtnText}>Δες το Γήπεδο</Text>
        </TouchableOpacity>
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
  headerTitle: { flex: 1, textAlign: "center", color: "#fff", fontSize: 20, fontFamily: "Nunito_800ExtraBold" },
  content: { padding: 20, gap: 14 },
  statusBanner: {
    flexDirection: "row", alignItems: "center", gap: 10,
    padding: 14, borderRadius: 12,
  },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  statusText: { fontSize: 15, fontFamily: "Nunito_700Bold" },
  card: { borderRadius: 16, overflow: "hidden", shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2, padding: 16 },
  venueImage: { width: "100%", height: 160, borderRadius: 12, marginBottom: 12 },
  cardBody: { gap: 6 },
  venueName: { fontSize: 18, fontFamily: "Nunito_800ExtraBold" },
  courtName: { fontSize: 13, fontFamily: "Nunito_400Regular" },
  detailRow: { flexDirection: "row", alignItems: "flex-start", gap: 14 },
  detailLabel: { fontSize: 12, fontFamily: "Nunito_400Regular" },
  detailValue: { fontSize: 14, fontFamily: "Nunito_700Bold", marginTop: 2 },
  priceValue: { fontSize: 22, fontFamily: "Nunito_800ExtraBold", marginTop: 2 },
  cancelBtn: { borderWidth: 2, borderRadius: 12, padding: 14, alignItems: "center" },
  cancelBtnText: { color: "#EF4444", fontSize: 15, fontFamily: "Nunito_700Bold" },
  matchBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, padding: 14, borderRadius: 12 },
  matchBtnText: { color: "#fff", fontSize: 15, fontFamily: "Nunito_700Bold" },
  venueBtn: { padding: 14, borderRadius: 12, alignItems: "center" },
  venueBtnText: { color: "#fff", fontSize: 15, fontFamily: "Nunito_700Bold" },
});
