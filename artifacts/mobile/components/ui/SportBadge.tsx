import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Colors } from "@/constants/colors";
import { useColorScheme } from "react-native";

type SportType = "FOOTBALL_5X5" | "FOOTBALL_7X7" | "FOOTBALL_11X11" | "TENNIS" | "PADEL" | "BASKETBALL";

const SPORT_LABELS: Record<SportType, string> = {
  FOOTBALL_5X5: "Ποδόσφαιρο 5x5",
  FOOTBALL_7X7: "Ποδόσφαιρο 7x7",
  FOOTBALL_11X11: "Ποδόσφαιρο 11x11",
  TENNIS: "Τένις",
  PADEL: "Padel",
  BASKETBALL: "Μπάσκετ",
};

const SPORT_SHORT: Record<SportType, string> = {
  FOOTBALL_5X5: "5x5",
  FOOTBALL_7X7: "7x7",
  FOOTBALL_11X11: "11x11",
  TENNIS: "Τένις",
  PADEL: "Padel",
  BASKETBALL: "Μπάσκετ",
};

interface SportBadgeProps {
  sport: SportType | string;
  short?: boolean;
  size?: "sm" | "md";
}

export function SportBadge({ sport, short = false, size = "md" }: SportBadgeProps) {
  const colorScheme = useColorScheme();
  const sportKey = sport as SportType;
  const color = Colors.sports[sportKey] || Colors.primary;
  const bgColor = Colors.sportsBg[sportKey] || "#E5E7EB";
  const label = short ? (SPORT_SHORT[sportKey] || sport) : (SPORT_LABELS[sportKey] || sport);

  return (
    <View style={[styles.badge, { backgroundColor: bgColor }, size === "sm" && styles.sm]}>
      <Text style={[styles.text, { color }, size === "sm" && styles.textSm]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: "flex-start",
  },
  sm: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  text: {
    fontSize: 12,
    fontFamily: "Nunito_700Bold",
  },
  textSm: {
    fontSize: 10,
  },
});
