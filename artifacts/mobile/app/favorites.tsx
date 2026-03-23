import React from "react";
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, useColorScheme, ActivityIndicator,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Colors } from "@/constants/colors";
import { buildApiUrl } from "@/hooks/useApi";
import { useAuth } from "@/context/AuthContext";
import { VenueCard } from "@/components/ui/VenueCard";

export default function FavoritesScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const { token } = useAuth();
  const queryClient = useQueryClient();

  const { data: favorites, isLoading } = useQuery({
    queryKey: ["favorites"],
    queryFn: async () => {
      const res = await fetch(buildApiUrl("/favorites"), {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.json();
    },
  });

  const removeFav = useMutation({
    mutationFn: async (venueId: number) => {
      await fetch(buildApiUrl(`/favorites/${venueId}`), {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["favorites"] }),
  });

  const venues = (favorites || []).map((f: any) => f.venue || f);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Feather name="arrow-left" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.text }]}>Αγαπημένα</Text>
        <View style={{ width: 24 }} />
      </View>

      {isLoading ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : venues.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="heart-outline" size={60} color={theme.textMuted} />
          <Text style={[styles.emptyTitle, { color: theme.text }]}>Δεν έχεις αγαπημένα</Text>
          <Text style={[styles.emptyText, { color: theme.textMuted }]}>
            Πάτα ❤️ σε ένα γήπεδο για να το αποθηκεύσεις εδώ
          </Text>
          <TouchableOpacity
            style={[styles.searchBtn, { backgroundColor: Colors.primary }]}
            onPress={() => router.push("/(tabs)/search" as any)}
          >
            <Text style={styles.searchBtnText}>Αναζήτηση Γηπέδων</Text>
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
              venue={{ ...item, isFavorited: true }}
              onFavorite={(id) => removeFav.mutate(id)}
            />
          )}
          ListFooterComponent={<View style={{ height: 100 }} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center", gap: 14,
    paddingHorizontal: 20, paddingBottom: 16,
  },
  title: { flex: 1, textAlign: "center", fontSize: 20, fontFamily: "Nunito_800ExtraBold" },
  loading: { flex: 1, alignItems: "center", justifyContent: "center" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, paddingHorizontal: 40 },
  emptyTitle: { fontSize: 18, fontFamily: "Nunito_700Bold" },
  emptyText: { fontSize: 14, fontFamily: "Nunito_400Regular", textAlign: "center" },
  searchBtn: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: 10, marginTop: 8 },
  searchBtnText: { color: "#fff", fontSize: 14, fontFamily: "Nunito_700Bold" },
  list: { padding: 20, gap: 14 },
});
