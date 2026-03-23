import React from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, Image, useColorScheme,
} from "react-native";
import { router } from "expo-router";
import { Feather, Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { SportBadge } from "@/components/ui/SportBadge";
import { useShare } from "@/hooks/useShare";

export interface MapGame {
  id: number;
  sport: string;
  venueName: string;
  venueSlug: string;
  venueImage?: string | null;
  cityName?: string;
  venueAddress?: string;
  maxPlayers: number;
  minPlayers: number;
  currentPlayers: number;
  pricePerPlayer: number;
  startTime: string;
  status: string;
  latitude?: number | null;
  longitude?: number | null;
}

interface Props {
  game: MapGame;
  onClose: () => void;
}

export function GamePreviewCard({ game, onClose }: Props) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;
  const { shareGame } = useShare();

  const startDate = new Date(game.startTime);
  const dateStr = startDate.toLocaleDateString("el-GR", { weekday: "short", day: "numeric", month: "short" });
  const timeStr = startDate.toLocaleTimeString("el-GR", { hour: "2-digit", minute: "2-digit" });
  const openSpots = game.maxPlayers - game.currentPlayers;
  const isFull = openSpots <= 0;

  return (
    <View style={[styles.card, { backgroundColor: theme.card }]}>
      <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
        <Feather name="x" size={16} color={theme.textMuted} />
      </TouchableOpacity>

      <View style={[styles.accentBar, { backgroundColor: isFull ? Colors.accent : Colors.primary }]} />

      <View style={styles.inner}>
        <View style={styles.headerRow}>
          <SportBadge sport={game.sport} short size="sm" />
          {isFull && (
            <View style={[styles.fullBadge, { backgroundColor: Colors.accent + "20" }]}>
              <Text style={[styles.fullText, { color: Colors.accent }]}>Πλήρες</Text>
            </View>
          )}
        </View>

        <Text style={[styles.venueName, { color: theme.text }]} numberOfLines={1}>
          {game.venueName}
        </Text>

        <View style={styles.locationRow}>
          <Feather name="map-pin" size={11} color={theme.textMuted} />
          <Text style={[styles.location, { color: theme.textMuted }]} numberOfLines={1}>
            {game.cityName || "Αθήνα"}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Feather name="calendar" size={12} color={Colors.primary} />
          <Text style={[styles.infoText, { color: theme.textSecondary }]}>{dateStr}</Text>
          <Feather name="clock" size={12} color={Colors.primary} />
          <Text style={[styles.infoText, { color: theme.textSecondary }]}>{timeStr}</Text>
        </View>

        <View style={styles.spotsRow}>
          <View style={styles.dotGroup}>
            {Array.from({ length: Math.min(game.maxPlayers, 10) }).map((_, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  { backgroundColor: i < game.currentPlayers ? Colors.accent : theme.border },
                ]}
              />
            ))}
          </View>
          <Text style={[styles.spotsText, { color: theme.textMuted }]}>
            {openSpots > 0 ? `${openSpots} κενές θέσεις` : "Πλήρες"}
          </Text>
          <Text style={[styles.price, { color: Colors.primary }]}>
            €{game.pricePerPlayer.toFixed(0)}/παίκτη
          </Text>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.shareBtn}
            onPress={() => shareGame({
              sport: game.sport,
              venueName: game.venueName,
              dateStr,
              timeStr,
              openSpots,
              pricePerPlayer: game.pricePerPlayer,
              gameId: game.id,
            })}
          >
            <Feather name="share-2" size={16} color={theme.textMuted} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.openBtn, { backgroundColor: isFull ? theme.border : Colors.primary }]}
            onPress={() => { onClose(); router.push(`/game/${game.id}` as any); }}
          >
            <Text style={[styles.openBtnText, { color: isFull ? theme.textSecondary : "#fff" }]}>
              {isFull ? "Δες λεπτομέρειες" : "Συμμετοχή"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    flexDirection: "row",
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    width: 280,
  },
  closeBtn: {
    position: "absolute",
    top: 8,
    right: 8,
    zIndex: 10,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(0,0,0,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  accentBar: {
    width: 4,
  },
  inner: {
    flex: 1,
    padding: 12,
    gap: 8,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  fullBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  fullText: {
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
  location: {
    fontSize: 11,
    fontFamily: "Nunito_400Regular",
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  infoText: {
    fontSize: 12,
    fontFamily: "Nunito_600SemiBold",
  },
  spotsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  dotGroup: {
    flexDirection: "row",
    gap: 2,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  spotsText: {
    fontSize: 11,
    fontFamily: "Nunito_600SemiBold",
    flex: 1,
  },
  price: {
    fontSize: 13,
    fontFamily: "Nunito_800ExtraBold",
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 2,
  },
  shareBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    alignItems: "center",
    justifyContent: "center",
  },
  openBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
  },
  openBtnText: {
    fontSize: 12,
    fontFamily: "Nunito_700Bold",
  },
});
