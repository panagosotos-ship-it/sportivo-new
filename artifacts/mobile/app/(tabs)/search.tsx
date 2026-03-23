import React, { useState, useEffect, useCallback } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput,
  useColorScheme, Platform, ActivityIndicator, FlatList,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams } from "expo-router";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Colors } from "@/constants/colors";
import { VenueCard } from "@/components/ui/VenueCard";
import { buildApiUrl } from "@/hooks/useApi";
import { useLocation } from "@/hooks/useLocation";
import { useAuth } from "@/context/AuthContext";
import { VenueMapView } from "@/components/map/VenueMapView";
import { useLanguage } from "@/context/LanguageContext";

type ViewMode = "list" | "map";

export default function SearchScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const { isAuthenticated, token } = useAuth();
  const { t } = useLanguage();
  const queryClient = useQueryClient();

  const SPORTS = [
    { key: "FOOTBALL_5X5", label: t("sport_short_FOOTBALL_5X5") },
    { key: "FOOTBALL_7X7", label: t("sport_short_FOOTBALL_7X7") },
    { key: "FOOTBALL_11X11", label: t("sport_short_FOOTBALL_11X11") },
    { key: "TENNIS", label: t("sport_short_TENNIS") },
    { key: "PADEL", label: t("sport_short_PADEL") },
    { key: "BASKETBALL", label: t("sport_short_BASKETBALL") },
  ];

  const [query, setQuery] = useState("");
  const [selectedSport, setSelectedSport] = useState<string>(String(params.sport || ""));
  const [viewMode, setViewMode] = useState<ViewMode>("list");

  const { location, requestLocation } = useLocation();

  useEffect(() => {
    if (params.sport) setSelectedSport(String(params.sport));
  }, [params.sport]);

  const { data: venueData, isLoading: venuesLoading } = useQuery({
    queryKey: ["venues", query, selectedSport],
    queryFn: async () => {
      const searchParams = new URLSearchParams();
      if (query) searchParams.set("q", query);
      if (selectedSport) searchParams.set("sport", selectedSport);
      searchParams.set("limit", "50");
      const res = await fetch(buildApiUrl(`/venues?${searchParams}`), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      return res.json();
    },
    staleTime: 10000,
  });

  const { data: gamesData } = useQuery({
    queryKey: ["games-map", selectedSport],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedSport) params.set("sport", selectedSport);
      params.set("limit", "50");
      const res = await fetch(buildApiUrl(`/games?${params}`), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      return res.json();
    },
    staleTime: 10000,
    enabled: viewMode === "map",
  });

  const favMutation = useMutation({
    mutationFn: async ({ venueId, isFav }: { venueId: number; isFav: boolean }) => {
      const res = await fetch(buildApiUrl(`/favorites/${venueId}`), {
        method: isFav ? "DELETE" : "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["venues"] }),
  });

  const handleFavorite = useCallback((venueId: number, isFav: boolean) => {
    favMutation.mutate({ venueId, isFav });
  }, [favMutation]);

  const handleRequestLocation = useCallback(async () => {
    await requestLocation();
  }, [requestLocation]);

  const venues = (venueData?.venues || []).map((v: any) => ({
    ...v,
    latitude: v.latitude ?? null,
    longitude: v.longitude ?? null,
  }));

  const games = (gamesData?.games || []).map((g: any) => ({
    ...g,
    latitude: g.latitude ?? null,
    longitude: g.longitude ?? null,
  }));

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, backgroundColor: theme.backgroundSecondary }]}>
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: theme.text }]}>{t("search_title")}</Text>
          <View style={[styles.viewToggle, { backgroundColor: theme.background, borderColor: theme.border }]}>
            <TouchableOpacity
              style={[styles.toggleBtn, viewMode === "list" && styles.toggleActive]}
              onPress={() => setViewMode("list")}
            >
              <Feather name="list" size={16} color={viewMode === "list" ? "#fff" : theme.textMuted} />
              <Text style={[styles.toggleText, { color: viewMode === "list" ? "#fff" : theme.textMuted }]}>
                {t("search_list")}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.toggleBtn, viewMode === "map" && styles.toggleActive]}
              onPress={() => setViewMode("map")}
            >
              <Feather name="map" size={16} color={viewMode === "map" ? "#fff" : theme.textMuted} />
              <Text style={[styles.toggleText, { color: viewMode === "map" ? "#fff" : theme.textMuted }]}>
                {t("search_map")}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.searchRow}>
          <View style={[styles.searchBar, { backgroundColor: theme.background, borderColor: theme.border, flex: 1 }]}>
            <Feather name="search" size={18} color={theme.textMuted} />
            <TextInput
              style={[styles.searchInput, { color: theme.text }]}
              placeholder={t("search_placeholder")}
              placeholderTextColor={theme.textMuted}
              value={query}
              onChangeText={setQuery}
              returnKeyType="search"
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => setQuery("")}>
                <Feather name="x" size={18} color={theme.textMuted} />
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity
            style={[
              styles.locationBtn,
              { backgroundColor: location.coords ? Colors.primary : theme.background, borderColor: location.coords ? Colors.primary : theme.border },
            ]}
            onPress={handleRequestLocation}
          >
            {location.loading ? (
              <ActivityIndicator size="small" color={location.coords ? "#fff" : Colors.primary} />
            ) : (
              <Feather
                name="crosshair"
                size={18}
                color={location.coords ? "#fff" : Colors.primary}
              />
            )}
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.sportsFilter}>
          <TouchableOpacity
            style={[
              styles.filterPill,
              !selectedSport && { backgroundColor: Colors.primary, borderColor: Colors.primary },
              { borderColor: theme.border },
            ]}
            onPress={() => setSelectedSport("")}
          >
            <Text style={[styles.filterText, { color: !selectedSport ? "#fff" : theme.textSecondary }]}>
              {t("common_all")}
            </Text>
          </TouchableOpacity>
          {SPORTS.map((s) => (
            <TouchableOpacity
              key={s.key}
              style={[
                styles.filterPill,
                selectedSport === s.key && { backgroundColor: Colors.primary, borderColor: Colors.primary },
                { borderColor: theme.border },
              ]}
              onPress={() => setSelectedSport(selectedSport === s.key ? "" : s.key)}
            >
              <Text style={[styles.filterText, { color: selectedSport === s.key ? "#fff" : theme.textSecondary }]}>
                {s.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {viewMode === "list" && (
          <Text style={[styles.resultsCount, { color: theme.textMuted }]}>
            {venuesLoading ? t("search_loading") : `${venueData?.total || 0} ${t("search_courts_found")}`}
          </Text>
        )}
        {viewMode === "map" && location.error === "denied" && (
          <Text style={[styles.resultsCount, { color: "#EF4444" }]}>
            {t("search_location_denied")}
          </Text>
        )}
      </View>

      {viewMode === "list" ? (
        venuesLoading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={Colors.primary} size="large" />
          </View>
        ) : venues.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="search-outline" size={60} color={theme.textMuted} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>{t("search_no_results")}</Text>
            <Text style={[styles.emptyText, { color: theme.textMuted }]}>
              {t("search_try_different")}
            </Text>
            <TouchableOpacity
              style={[styles.clearBtn, { backgroundColor: Colors.primary }]}
              onPress={() => { setQuery(""); setSelectedSport(""); }}
            >
              <Text style={styles.clearBtnText}>{t("search_clear_filters")}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={venues}
            keyExtractor={(item: any) => item.id.toString()}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <VenueCard
                venue={item}
                onFavorite={isAuthenticated ? handleFavorite : undefined}
              />
            )}
          />
        )
      ) : (
        <VenueMapView
          venues={venues}
          games={games}
          userLocation={location.coords}
          onRequestLocation={handleRequestLocation}
          showGames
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
    gap: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    fontSize: 28,
    fontFamily: "Nunito_800ExtraBold",
  },
  viewToggle: {
    flexDirection: "row",
    borderRadius: 10,
    borderWidth: 1,
    overflow: "hidden",
  },
  toggleBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  toggleActive: {
    backgroundColor: Colors.primary,
  },
  toggleText: {
    fontSize: 13,
    fontFamily: "Nunito_600SemiBold",
  },
  searchRow: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Nunito_400Regular",
  },
  locationBtn: {
    width: 46,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  sportsFilter: {
    marginHorizontal: -20,
    paddingHorizontal: 20,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: 8,
  },
  filterText: {
    fontSize: 13,
    fontFamily: "Nunito_600SemiBold",
  },
  resultsCount: {
    fontSize: 12,
    fontFamily: "Nunito_400Regular",
  },
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: "Nunito_700Bold",
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Nunito_400Regular",
    textAlign: "center",
  },
  clearBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 8,
  },
  clearBtnText: {
    color: "#fff",
    fontSize: 14,
    fontFamily: "Nunito_700Bold",
  },
  list: {
    padding: 20,
    gap: 14,
    paddingBottom: 100,
  },
});
