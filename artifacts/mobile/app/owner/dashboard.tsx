import React from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, useColorScheme, ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { Colors } from "@/constants/colors";
import { buildApiUrl } from "@/hooks/useApi";
import { useAuth } from "@/context/AuthContext";
import { SportBadge } from "@/components/ui/SportBadge";

const STATUS_COLORS: Record<string, string> = {
  CONFIRMED: "#22C55E", PENDING: "#F59E0B", CANCELLED: "#EF4444", COMPLETED: "#6B7280",
};

export default function OwnerDashboard() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const { token } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ["owner-dashboard"],
    queryFn: async () => {
      const res = await fetch(buildApiUrl("/owner/dashboard"), {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.json();
    },
  });

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 12, backgroundColor: Colors.primary }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Dashboard</Text>
        <TouchableOpacity onPress={() => router.push("/owner/venues" as any)}>
          <Feather name="settings" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* Stats Grid */}
          <View style={styles.statsGrid}>
            {[
              { label: "Γήπεδα", value: data?.totalVenues || 0, icon: "home", color: Colors.primary },
              { label: "Χώροι", value: data?.totalCourts || 0, icon: "grid", color: "#2563EB" },
              { label: "Κρατήσεις/μήνα", value: data?.bookingsThisMonth || 0, icon: "calendar", color: "#7C3AED" },
              { label: "Έσοδα/μήνα", value: `€${(data?.revenueThisMonth || 0).toFixed(0)}`, icon: "dollar-sign", color: "#16A34A" },
            ].map((stat) => (
              <View key={stat.label} style={[styles.statCard, { backgroundColor: theme.card }]}>
                <View style={[styles.statIcon, { backgroundColor: stat.color + "15" }]}>
                  <Feather name={stat.icon as any} size={20} color={stat.color} />
                </View>
                <Text style={[styles.statValue, { color: theme.text }]}>{stat.value}</Text>
                <Text style={[styles.statLabel, { color: theme.textMuted }]}>{stat.label}</Text>
              </View>
            ))}
          </View>

          {/* Rating */}
          <View style={[styles.ratingCard, { backgroundColor: Colors.primary }]}>
            <View style={styles.ratingLeft}>
              <Text style={styles.ratingValue}>{(data?.avgRating || 0).toFixed(1)} ⭐</Text>
              <Text style={styles.ratingLabel}>Μέση βαθμολογία</Text>
            </View>
            <TouchableOpacity
              style={[styles.manageBtn, { backgroundColor: Colors.accent }]}
              onPress={() => router.push("/owner/venues" as any)}
            >
              <Text style={styles.manageBtnText}>Διαχείριση Γηπέδων</Text>
            </TouchableOpacity>
          </View>

          {/* Recent Bookings */}
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Πρόσφατες Κρατήσεις</Text>
          {(data?.recentBookings || []).length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: theme.card }]}>
              <Feather name="calendar" size={36} color={theme.textMuted} />
              <Text style={[styles.emptyText, { color: theme.textMuted }]}>Δεν υπάρχουν κρατήσεις ακόμα</Text>
            </View>
          ) : (
            (data?.recentBookings || []).map((b: any) => (
              <View key={b.id} style={[styles.bookingCard, { backgroundColor: theme.card }]}>
                <View style={styles.bookingTop}>
                  <View>
                    <Text style={[styles.bookingVenue, { color: theme.text }]}>{b.venueName}</Text>
                    <Text style={[styles.bookingCourt, { color: theme.textMuted }]}>{b.courtName}</Text>
                  </View>
                  <View style={[styles.bookingStatus, { backgroundColor: (STATUS_COLORS[b.status] || "#9CA3AF") + "20" }]}>
                    <Text style={{ color: STATUS_COLORS[b.status] || "#9CA3AF", fontSize: 11, fontFamily: "Nunito_700Bold" }}>
                      {b.status}
                    </Text>
                  </View>
                </View>
                <View style={styles.bookingBottom}>
                  <Text style={[styles.bookingDate, { color: theme.textSecondary }]}>
                    {new Date(b.startTime).toLocaleDateString("el-GR", { day: "numeric", month: "short" })}
                    {" "}
                    {new Date(b.startTime).toLocaleTimeString("el-GR", { hour: "2-digit", minute: "2-digit" })}
                  </Text>
                  <Text style={[styles.bookingPrice, { color: Colors.primary }]}>
                    €{b.totalPrice?.toFixed(2)}
                  </Text>
                </View>
              </View>
            ))
          )}

          <View style={{ height: 100 }} />
        </ScrollView>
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
  headerTitle: { flex: 1, textAlign: "center", color: "#fff", fontSize: 20, fontFamily: "Nunito_800ExtraBold" },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { padding: 20, gap: 14 },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  statCard: {
    width: "47%", borderRadius: 14, padding: 16, gap: 8,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  statIcon: { width: 40, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  statValue: { fontSize: 24, fontFamily: "Nunito_800ExtraBold" },
  statLabel: { fontSize: 12, fontFamily: "Nunito_400Regular" },
  ratingCard: {
    borderRadius: 16, padding: 20,
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
  },
  ratingLeft: { gap: 4 },
  ratingValue: { color: "#fff", fontSize: 28, fontFamily: "Nunito_800ExtraBold" },
  ratingLabel: { color: "rgba(255,255,255,0.75)", fontSize: 12, fontFamily: "Nunito_400Regular" },
  manageBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10 },
  manageBtnText: { color: "#fff", fontSize: 13, fontFamily: "Nunito_700Bold" },
  sectionTitle: { fontSize: 18, fontFamily: "Nunito_800ExtraBold" },
  emptyCard: { borderRadius: 14, padding: 24, alignItems: "center", gap: 8 },
  emptyText: { fontSize: 14, fontFamily: "Nunito_400Regular" },
  bookingCard: {
    borderRadius: 14, padding: 14, gap: 10,
    shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  bookingTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  bookingVenue: { fontSize: 14, fontFamily: "Nunito_700Bold" },
  bookingCourt: { fontSize: 12, fontFamily: "Nunito_400Regular" },
  bookingStatus: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  bookingBottom: { flexDirection: "row", justifyContent: "space-between" },
  bookingDate: { fontSize: 13, fontFamily: "Nunito_600SemiBold" },
  bookingPrice: { fontSize: 16, fontFamily: "Nunito_800ExtraBold" },
});
