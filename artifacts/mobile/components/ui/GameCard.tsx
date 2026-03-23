import React from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, Image, useColorScheme,
} from "react-native";
import { router } from "expo-router";
import { Feather, Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { SportBadge } from "./SportBadge";
import { useShare } from "@/hooks/useShare";

const SKILL_LABELS: Record<string, string> = {
  BEGINNER: "Αρχάριοι",
  INTERMEDIATE: "Μεσαίοι",
  ADVANCED: "Προχωρημένοι",
  PRO: "Pro",
  ANY: "Όλα τα επίπεδα",
};

interface GameCardProps {
  game: {
    id: number;
    sport: string;
    venueName: string;
    venueSlug: string;
    venueImage?: string | null;
    cityName?: string;
    maxPlayers: number;
    minPlayers: number;
    currentPlayers: number;
    skillLevel: string;
    genderPreference: string;
    pricePerPlayer: number;
    startTime: string;
    status: string;
    myStatus?: string;
    spotsLeft?: number;
    hoursUntilStart?: number;
    willAutoCancel?: boolean;
    isFull?: boolean;
  };
}

export function GameCard({ game }: GameCardProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;
  const { shareGame } = useShare();

  const isFull = game.isFull ?? (game.status === "FULL" || game.currentPlayers >= game.maxPlayers);
  const spotsLeft = game.spotsLeft ?? (game.maxPlayers - game.currentPlayers);
  const hoursLeft = game.hoursUntilStart;
  const willAutoCancel = game.willAutoCancel ?? false;
  const isSoonStart = hoursLeft !== undefined && hoursLeft <= 3 && hoursLeft > 0;
  const isFillingFast = !isFull && spotsLeft <= 2 && spotsLeft > 0;

  const accentColor = isFull
    ? Colors.accent
    : willAutoCancel
      ? "#EF4444"
      : Colors.primary;

  const startDate = new Date(game.startTime);
  const dateStr = startDate.toLocaleDateString("el-GR", { weekday: "short", day: "numeric", month: "short" });
  const timeStr = startDate.toLocaleTimeString("el-GR", { hour: "2-digit", minute: "2-digit" });

  const urgencyTag = willAutoCancel
    ? { label: "Κίνδυνος ακύρωσης", color: "#EF4444", bg: "#EF444415" }
    : isFillingFast
      ? { label: spotsLeft === 1 ? "1 θέση!" : `${spotsLeft} θέσεις!`, color: Colors.accent, bg: Colors.accent + "20" }
      : isSoonStart
        ? { label: hoursLeft! < 1 ? "Ξεκινά σύντομα" : `${Math.round(hoursLeft!)}h`, color: Colors.primary, bg: Colors.primary + "15" }
        : null;

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: theme.card }]}
      activeOpacity={0.92}
      onPress={() => router.push(`/game/${game.id}` as any)}
    >
      <View style={[styles.accentBar, { backgroundColor: accentColor }]} />

      <View style={styles.inner}>
        <View style={styles.top}>
          {game.venueImage ? (
            <Image source={{ uri: game.venueImage }} style={styles.thumb} />
          ) : (
            <View style={[styles.thumbPlaceholder, { backgroundColor: Colors.primary + "20" }]}>
              <Ionicons name="football" size={22} color={Colors.primary} />
            </View>
          )}
          <View style={styles.topInfo}>
            <View style={styles.badgeRow}>
              <SportBadge sport={game.sport} short size="sm" />
              <View style={[styles.skillBadge, { borderColor: theme.border }]}>
                <Text style={[styles.skillText, { color: theme.textSecondary }]}>
                  {SKILL_LABELS[game.skillLevel] || game.skillLevel}
                </Text>
              </View>
              {urgencyTag && (
                <View style={[styles.urgencyBadge, { backgroundColor: urgencyTag.bg }]}>
                  <Text style={[styles.urgencyText, { color: urgencyTag.color }]}>{urgencyTag.label}</Text>
                </View>
              )}
            </View>
            <Text style={[styles.venueName, { color: theme.text }]} numberOfLines={1}>
              {game.venueName}
            </Text>
            <View style={styles.locationRow}>
              <Feather name="map-pin" size={10} color={theme.textMuted} />
              <Text style={[styles.locationText, { color: theme.textMuted }]}>
                {game.cityName || "Αθήνα"}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.bottom}>
          <View style={styles.timeBlock}>
            <Feather name="calendar" size={12} color={Colors.primary} />
            <Text style={[styles.timeText, { color: theme.textSecondary }]}>{dateStr}</Text>
            <Feather name="clock" size={12} color={Colors.primary} />
            <Text style={[styles.timeText, { color: theme.textSecondary }]}>{timeStr}</Text>
          </View>

          <View style={styles.priceRow}>
            <Text style={[styles.price, { color: Colors.primary }]}>€{game.pricePerPlayer.toFixed(0)}</Text>
            <Text style={[styles.priceLabel, { color: theme.textMuted }]}>/παίκτη</Text>
          </View>
        </View>

        <View style={styles.playersSection}>
          <View style={styles.playerDots}>
            {Array.from({ length: Math.min(game.maxPlayers, 12) }).map((_, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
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
          <Text style={[styles.playersText, { color: theme.textSecondary }]}>
            {game.currentPlayers}/{game.maxPlayers} παίκτες
          </Text>
          {isFull && (
            <View style={[styles.fullBadge, { backgroundColor: Colors.accent + "20" }]}>
              <Text style={[styles.fullText, { color: Colors.accent }]}>Πλήρες</Text>
            </View>
          )}
          <TouchableOpacity
            style={styles.shareBtn}
            onPress={(e) => {
              e.stopPropagation?.();
              const d = new Date(game.startTime);
              shareGame({
                sport: game.sport,
                venueName: game.venueName,
                dateStr: d.toLocaleDateString("el-GR", { weekday: "short", day: "numeric", month: "short" }),
                timeStr: d.toLocaleTimeString("el-GR", { hour: "2-digit", minute: "2-digit" }),
                openSpots: game.maxPlayers - game.currentPlayers,
                pricePerPlayer: game.pricePerPlayer,
                gameId: game.id,
              });
            }}
          >
            <Feather name="share-2" size={14} color={theme.textMuted} />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    flexDirection: "row",
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    marginBottom: 12,
  },
  accentBar: {
    width: 4,
  },
  inner: {
    flex: 1,
    padding: 14,
    gap: 10,
  },
  top: {
    flexDirection: "row",
    gap: 12,
  },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: 10,
  },
  thumbPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  topInfo: {
    flex: 1,
    gap: 4,
  },
  badgeRow: {
    flexDirection: "row",
    gap: 4,
    alignItems: "center",
    flexWrap: "wrap",
  },
  skillBadge: {
    borderRadius: 4,
    borderWidth: 1,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  skillText: {
    fontSize: 10,
    fontFamily: "Nunito_600SemiBold",
  },
  urgencyBadge: {
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  urgencyText: {
    fontSize: 10,
    fontFamily: "Nunito_700Bold",
  },
  venueName: {
    fontSize: 14,
    fontFamily: "Nunito_700Bold",
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  locationText: {
    fontSize: 11,
    fontFamily: "Nunito_400Regular",
  },
  bottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  timeBlock: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  timeText: {
    fontSize: 12,
    fontFamily: "Nunito_600SemiBold",
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "baseline",
  },
  price: {
    fontSize: 18,
    fontFamily: "Nunito_800ExtraBold",
  },
  priceLabel: {
    fontSize: 11,
    fontFamily: "Nunito_400Regular",
    marginLeft: 2,
  },
  playersSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  playerDots: {
    flexDirection: "row",
    gap: 3,
    flexWrap: "wrap",
    maxWidth: 120,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  playersText: {
    fontSize: 11,
    fontFamily: "Nunito_600SemiBold",
  },
  fullBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: "auto",
  },
  fullText: {
    fontSize: 10,
    fontFamily: "Nunito_700Bold",
  },
  shareBtn: {
    marginLeft: "auto",
    padding: 4,
  },
});
