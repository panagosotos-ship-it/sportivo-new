import React from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, useColorScheme, Image, ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { Colors } from "@/constants/colors";
import { buildApiUrl } from "@/hooks/useApi";
import { useAuth } from "@/context/AuthContext";
import { SportBadge } from "@/components/ui/SportBadge";
import { StarRating } from "@/components/ui/StarRating";

const STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Ενεργό",
  DRAFT: "Πρόχειρο",
  SUSPENDED: "Ανασταλμένο",
};

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: "#22C55E",
  DRAFT: "#F59E0B",
  SUSPENDED: "#EF4444",
};

export default function OwnerVenuesScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const { token } = useAuth();

  const { data: venues, isLoading } = useQuery({
    queryKey: ["owner-venues"],
    queryFn: async () => {
      const res = await fetch(buildApiUrl("/owner/venues"), {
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
        <Text style={styles.headerTitle}>Τα Γήπεδά μου</Text>
        <View style={{ width: 24 }} />
      </View>

      {isLoading ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : !venues || venues.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="business-outline" size={60} color={theme.textMuted} />
          <Text style={[styles.emptyTitle, { color: theme.text }]}>Δεν έχεις γήπεδα</Text>
          <Text style={[styles.emptyText, { color: theme.textMuted }]}>
            Πρόσθεσε το πρώτο σου γήπεδο για να ξεκινήσεις
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
          {(venues as any[]).map((venue) => {
            const primaryImage = venue.images?.find((img: any) => img.isPrimary)?.url;
            return (
              <TouchableOpacity
                key={venue.id}
                style={[styles.venueCard, { backgroundColor: theme.card }]}
                onPress={() => router.push(`/venue/${venue.slug}` as any)}
              >
                <View style={styles.cardTop}>
                  {primaryImage ? (
                    <Image source={{ uri: primaryImage }} style={styles.thumb} />
                  ) : (
                    <View style={[styles.thumbPlaceholder, { backgroundColor: Colors.primary + "20" }]}>
                      <Ionicons name="business" size={28} color={Colors.primary} />
                    </View>
                  )}
                  <View style={styles.cardInfo}>
                    <Text style={[styles.venueName, { color: theme.text }]} numberOfLines={1}>{venue.name}</Text>
                    <Text style={[styles.venueAddr, { color: theme.textMuted }]} numberOfLines={1}>{venue.address}</Text>
                    <View style={styles.sportsRow}>
                      {venue.sports?.slice(0, 2).map((s: string) => (
                        <SportBadge key={s} sport={s} short size="sm" />
                      ))}
                    </View>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: (STATUS_COLORS[venue.status] || "#9CA3AF") + "20" }]}>
                    <Text style={{ color: STATUS_COLORS[venue.status] || "#9CA3AF", fontSize: 11, fontFamily: "Nunito_700Bold" }}>
                      {STATUS_LABELS[venue.status] || venue.status}
                    </Text>
                  </View>
                </View>

                <View style={[styles.cardBottom, { borderTopColor: theme.border }]}>
                  <View style={styles.statItem}>
                    <Ionicons name="home-outline" size={14} color={theme.textMuted} />
                    <Text style={[styles.statText, { color: theme.textSecondary }]}>
                      {venue.courts?.length || 0} χώροι
                    </Text>
                  </View>
                  <StarRating rating={venue.avgRating || 0} size={12} showLabel reviewCount={venue.reviewCount} />
                </View>
              </TouchableOpacity>
            );
          })}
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
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, paddingHorizontal: 40 },
  emptyTitle: { fontSize: 18, fontFamily: "Nunito_700Bold" },
  emptyText: { fontSize: 14, fontFamily: "Nunito_400Regular", textAlign: "center" },
  list: { padding: 20, gap: 14 },
  venueCard: { borderRadius: 16, overflow: "hidden", shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2 },
  cardTop: { flexDirection: "row", gap: 12, padding: 14 },
  thumb: { width: 70, height: 70, borderRadius: 10 },
  thumbPlaceholder: { width: 70, height: 70, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  cardInfo: { flex: 1, gap: 5 },
  venueName: { fontSize: 14, fontFamily: "Nunito_700Bold" },
  venueAddr: { fontSize: 12, fontFamily: "Nunito_400Regular" },
  sportsRow: { flexDirection: "row", gap: 4 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, alignSelf: "flex-start" },
  cardBottom: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: 1 },
  statItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  statText: { fontSize: 12, fontFamily: "Nunito_600SemiBold" },
});
