import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";

interface StarRatingProps {
  rating: number;
  maxRating?: number;
  size?: number;
  interactive?: boolean;
  onRate?: (rating: number) => void;
  showLabel?: boolean;
  reviewCount?: number;
}

export function StarRating({
  rating,
  maxRating = 5,
  size = 14,
  interactive = false,
  onRate,
  showLabel = false,
  reviewCount,
}: StarRatingProps) {
  return (
    <View style={styles.container}>
      {Array.from({ length: maxRating }).map((_, i) => {
        const filled = i < Math.floor(rating);
        const half = !filled && i < rating;

        if (interactive) {
          return (
            <TouchableOpacity key={i} onPress={() => onRate?.(i + 1)}>
              <Ionicons
                name={i < rating ? "star" : "star-outline"}
                size={size}
                color={i < rating ? "#F59E0B" : "#D1D5DB"}
              />
            </TouchableOpacity>
          );
        }

        return (
          <Ionicons
            key={i}
            name={filled ? "star" : half ? "star-half" : "star-outline"}
            size={size}
            color={filled || half ? "#F59E0B" : "#D1D5DB"}
          />
        );
      })}
      {showLabel && (
        <Text style={[styles.label, { fontSize: size - 2 }]}>
          {rating.toFixed(1)}
          {reviewCount !== undefined && ` (${reviewCount})`}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  label: {
    color: "#6B7280",
    fontFamily: "Nunito_600SemiBold",
    marginLeft: 4,
  },
});
