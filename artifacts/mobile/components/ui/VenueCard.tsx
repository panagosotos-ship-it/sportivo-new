import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  useColorScheme,
  Dimensions,
} from "react-native";
import { router } from "expo-router";
import { Ionicons, Feather } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { SportBadge } from "./SportBadge";
import { useShare } from "@/hooks/useShare";

const { width } = Dimensions.get("window");

interface VenueSummary {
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
}

interface VenueCardProps {
  venue: VenueSummary;
  onFavorite?: (venueId: number, isFav: boolean) => void;
  compact?: boolean;
}

export function VenueCard({ venue, onFavorite, compact = false }: VenueCardProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;
  const { shareVenue } = useShare();

  const cardWidth = compact ? width * 0.64 : "100%";
  const imgHeight = compact ? 150 : 180;

  const ratingColor = venue.avgRating >= 9
    ? "#16A34A"
    : venue.avgRating >= 8
    ? "#22C55E"
    : venue.avgRating >= 7
    ? Colors.accent
    : "#F59E0B";

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: theme.card, width: cardWidth as any }]}
      activeOpacity={0.92}
      onPress={() => router.push(`/venue/${venue.slug}` as any)}
    >
      <View style={[styles.imageContainer, { height: imgHeight }]}>
        {venue.primaryImage ? (
          <Image source={{ uri: venue.primaryImage }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={[styles.imagePlaceholder, { backgroundColor: Colors.primary + "20" }]}>
            <Ionicons name="football" size={40} color={Colors.primary} />
          </View>
        )}

        {/* Gradient overlay */}
        <View style={styles.imageOverlay} />

        {/* Rating badge — top left */}
        <View style={[styles.ratingBadge, { backgroundColor: ratingColor }]}>
          <Text style={styles.ratingBadgeText}>{venue.avgRating.toFixed(1)}</Text>
        </View>

        {/* Favorite button — top right */}
        {onFavorite && (
          <TouchableOpacity
            style={styles.heartBtn}
            onPress={() => onFavorite(venue.id, !venue.isFavorited)}
          >
            <Ionicons
              name={venue.isFavorited ? "heart" : "heart-outline"}
              size={20}
              color={venue.isFavorited ? "#EF4444" : "#fff"}
            />
          </TouchableOpacity>
        )}

        {/* Price badge — bottom left */}
        {venue.minPrice !== undefined && venue.minPrice > 0 && (
          <View style={styles.priceBadge}>
            <Text style={styles.priceText}>€{venue.minPrice}/ώρα</Text>
          </View>
        )}
      </View>

      <View style={styles.content}>
        {/* Sports row */}
        <View style={styles.sportsRow}>
          {venue.sports.slice(0, 2).map((sport) => (
            <SportBadge key={sport} sport={sport} short size="sm" />
          ))}
          {venue.sports.length > 2 && (
            <Text style={[styles.moreSports, { color: theme.textMuted }]}>+{venue.sports.length - 2}</Text>
          )}
        </View>

        <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
          {venue.name}
        </Text>

        <View style={styles.bottomRow}>
          <View style={styles.locationRow}>
            <Feather name="map-pin" size={11} color={theme.textMuted} />
            <Text style={[styles.location, { color: theme.textMuted }]} numberOfLines={1}>
              {venue.city}
            </Text>
          </View>
          <View style={styles.rightRow}>
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((i) => (
                <Ionicons
                  key={i}
                  name={i <= Math.round(venue.avgRating / 2) ? "star" : "star-outline"}
                  size={10}
                  color={Colors.accent}
                />
              ))}
              <Text style={[styles.reviewCount, { color: theme.textMuted }]}>({venue.reviewCount})</Text>
            </View>
            <TouchableOpacity
              style={styles.shareBtn}
              onPress={(e) => {
                e.stopPropagation?.();
                shareVenue({ name: venue.name, address: venue.address, slug: venue.slug });
              }}
            >
              <Feather name="share-2" size={14} color={theme.textMuted} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.10,
    shadowRadius: 10,
    elevation: 4,
  },
  imageContainer: {
    position: "relative",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  imagePlaceholder: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  imageOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.08)",
  },
  ratingBadge: {
    position: "absolute",
    top: 10,
    left: 10,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  ratingBadgeText: {
    color: "#fff",
    fontSize: 13,
    fontFamily: "Nunito_800ExtraBold",
  },
  heartBtn: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(0,0,0,0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  priceBadge: {
    position: "absolute",
    bottom: 10,
    left: 10,
    backgroundColor: Colors.primary,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  priceText: {
    color: "#fff",
    fontSize: 11,
    fontFamily: "Nunito_700Bold",
  },
  content: {
    padding: 12,
    gap: 5,
  },
  sportsRow: {
    flexDirection: "row",
    gap: 4,
    flexWrap: "wrap",
  },
  name: {
    fontSize: 15,
    fontFamily: "Nunito_700Bold",
  },
  bottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    flex: 1,
  },
  location: {
    fontSize: 12,
    fontFamily: "Nunito_400Regular",
  },
  rightRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  starsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 1,
  },
  shareBtn: {
    padding: 4,
  },
  reviewCount: {
    fontSize: 10,
    fontFamily: "Nunito_400Regular",
    marginLeft: 2,
  },
  moreSports: {
    fontSize: 10,
    fontFamily: "Nunito_400Regular",
    alignSelf: "center",
  },
});
