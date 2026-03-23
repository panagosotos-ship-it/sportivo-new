import React from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, Image, useColorScheme,
} from "react-native";
import { router } from "expo-router";
import { Feather, Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { SportBadge } from "@/components/ui/SportBadge";
import { useShare } from "@/hooks/useShare";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { buildApiUrl } from "@/hooks/useApi";
import { useAuth } from "@/context/AuthContext";

export interface MapVenue {
  id: number;
  slug: string;
  name: string;
  address: string;
  city: string;
  avgRating: number;
  reviewCount: number;
  minPrice?: number;
  sports: string[];
  primaryImage?: string | null;
  isFavorited?: boolean;
  latitude?: number | null;
  longitude?: number | null;
}

interface Props {
  venue: MapVenue;
  onClose: () => void;
}

export function VenuePreviewCard({ venue, onClose }: Props) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;
  const { shareVenue } = useShare();
  const { isAuthenticated, token } = useAuth();
  const queryClient = useQueryClient();

  const favMutation = useMutation({
    mutationFn: async ({ venueId, isFav }: { venueId: number; isFav: boolean }) => {
      const res = await fetch(buildApiUrl(`/favorites/${venueId}`), {
        method: isFav ? "DELETE" : "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["venues"] });
      queryClient.invalidateQueries({ queryKey: ["venues-map"] });
    },
  });

  const ratingColor = venue.avgRating >= 4.5 ? "#16A34A" : venue.avgRating >= 4 ? "#22C55E" : Colors.accent;

  return (
    <View style={[styles.card, { backgroundColor: theme.card }]}>
      <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
        <Feather name="x" size={16} color={theme.textMuted} />
      </TouchableOpacity>

      <TouchableOpacity
        activeOpacity={0.92}
        onPress={() => { onClose(); router.push(`/venue/${venue.slug}` as any); }}
      >
        {venue.primaryImage ? (
          <Image source={{ uri: venue.primaryImage }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={[styles.imagePlaceholder, { backgroundColor: Colors.primary + "20" }]}>
            <Ionicons name="football" size={32} color={Colors.primary} />
          </View>
        )}

        <View style={[styles.ratingBadge, { backgroundColor: ratingColor }]}>
          <Text style={styles.ratingText}>{venue.avgRating.toFixed(1)}</Text>
        </View>

        <View style={styles.content}>
          <View style={styles.sportsRow}>
            {venue.sports.slice(0, 2).map((s) => (
              <SportBadge key={s} sport={s} short size="sm" />
            ))}
          </View>
          <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
            {venue.name}
          </Text>
          <View style={styles.locationRow}>
            <Feather name="map-pin" size={11} color={theme.textMuted} />
            <Text style={[styles.address, { color: theme.textMuted }]} numberOfLines={1}>
              {venue.city}
            </Text>
          </View>
          {venue.minPrice !== undefined && venue.minPrice > 0 && (
            <Text style={[styles.price, { color: Colors.primary }]}>
              από €{venue.minPrice.toFixed(0)}/ώρα
            </Text>
          )}
        </View>
      </TouchableOpacity>

      <View style={[styles.actions, { borderTopColor: theme.border }]}>
        {isAuthenticated && (
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => favMutation.mutate({ venueId: venue.id, isFav: !!venue.isFavorited })}
          >
            <Ionicons
              name={venue.isFavorited ? "heart" : "heart-outline"}
              size={20}
              color={venue.isFavorited ? "#EF4444" : theme.textMuted}
            />
            <Text style={[styles.actionText, { color: theme.textMuted }]}>
              {venue.isFavorited ? "Αποθηκεύτηκε" : "Αποθήκευση"}
            </Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => shareVenue({ name: venue.name, address: venue.address, slug: venue.slug })}
        >
          <Feather name="share-2" size={18} color={theme.textMuted} />
          <Text style={[styles.actionText, { color: theme.textMuted }]}>Κοινοποίηση</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.openBtn, { backgroundColor: Colors.primary }]}
          onPress={() => { onClose(); router.push(`/venue/${venue.slug}` as any); }}
        >
          <Text style={styles.openBtnText}>Άνοιγμα</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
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
    backgroundColor: "rgba(0,0,0,0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  image: {
    width: "100%",
    height: 130,
  },
  imagePlaceholder: {
    width: "100%",
    height: 130,
    alignItems: "center",
    justifyContent: "center",
  },
  ratingBadge: {
    position: "absolute",
    top: 8,
    left: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  ratingText: {
    color: "#fff",
    fontSize: 12,
    fontFamily: "Nunito_800ExtraBold",
  },
  content: {
    padding: 12,
    gap: 4,
  },
  sportsRow: {
    flexDirection: "row",
    gap: 4,
    marginBottom: 2,
  },
  name: {
    fontSize: 15,
    fontFamily: "Nunito_700Bold",
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  address: {
    fontSize: 12,
    fontFamily: "Nunito_400Regular",
  },
  price: {
    fontSize: 13,
    fontFamily: "Nunito_700Bold",
    marginTop: 2,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    borderTopWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    flex: 1,
  },
  actionText: {
    fontSize: 11,
    fontFamily: "Nunito_600SemiBold",
  },
  openBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
  },
  openBtnText: {
    color: "#fff",
    fontSize: 12,
    fontFamily: "Nunito_700Bold",
  },
});
