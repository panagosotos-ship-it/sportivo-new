import React, { useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, FlatList,
  useColorScheme, Platform, Image, ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Colors } from "@/constants/colors";
import { buildApiUrl } from "@/hooks/useApi";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { SportBadge } from "@/components/ui/SportBadge";
import * as Haptics from "expo-haptics";

const TABS = ["upcoming", "past", "cancelled"] as const;

const STATUS_COLORS: Record<string, string> = {
  CONFIRMED: "#22C55E",
  PENDING: "#F59E0B",
  CANCELLED: "#EF4444",
  COMPLETED: "#6B7280",
  EXPIRED: "#9CA3AF",
};

export default function BookingsScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const { isAuthenticated, token } = useAuth();
  const { t, language } = useLanguage();
  const [activeTab, setActiveTab] = useState<typeof TABS[number]>("upcoming");
  const queryClient = useQueryClient();

  const TAB_LABELS = {
    upcoming: t("bookings_upcoming"),
    past: t("bookings_past"),
    cancelled: t("bookings_cancelled"),
  };

  const STATUS_LABELS: Record<string, string> = {
    CONFIRMED: t("status_CONFIRMED"),
    PENDING: t("status_PENDING"),
    CANCELLED: t("status_CANCELLED"),
    COMPLETED: t("status_COMPLETED"),
    EXPIRED: t("status_EXPIRED"),
  };

  const { data: bookings, isLoading } = useQuery({
    queryKey: ["bookings", activeTab],
    queryFn: async () => {
      const res = await fetch(buildApiUrl(`/bookings?status=${activeTab}`), {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.json();
    },
    enabled: isAuthenticated,
  });

  const cancelMutation = useMutation({
    mutationFn: async (bookingId: number) => {
      const res = await fetch(buildApiUrl(`/bookings/${bookingId}/cancel`), {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.json();
    },
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
    },
  });

  if (!isAuthenticated) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { paddingTop: topPad + 12 }]}>
          <Text style={[styles.title, { color: theme.text }]}>{t("bookings_title")}</Text>
        </View>
        <View style={styles.authPrompt}>
          <Feather name="calendar" size={60} color={theme.textMuted} />
          <Text style={[styles.emptyTitle, { color: theme.text }]}>{t("bookings_not_logged_in")}</Text>
          <Text style={[styles.emptyText, { color: theme.textMuted }]}>
            {t("bookings_login_prompt")}
          </Text>
          <TouchableOpacity
            style={[styles.loginBtn, { backgroundColor: Colors.primary }]}
            onPress={() => router.push("/(auth)/login" as any)}
          >
            <Text style={styles.loginBtnText}>{t("common_login")}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, backgroundColor: theme.backgroundSecondary }]}>
        <Text style={[styles.title, { color: theme.text }]}>{t("bookings_title")}</Text>

        <View style={[styles.tabs, { backgroundColor: theme.background }]}>
          {TABS.map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[styles.tab, activeTab === tab && { backgroundColor: Colors.primary }]}
              onPress={() => setActiveTab(tab)}
            >
              <Text style={[styles.tabText, { color: activeTab === tab ? "#fff" : theme.textSecondary }]}>
                {TAB_LABELS[tab]}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {isLoading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={Colors.primary} size="large" />
        </View>
      ) : !bookings || bookings.length === 0 ? (
        <View style={styles.empty}>
          <Feather name="calendar" size={60} color={theme.textMuted} />
          <Text style={[styles.emptyTitle, { color: theme.text }]}>{t("bookings_empty_title")}</Text>
          <Text style={[styles.emptyText, { color: theme.textMuted }]}>
            {activeTab === "upcoming" ? t("bookings_empty_upcoming") : t("bookings_empty_other")}
          </Text>
          {activeTab === "upcoming" && (
            <TouchableOpacity
              style={[styles.loginBtn, { backgroundColor: Colors.primary }]}
              onPress={() => router.push("/(tabs)/search" as any)}
            >
              <Text style={styles.loginBtnText}>{t("bookings_find_court")}</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <FlatList
          data={bookings as any[]}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => {
            const start = new Date(item.startTime);
            const locale = language === "el" ? "el-GR" : "en-US";
            const dateStr = start.toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" });
            const timeStr = start.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
            const endTime = new Date(item.endTime).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });

            return (
              <View style={[styles.bookingCard, { backgroundColor: theme.card }]}>
                <View style={styles.cardTop}>
                  {item.venueImage ? (
                    <Image source={{ uri: item.venueImage }} style={styles.venueThumb} />
                  ) : (
                    <View style={[styles.thumbPlaceholder, { backgroundColor: Colors.primary + "20" }]}>
                      <Ionicons name="football" size={24} color={Colors.primary} />
                    </View>
                  )}
                  <View style={styles.cardInfo}>
                    <Text style={[styles.venueName, { color: theme.text }]} numberOfLines={1}>
                      {item.venueName}
                    </Text>
                    <Text style={[styles.courtName, { color: theme.textSecondary }]}>
                      {item.courtName}
                    </Text>
                    <SportBadge sport={item.sport} short size="sm" />
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: (STATUS_COLORS[item.status] || "#9CA3AF") + "20" }]}>
                    <Text style={[styles.statusText, { color: STATUS_COLORS[item.status] || "#9CA3AF" }]}>
                      {STATUS_LABELS[item.status] || item.status}
                    </Text>
                  </View>
                </View>

                <View style={[styles.divider, { backgroundColor: theme.border }]} />

                <View style={styles.cardBottom}>
                  <View style={styles.dateTimeBlock}>
                    <Feather name="calendar" size={13} color={Colors.primary} />
                    <Text style={[styles.dateText, { color: theme.textSecondary }]}>{dateStr}</Text>
                  </View>
                  <View style={styles.dateTimeBlock}>
                    <Feather name="clock" size={13} color={Colors.primary} />
                    <Text style={[styles.dateText, { color: theme.textSecondary }]}>{timeStr} – {endTime}</Text>
                  </View>
                  <View style={styles.cardActions}>
                    <Text style={[styles.price, { color: Colors.primary }]}>€{item.totalPrice?.toFixed(2)}</Text>
                    {activeTab === "upcoming" && item.status !== "CANCELLED" && (
                      <TouchableOpacity
                        style={[styles.cancelBtn, { borderColor: "#EF4444" }]}
                        onPress={() => cancelMutation.mutate(item.id)}
                      >
                        <Text style={styles.cancelText}>{t("bookings_cancel")}</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </View>
            );
          }}
          ListFooterComponent={<View style={{ height: 100 }} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    gap: 14,
  },
  title: {
    fontSize: 28,
    fontFamily: "Nunito_800ExtraBold",
  },
  tabs: {
    flexDirection: "row",
    borderRadius: 10,
    padding: 4,
    gap: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 7,
    alignItems: "center",
  },
  tabText: {
    fontSize: 11,
    fontFamily: "Nunito_700Bold",
  },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, paddingHorizontal: 40 },
  authPrompt: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, paddingHorizontal: 40 },
  emptyTitle: { fontSize: 18, fontFamily: "Nunito_700Bold" },
  emptyText: { fontSize: 14, fontFamily: "Nunito_400Regular", textAlign: "center" },
  loginBtn: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: 10, marginTop: 8 },
  loginBtnText: { color: "#fff", fontSize: 14, fontFamily: "Nunito_700Bold" },
  list: { padding: 20, gap: 14 },
  bookingCard: {
    borderRadius: 16,
    padding: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
    gap: 12,
  },
  cardTop: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  venueThumb: { width: 60, height: 60, borderRadius: 10 },
  thumbPlaceholder: { width: 60, height: 60, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  cardInfo: { flex: 1, gap: 4 },
  venueName: { fontSize: 15, fontFamily: "Nunito_700Bold" },
  courtName: { fontSize: 12, fontFamily: "Nunito_400Regular" },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  statusText: { fontSize: 11, fontFamily: "Nunito_700Bold" },
  divider: { height: 1 },
  cardBottom: { gap: 6 },
  dateTimeBlock: { flexDirection: "row", alignItems: "center", gap: 6 },
  dateText: { fontSize: 13, fontFamily: "Nunito_600SemiBold" },
  cardActions: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 4 },
  price: { fontSize: 20, fontFamily: "Nunito_800ExtraBold" },
  cancelBtn: { borderWidth: 1, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  cancelText: { color: "#EF4444", fontSize: 12, fontFamily: "Nunito_700Bold" },
});
