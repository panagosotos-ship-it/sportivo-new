import React, { useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  useColorScheme, Platform, Alert, Share,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { Colors } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";
import { useLanguage, type Language } from "@/context/LanguageContext";
import { buildApiUrl } from "@/hooks/useApi";
import * as Haptics from "expo-haptics";

export default function ProfileScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const { isAuthenticated, user, logout, isOwner, token } = useAuth();
  const { t, language, setLanguage } = useLanguage();
  const [codeCopied, setCodeCopied] = useState(false);

  const SPORT_LABELS: Record<string, string> = {
    FOOTBALL_5X5: t("sport_short_FOOTBALL_5X5"),
    FOOTBALL_7X7: t("sport_short_FOOTBALL_7X7"),
    FOOTBALL_11X11: t("sport_short_FOOTBALL_11X11"),
    PADEL: t("sport_short_PADEL"),
    TENNIS: t("sport_short_TENNIS"),
    BASKETBALL: t("sport_short_BASKETBALL"),
  };

  const { data: statsData } = useQuery({
    queryKey: ["stats", "me"],
    queryFn: async () => {
      const res = await fetch(buildApiUrl("/matches/stats/me"), {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.json();
    },
    enabled: isAuthenticated && !!token,
  });

  const allStats: any[] = statsData?.sportStats || [];
  const userPoints: number = statsData?.points || 0;
  const userTier: string = statsData?.tier || "Bronze";
  const tierColor: string = statsData?.tierColor || "#92400E";
  const tierEmoji: string = statsData?.tierEmoji || "🥉";
  const referralCode: string | null = statsData?.referralCode || null;

  const handleCopyCode = async () => {
    if (!referralCode) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await Share.share({ message: referralCode, title: "Sportivo Referral Code" });
    } catch {
      Alert.alert(t("profile_referral_label"), referralCode);
    }
    setCodeCopied(true);
    setTimeout(() => setCodeCopied(false), 3000);
  };

  const handleLogout = () => {
    Alert.alert(t("profile_logout_title"), t("profile_logout_confirm"), [
      { text: t("common_cancel"), style: "cancel" },
      {
        text: t("profile_logout"),
        style: "destructive",
        onPress: async () => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          await logout();
        },
      },
    ]);
  };

  const handleLanguageSwitch = async (lang: Language) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await setLanguage(lang);
  };

  const totalGames = allStats.reduce((s: number, x: any) => s + (x.gamesPlayed || 0), 0);
  const totalWins = allStats.reduce((s: number, x: any) => s + (x.wins || 0), 0);
  const overallWinRate = totalGames > 0 ? Math.round((totalWins / totalGames) * 100) : 0;
  const sportsmanshipAvg = allStats.length > 0
    ? (allStats.reduce((s: number, x: any) => s + (x.sportsmanshipScore || 0), 0) / allStats.length).toFixed(1)
    : null;

  if (!isAuthenticated) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { paddingTop: topPad + 12 }]}>
          <Text style={[styles.title, { color: theme.text }]}>{t("profile_title")}</Text>
        </View>
        <View style={styles.authPrompt}>
          <View style={[styles.bigAvatar, { backgroundColor: Colors.primary + "20" }]}>
            <Feather name="user" size={48} color={Colors.primary} />
          </View>
          <Text style={[styles.authTitle, { color: theme.text }]}>{t("profile_not_logged")}</Text>
          <Text style={[styles.authSub, { color: theme.textMuted }]}>
            {t("profile_not_logged_sub")}
          </Text>
          <TouchableOpacity
            style={[styles.loginBtn, { backgroundColor: Colors.primary }]}
            onPress={() => router.push("/(auth)/login" as any)}
          >
            <Text style={styles.loginBtnText}>{t("common_login")}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.registerBtn, { borderColor: Colors.primary }]}
            onPress={() => router.push("/(auth)/register" as any)}
          >
            <Text style={[styles.registerBtnText, { color: Colors.primary }]}>{t("common_register")}</Text>
          </TouchableOpacity>
        </View>

        {/* Language switcher on logged-out screen too */}
        <View style={[styles.langSection, { borderTopColor: theme.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>{t("profile_section_language")}</Text>
          <View style={styles.langRow}>
            {(["el", "en"] as Language[]).map((lang) => (
              <TouchableOpacity
                key={lang}
                style={[
                  styles.langBtn,
                  { borderColor: theme.border },
                  language === lang && { backgroundColor: Colors.primary, borderColor: Colors.primary },
                ]}
                onPress={() => handleLanguageSwitch(lang)}
              >
                <Text style={[styles.langFlag]}>{lang === "el" ? "🇬🇷" : "🇬🇧"}</Text>
                <Text style={[styles.langLabel, { color: language === lang ? "#fff" : theme.text }]}>
                  {lang === "el" ? t("profile_language_el") : t("profile_language_en")}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView contentInsetAdjustmentBehavior="automatic" showsVerticalScrollIndicator={false}>
        {/* Profile Header */}
        <View style={[styles.profileHeader, { paddingTop: topPad + 12, backgroundColor: Colors.primary }]}>
          <View style={styles.profileTop}>
            <View style={styles.avatarLarge}>
              <Text style={styles.avatarText}>{user?.firstName?.[0]}{user?.lastName?.[0]}</Text>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>{user?.name}</Text>
              <Text style={styles.profileEmail}>{user?.email}</Text>
              <View style={styles.badgeRow}>
                <View style={styles.roleBadge}>
                  <Text style={styles.roleText}>
                    {user?.role === "OWNER" ? t("profile_role_owner") : user?.role === "ADMIN" ? t("profile_role_admin") : t("profile_role_player")}
                  </Text>
                </View>
                <View style={[styles.tierBadge, { backgroundColor: tierColor + "30", borderColor: tierColor + "60" }]}>
                  <Text style={styles.tierEmoji}>{tierEmoji}</Text>
                  <Text style={[styles.tierText, { color: tierColor }]}>{userTier}</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Points bar */}
          <View style={styles.pointsBar}>
            <View style={styles.pointsLeft}>
              <Feather name="zap" size={14} color={Colors.accent} />
              <Text style={styles.pointsValue}>{userPoints}</Text>
              <Text style={styles.pointsLabel}>pts</Text>
            </View>
            <TouchableOpacity
              style={styles.leaderboardBtn}
              onPress={() => router.push("/leaderboard" as any)}
            >
              <Feather name="bar-chart-2" size={13} color={Colors.accent} />
              <Text style={styles.leaderboardBtnText}>{t("profile_leaderboard")}</Text>
            </TouchableOpacity>
          </View>

          {/* Stats Bar */}
          {totalGames > 0 && (
            <View style={styles.statsBar}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{totalGames}</Text>
                <Text style={styles.statLabel}>{t("profile_stat_games")}</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{totalWins}</Text>
                <Text style={styles.statLabel}>{t("profile_stat_wins")}</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{overallWinRate}%</Text>
                <Text style={styles.statLabel}>{t("profile_stat_win_rate")}</Text>
              </View>
              {sportsmanshipAvg && (
                <>
                  <View style={styles.statDivider} />
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>⭐ {sportsmanshipAvg}</Text>
                    <Text style={styles.statLabel}>{t("profile_stat_behavior")}</Text>
                  </View>
                </>
              )}
            </View>
          )}
        </View>

        <View style={styles.content}>
          {/* Per-sport stats */}
          {allStats.length > 0 && (
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>{t("profile_section_stats")}</Text>
              {allStats.map((s: any) => (
                <View key={s.id} style={[styles.statRow, { backgroundColor: theme.card }]}>
                  <View style={styles.statRowLeft}>
                    <View style={[styles.sportIcon, { backgroundColor: Colors.primary + "15" }]}>
                      <Feather name="activity" size={16} color={Colors.primary} />
                    </View>
                    <View>
                      <Text style={[styles.sportLabel, { color: theme.text }]}>{SPORT_LABELS[s.sport] || s.sport}</Text>
                      <Text style={[styles.sportSub, { color: theme.textMuted }]}>
                        {s.wins}W · {s.losses}L · {s.draws}D
                      </Text>
                    </View>
                  </View>
                  <View style={styles.statRowRight}>
                    <Text style={[styles.ratingNum, { color: Colors.primary }]}>{Math.round(s.rating)}</Text>
                    <Text style={[styles.ratingLabel, { color: theme.textMuted }]}>{t("profile_stat_elo")}</Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Owner Portal */}
          {isOwner && (
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>{t("profile_section_owner")}</Text>
              <TouchableOpacity
                style={[styles.menuItem, { backgroundColor: theme.card }]}
                onPress={() => router.push("/owner/dashboard" as any)}
              >
                <View style={[styles.menuIcon, { backgroundColor: Colors.primary + "15" }]}>
                  <Ionicons name="business" size={20} color={Colors.primary} />
                </View>
                <Text style={[styles.menuLabel, { color: theme.text }]}>{t("profile_dashboard")}</Text>
                <Feather name="chevron-right" size={18} color={theme.textMuted} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.menuItem, { backgroundColor: theme.card }]}
                onPress={() => router.push("/owner/venues" as any)}
              >
                <View style={[styles.menuIcon, { backgroundColor: Colors.primary + "15" }]}>
                  <Ionicons name="location" size={20} color={Colors.primary} />
                </View>
                <Text style={[styles.menuLabel, { color: theme.text }]}>{t("profile_my_venues")}</Text>
                <Feather name="chevron-right" size={18} color={theme.textMuted} />
              </TouchableOpacity>
            </View>
          )}

          {/* Player Menu */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>{t("profile_section_account")}</Text>
            {[
              { icon: "bar-chart-2", label: t("profile_leaderboard"), route: "/leaderboard" },
              { icon: "users", label: t("profile_teams"), route: "/teams" },
              { icon: "activity", label: t("profile_match_history"), route: "/match/history" },
              { icon: "heart", label: t("profile_favorites"), route: "/favorites" },
              { icon: "calendar", label: t("profile_booking_history"), route: "/(tabs)/bookings" },
              { icon: "user", label: t("profile_edit"), route: "/profile/edit" },
            ].map((item) => (
              <TouchableOpacity
                key={item.route}
                style={[styles.menuItem, { backgroundColor: theme.card }]}
                onPress={() => router.push(item.route as any)}
              >
                <View style={[styles.menuIcon, { backgroundColor: Colors.accent + "20" }]}>
                  <Feather name={item.icon as any} size={20} color={Colors.accent} />
                </View>
                <Text style={[styles.menuLabel, { color: theme.text }]}>{item.label}</Text>
                <Feather name="chevron-right" size={18} color={theme.textMuted} />
              </TouchableOpacity>
            ))}
          </View>

          {/* Language Switcher */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>{t("profile_section_language")}</Text>
            <View style={styles.langRow}>
              {(["el", "en"] as Language[]).map((lang) => (
                <TouchableOpacity
                  key={lang}
                  style={[
                    styles.langBtn,
                    { borderColor: theme.border, backgroundColor: theme.card },
                    language === lang && { backgroundColor: Colors.primary, borderColor: Colors.primary },
                  ]}
                  onPress={() => handleLanguageSwitch(lang)}
                >
                  <Text style={styles.langFlag}>{lang === "el" ? "🇬🇷" : "🇬🇧"}</Text>
                  <Text style={[styles.langLabel, { color: language === lang ? "#fff" : theme.text }]}>
                    {lang === "el" ? t("profile_language_el") : t("profile_language_en")}
                  </Text>
                  {language === lang && (
                    <Feather name="check" size={14} color="#fff" style={{ marginLeft: "auto" }} />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Referral Code */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>{t("profile_referral_title")}</Text>
            <View style={[styles.referralCard, { backgroundColor: theme.card }]}>
              <View style={styles.referralTop}>
                <View style={styles.referralLeft}>
                  <Text style={[styles.referralLabel, { color: theme.textMuted }]}>{t("profile_referral_label")}</Text>
                  <Text style={[styles.referralCode, { color: theme.text }]}>{referralCode || "—"}</Text>
                </View>
                <TouchableOpacity
                  style={[styles.copyBtn, { backgroundColor: codeCopied ? Colors.accent : Colors.primary }]}
                  onPress={handleCopyCode}
                  disabled={!referralCode}
                >
                  <Feather name={codeCopied ? "check" : "share-2"} size={14} color="#fff" />
                  <Text style={styles.copyBtnText}>{codeCopied ? t("profile_copied") : t("profile_copy")}</Text>
                </TouchableOpacity>
              </View>
              <Text style={[styles.referralHint, { color: theme.textMuted }]}>{t("profile_referral_hint")}</Text>
            </View>
          </View>

          {/* Logout */}
          <View style={styles.section}>
            <TouchableOpacity
              style={[styles.menuItem, { backgroundColor: theme.card }]}
              onPress={handleLogout}
            >
              <View style={[styles.menuIcon, { backgroundColor: "#EF444415" }]}>
                <Feather name="log-out" size={20} color="#EF4444" />
              </View>
              <Text style={[styles.menuLabel, { color: "#EF4444" }]}>{t("profile_logout")}</Text>
            </TouchableOpacity>
          </View>

          <Text style={[styles.version, { color: theme.textMuted }]}>{t("profile_version")}</Text>
        </View>

        <View style={{ height: Platform.OS === "web" ? 34 : 100 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 16 },
  title: { fontSize: 28, fontFamily: "Nunito_800ExtraBold" },
  authPrompt: { flex: 1, alignItems: "center", justifyContent: "center", gap: 14, paddingHorizontal: 40 },
  bigAvatar: { width: 100, height: 100, borderRadius: 50, alignItems: "center", justifyContent: "center" },
  authTitle: { fontSize: 22, fontFamily: "Nunito_800ExtraBold", textAlign: "center" },
  authSub: { fontSize: 14, fontFamily: "Nunito_400Regular", textAlign: "center", lineHeight: 22 },
  loginBtn: { paddingHorizontal: 32, paddingVertical: 14, borderRadius: 12, width: "100%", alignItems: "center" },
  loginBtnText: { color: "#fff", fontSize: 16, fontFamily: "Nunito_700Bold" },
  registerBtn: { paddingHorizontal: 32, paddingVertical: 14, borderRadius: 12, width: "100%", alignItems: "center", borderWidth: 2 },
  registerBtnText: { fontSize: 16, fontFamily: "Nunito_700Bold" },
  langSection: { paddingHorizontal: 20, paddingVertical: 20, borderTopWidth: 1 },
  profileHeader: { paddingHorizontal: 20, paddingBottom: 20 },
  profileTop: { flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 16 },
  avatarLarge: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: "rgba(255,255,255,0.25)",
    alignItems: "center", justifyContent: "center",
  },
  avatarText: { color: "#fff", fontSize: 26, fontFamily: "Nunito_800ExtraBold" },
  profileInfo: { flex: 1, gap: 4 },
  profileName: { color: "#fff", fontSize: 20, fontFamily: "Nunito_800ExtraBold" },
  profileEmail: { color: "rgba(255,255,255,0.75)", fontSize: 13, fontFamily: "Nunito_400Regular" },
  badgeRow: { flexDirection: "row", gap: 6, alignItems: "center", flexWrap: "wrap" },
  roleBadge: { backgroundColor: Colors.accent + "30", paddingHorizontal: 10, paddingVertical: 3, borderRadius: 8, alignSelf: "flex-start" },
  roleText: { color: Colors.accent, fontSize: 12, fontFamily: "Nunito_700Bold" },
  tierBadge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, borderWidth: 1 },
  tierEmoji: { fontSize: 12 },
  tierText: { fontSize: 11, fontFamily: "Nunito_700Bold" },
  pointsBar: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    backgroundColor: "rgba(255,255,255,0.12)", borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 8, marginBottom: 12,
  },
  pointsLeft: { flexDirection: "row", alignItems: "center", gap: 6 },
  pointsValue: { color: "#fff", fontSize: 18, fontFamily: "Nunito_800ExtraBold" },
  pointsLabel: { color: "rgba(255,255,255,0.6)", fontSize: 12, fontFamily: "Nunito_600SemiBold" },
  leaderboardBtn: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "rgba(255,255,255,0.15)", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  leaderboardBtnText: { color: Colors.accent, fontSize: 12, fontFamily: "Nunito_700Bold" },
  referralCard: { borderRadius: 14, padding: 16, gap: 10 },
  referralTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  referralLeft: { gap: 3 },
  referralLabel: { fontSize: 11, fontFamily: "Nunito_600SemiBold" },
  referralCode: { fontSize: 22, fontFamily: "Nunito_800ExtraBold", letterSpacing: 2 },
  copyBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  copyBtnText: { color: "#fff", fontSize: 12, fontFamily: "Nunito_700Bold" },
  referralHint: { fontSize: 12, fontFamily: "Nunito_400Regular" },
  statsBar: {
    flexDirection: "row", backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 14, paddingVertical: 12,
  },
  statItem: { flex: 1, alignItems: "center", gap: 2 },
  statValue: { color: "#fff", fontSize: 18, fontFamily: "Nunito_800ExtraBold" },
  statLabel: { color: "rgba(255,255,255,0.7)", fontSize: 11, fontFamily: "Nunito_600SemiBold" },
  statDivider: { width: 1, backgroundColor: "rgba(255,255,255,0.2)" },
  content: { paddingHorizontal: 20, paddingTop: 20, gap: 8 },
  section: { gap: 8, marginBottom: 8 },
  sectionTitle: { fontSize: 11, fontFamily: "Nunito_700Bold", letterSpacing: 1.2, marginBottom: 4 },
  statRow: { flexDirection: "row", alignItems: "center", padding: 14, borderRadius: 12 },
  statRowLeft: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  sportIcon: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  sportLabel: { fontSize: 15, fontFamily: "Nunito_700Bold" },
  sportSub: { fontSize: 12, fontFamily: "Nunito_400Regular", marginTop: 2 },
  statRowRight: { alignItems: "center" },
  ratingNum: { fontSize: 20, fontFamily: "Nunito_800ExtraBold" },
  ratingLabel: { fontSize: 10, fontFamily: "Nunito_600SemiBold" },
  menuItem: { flexDirection: "row", alignItems: "center", gap: 14, padding: 14, borderRadius: 12 },
  menuIcon: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  menuLabel: { flex: 1, fontSize: 15, fontFamily: "Nunito_600SemiBold" },
  langRow: { flexDirection: "row", gap: 10 },
  langBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", gap: 8,
    padding: 12, borderRadius: 12, borderWidth: 1,
  },
  langFlag: { fontSize: 20 },
  langLabel: { fontSize: 14, fontFamily: "Nunito_600SemiBold" },
  version: { fontSize: 12, fontFamily: "Nunito_400Regular", textAlign: "center", marginTop: 12 },
});
