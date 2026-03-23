import React, { useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Image,
  useColorScheme, Platform, ActivityIndicator, Dimensions, Alert,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Colors } from "@/constants/colors";
import { SportBadge } from "@/components/ui/SportBadge";
import { StarRating } from "@/components/ui/StarRating";
import { buildApiUrl } from "@/hooks/useApi";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { useShare } from "@/hooks/useShare";
import type { TranslationKey } from "@/constants/translations/el";

const { width } = Dimensions.get("window");

export default function VenueDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const { isAuthenticated, token } = useAuth();
  const { t } = useLanguage();
  const queryClient = useQueryClient();

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const { shareVenue } = useShare();

  const surfaceLabel = (surface: string): string => {
    const key = `surface_${surface}` as TranslationKey;
    return t(key) || surface;
  };

  const shoesLabel = (surface: string, customShoes?: string | null): string => {
    if (customShoes) return customShoes;
    const key = `shoes_${surface}` as TranslationKey;
    return t(key) || "";
  };

  const amenityLabel = (amenity: string): string => {
    const key = `amenity_${amenity}` as TranslationKey;
    return t(key) || amenity;
  };

  const { data: venue, isLoading } = useQuery({
    queryKey: ["venue", slug],
    queryFn: async () => {
      const res = await fetch(buildApiUrl(`/venues/${slug}`), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      return res.json();
    },
    enabled: !!slug,
  });

  const favMutation = useMutation({
    mutationFn: async ({ venueId, isFav }: { venueId: number; isFav: boolean }) => {
      const res = await fetch(buildApiUrl(`/favorites/${venueId}`), {
        method: isFav ? "DELETE" : "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["venue", slug] }),
  });

  if (isLoading) {
    return (
      <View style={[styles.container, styles.loading, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (!venue || venue.error) {
    return (
      <View style={[styles.container, styles.loading, { backgroundColor: theme.background }]}>
        <Text style={{ color: theme.text, fontSize: 16, fontFamily: "Nunito_400Regular" }}>
          {t("venue_not_found")}
        </Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={{ color: Colors.primary, marginTop: 12 }}>← {t("common_back")}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Image Gallery */}
        <View style={styles.gallery}>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => {
              const idx = Math.round(e.nativeEvent.contentOffset.x / width);
              setActiveImageIdx(idx);
            }}
          >
            {venue.images && venue.images.length > 0 ? (
              venue.images.map((img: any, i: number) => (
                <Image key={i} source={{ uri: img.url }} style={styles.galleryImage} />
              ))
            ) : (
              <View style={[styles.galleryImage, styles.galleryPlaceholder]}>
                <Ionicons name="football" size={60} color={Colors.primary} />
              </View>
            )}
          </ScrollView>

          <TouchableOpacity
            style={[styles.backBtn, { top: insets.top + 12 }]}
            onPress={() => router.back()}
          >
            <Feather name="arrow-left" size={22} color="#fff" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.shareBtn, { top: insets.top + 12, right: isAuthenticated ? 68 : 16 }]}
            onPress={() => venue && shareVenue({ name: venue.name, address: venue.address, slug: venue.slug })}
          >
            <Feather name="share-2" size={20} color="#fff" />
          </TouchableOpacity>

          {isAuthenticated && (
            <TouchableOpacity
              style={[styles.favBtn, { top: insets.top + 12 }]}
              onPress={() => favMutation.mutate({ venueId: venue.id, isFav: venue.isFavorited })}
            >
              <Ionicons
                name={venue.isFavorited ? "heart" : "heart-outline"}
                size={22}
                color={venue.isFavorited ? "#EF4444" : "#fff"}
              />
            </TouchableOpacity>
          )}

          {venue.images && venue.images.length > 1 && (
            <View style={styles.dotsRow}>
              {venue.images.map((_: any, i: number) => (
                <View
                  key={i}
                  style={[styles.dot, { backgroundColor: i === activeImageIdx ? "#fff" : "rgba(255,255,255,0.5)" }]}
                />
              ))}
            </View>
          )}
        </View>

        {/* Venue Info */}
        <View style={[styles.infoSection, { backgroundColor: theme.backgroundSecondary }]}>
          <View style={styles.sportsRow}>
            {venue.sports?.map((sport: string) => (
              <SportBadge key={sport} sport={sport} />
            ))}
          </View>

          <Text style={[styles.venueName, { color: theme.text }]}>{venue.name}</Text>

          <View style={styles.locationRow}>
            <Feather name="map-pin" size={14} color={theme.textMuted} />
            <Text style={[styles.locationText, { color: theme.textMuted }]}>{venue.address}, {venue.city}</Text>
          </View>

          <View style={styles.ratingRow}>
            <StarRating rating={venue.avgRating || 0} size={16} />
            <Text style={[styles.ratingText, { color: theme.text }]}>
              {(venue.avgRating || 0).toFixed(1)}
            </Text>
            <Text style={[styles.reviewCount, { color: theme.textMuted }]}>
              ({venue.reviewCount || 0} {t("common_reviews")})
            </Text>
          </View>

          {venue.description && (
            <Text style={[styles.description, { color: theme.textSecondary }]}>
              {venue.description}
            </Text>
          )}

          <View style={styles.contactRow}>
            {venue.phone && (
              <TouchableOpacity style={[styles.contactBtn, { borderColor: Colors.primary }]}>
                <Feather name="phone" size={16} color={Colors.primary} />
                <Text style={[styles.contactText, { color: Colors.primary }]}>{venue.phone}</Text>
              </TouchableOpacity>
            )}
            {venue.website && (
              <TouchableOpacity style={[styles.contactBtn, { borderColor: theme.border }]}>
                <Feather name="globe" size={16} color={theme.textSecondary} />
                <Text style={[styles.contactText, { color: theme.textSecondary }]}>{t("common_website")}</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Courts */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>{t("venue_courts_prices")}</Text>
          {venue.courts?.map((court: any) => (
            <TouchableOpacity
              key={court.id}
              style={[styles.courtCard, { backgroundColor: theme.card, borderColor: theme.border }]}
              onPress={() => {
                if (!isAuthenticated) {
                  Alert.alert(t("venue_login_required"), t("venue_login_to_book"), [
                    { text: t("common_cancel") },
                    { text: t("common_login"), onPress: () => router.push("/(auth)/login" as any) },
                  ]);
                  return;
                }
                router.push(`/venue/${slug}/book/${court.id}` as any);
              }}
            >
              <View style={styles.courtTop}>
                <View style={styles.courtInfo}>
                  <Text style={[styles.courtName, { color: theme.text }]}>{court.name}</Text>
                  <View style={styles.courtMeta}>
                    <SportBadge sport={court.sport} short size="sm" />
                    {court.surface && (
                      <Text style={[styles.courtSurface, { color: theme.textMuted }]}>
                        {surfaceLabel(court.surface)}
                      </Text>
                    )}
                    {court.isIndoor && (
                      <View style={[styles.indoorBadge, { backgroundColor: Colors.accent + "20" }]}>
                        <Text style={[styles.indoorText, { color: Colors.accent }]}>{t("common_indoor")}</Text>
                      </View>
                    )}
                  </View>
                </View>
                <TouchableOpacity
                  style={[styles.bookBtn, { backgroundColor: Colors.primary }]}
                  onPress={() => {
                    if (!isAuthenticated) {
                      router.push("/(auth)/login" as any);
                      return;
                    }
                    router.push(`/venue/${slug}/book/${court.id}` as any);
                  }}
                >
                  <Text style={styles.bookBtnText}>{t("venue_book_court")}</Text>
                </TouchableOpacity>
              </View>

              {/* Shoes & surface info */}
              {court.surface && (
                <View style={[styles.shoesBlock, { backgroundColor: theme.background }]}>
                  <View style={styles.shoesRow}>
                    <Feather name="layers" size={13} color={Colors.primary} />
                    <Text style={[styles.shoesLabel, { color: theme.textMuted }]}>{t("venue_surface")}:</Text>
                    <Text style={[styles.shoesValue, { color: theme.text }]}>{surfaceLabel(court.surface)}</Text>
                  </View>
                  <View style={styles.shoesRow}>
                    <Feather name="shopping-bag" size={13} color={Colors.accent} />
                    <Text style={[styles.shoesLabel, { color: theme.textMuted }]}>{t("venue_shoes")}:</Text>
                    <Text style={[styles.shoesValue, { color: theme.text }]} numberOfLines={2}>
                      {shoesLabel(court.surface, court.recommendedShoes)}
                    </Text>
                  </View>
                  {court.courtNotes && (
                    <View style={styles.shoesRow}>
                      <Feather name="alert-circle" size={13} color="#F59E0B" />
                      <Text style={[styles.shoesLabel, { color: theme.textMuted }]}>{t("venue_court_notes")}:</Text>
                      <Text style={[styles.shoesValue, { color: theme.text }]} numberOfLines={2}>
                        {court.courtNotes}
                      </Text>
                    </View>
                  )}
                </View>
              )}

              {/* Amenities */}
              {court.amenities && court.amenities.length > 0 && (
                <View style={styles.amenitiesRow}>
                  {court.amenities.slice(0, 4).map((a: string) => (
                    <View key={a} style={[styles.amenity, { backgroundColor: theme.background }]}>
                      <Text style={[styles.amenityText, { color: theme.textSecondary }]}>
                        {amenityLabel(a)}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>

        {/* Reviews */}
        {venue.recentReviews && venue.recentReviews.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>{t("venue_reviews")}</Text>
            {venue.recentReviews.slice(0, 3).map((review: any) => (
              <View key={review.id} style={[styles.reviewCard, { backgroundColor: theme.card }]}>
                <View style={styles.reviewHeader}>
                  <View style={[styles.reviewAvatar, { backgroundColor: Colors.primary + "20" }]}>
                    <Text style={[styles.reviewAvatarText, { color: Colors.primary }]}>
                      {review.reviewerName?.[0] || "?"}
                    </Text>
                  </View>
                  <View>
                    <Text style={[styles.reviewerName, { color: theme.text }]}>{review.reviewerName}</Text>
                    <StarRating rating={review.rating} size={12} />
                  </View>
                </View>
                {review.comment && (
                  <Text style={[styles.reviewComment, { color: theme.textSecondary }]}>
                    {review.comment}
                  </Text>
                )}
              </View>
            ))}
          </View>
        )}

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Bottom CTA */}
      <View style={[styles.bottomCta, { backgroundColor: theme.backgroundSecondary, paddingBottom: insets.bottom + 12 }]}>
        {venue.minPrice && (
          <View>
            <Text style={[styles.fromLabel, { color: theme.textMuted }]}>{t("venue_from")}</Text>
            <Text style={[styles.priceDisplay, { color: Colors.primary }]}>€{venue.minPrice}{t("venue_per_hour")}</Text>
          </View>
        )}
        <TouchableOpacity
          style={[styles.ctaBtn, { backgroundColor: Colors.primary }]}
          onPress={() => {
            if (!isAuthenticated) {
              router.push("/(auth)/login" as any);
              return;
            }
            if (venue.courts && venue.courts.length > 0) {
              router.push(`/venue/${slug}/book/${venue.courts[0].id}` as any);
            }
          }}
        >
          <Text style={styles.ctaBtnText}>{t("venue_book_venue")}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loading: { alignItems: "center", justifyContent: "center" },
  gallery: { position: "relative", height: 280 },
  galleryImage: { width, height: 280, resizeMode: "cover" },
  galleryPlaceholder: { backgroundColor: Colors.primary + "20", alignItems: "center", justifyContent: "center" },
  backBtn: {
    position: "absolute", left: 16, width: 40, height: 40,
    borderRadius: 20, backgroundColor: "rgba(0,0,0,0.4)",
    alignItems: "center", justifyContent: "center",
  },
  shareBtn: {
    position: "absolute", width: 40, height: 40,
    borderRadius: 20, backgroundColor: "rgba(0,0,0,0.4)",
    alignItems: "center", justifyContent: "center",
  },
  favBtn: {
    position: "absolute", right: 16, width: 40, height: 40,
    borderRadius: 20, backgroundColor: "rgba(0,0,0,0.4)",
    alignItems: "center", justifyContent: "center",
  },
  dotsRow: {
    position: "absolute", bottom: 12, left: 0, right: 0,
    flexDirection: "row", justifyContent: "center", gap: 6,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  infoSection: { padding: 20, gap: 10 },
  sportsRow: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  venueName: { fontSize: 24, fontFamily: "Nunito_800ExtraBold", lineHeight: 32 },
  locationRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  locationText: { fontSize: 13, fontFamily: "Nunito_400Regular", flex: 1 },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  ratingText: { fontSize: 16, fontFamily: "Nunito_700Bold" },
  reviewCount: { fontSize: 13, fontFamily: "Nunito_400Regular" },
  description: { fontSize: 14, fontFamily: "Nunito_400Regular", lineHeight: 22 },
  contactRow: { flexDirection: "row", gap: 10, marginTop: 4 },
  contactBtn: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
  contactText: { fontSize: 13, fontFamily: "Nunito_600SemiBold" },
  section: { padding: 20, gap: 12 },
  sectionTitle: { fontSize: 20, fontFamily: "Nunito_800ExtraBold" },
  courtCard: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 10 },
  courtTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  courtInfo: { flex: 1, gap: 6 },
  courtName: { fontSize: 15, fontFamily: "Nunito_700Bold" },
  courtMeta: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" },
  courtSurface: { fontSize: 12, fontFamily: "Nunito_400Regular" },
  indoorBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  indoorText: { fontSize: 11, fontFamily: "Nunito_600SemiBold" },
  bookBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  bookBtnText: { color: "#fff", fontSize: 13, fontFamily: "Nunito_700Bold" },
  shoesBlock: { borderRadius: 10, padding: 10, gap: 6 },
  shoesRow: { flexDirection: "row", alignItems: "flex-start", gap: 6 },
  shoesLabel: { fontSize: 12, fontFamily: "Nunito_600SemiBold", minWidth: 90 },
  shoesValue: { flex: 1, fontSize: 12, fontFamily: "Nunito_400Regular", lineHeight: 18 },
  amenitiesRow: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  amenity: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  amenityText: { fontSize: 11, fontFamily: "Nunito_400Regular" },
  reviewCard: { borderRadius: 12, padding: 14, gap: 8 },
  reviewHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  reviewAvatar: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  reviewAvatarText: { fontSize: 14, fontFamily: "Nunito_800ExtraBold" },
  reviewerName: { fontSize: 14, fontFamily: "Nunito_700Bold" },
  reviewComment: { fontSize: 13, fontFamily: "Nunito_400Regular", lineHeight: 20 },
  bottomCta: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 20, paddingTop: 16,
    borderTopWidth: 1, borderTopColor: "rgba(0,0,0,0.08)",
  },
  fromLabel: { fontSize: 11, fontFamily: "Nunito_400Regular" },
  priceDisplay: { fontSize: 22, fontFamily: "Nunito_800ExtraBold" },
  ctaBtn: { paddingHorizontal: 28, paddingVertical: 14, borderRadius: 12 },
  ctaBtnText: { color: "#fff", fontSize: 16, fontFamily: "Nunito_700Bold" },
});
