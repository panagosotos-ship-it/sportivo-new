import React from "react";
import { View, Text, StyleSheet, useColorScheme } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import type { MapVenue } from "./VenuePreviewCard";
import type { MapGame } from "./GamePreviewCard";

interface Props {
  venues: MapVenue[];
  games: MapGame[];
  userLocation?: { latitude: number; longitude: number } | null;
  onVenuePress?: (v: MapVenue) => void;
  onGamePress?: (g: MapGame) => void;
}

export function VenueMapView({ venues }: Props) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Ionicons name="map-outline" size={52} color={theme.textMuted} />
      <Text style={[styles.title, { color: theme.text }]}>Χάρτης</Text>
      <Text style={[styles.sub, { color: theme.textMuted }]}>
        Ο χάρτης είναι διαθέσιμος μόνο σε web.{"\n"}
        {venues.length} χώροι βρέθηκαν.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    padding: 32,
  },
  title: {
    fontSize: 18,
    fontFamily: "Nunito_700Bold",
  },
  sub: {
    fontSize: 14,
    fontFamily: "Nunito_400Regular",
    textAlign: "center",
    lineHeight: 22,
  },
});
