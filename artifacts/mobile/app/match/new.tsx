import React, { useEffect, useState } from "react";
import {
  View, Text, StyleSheet, ActivityIndicator, useColorScheme, Alert,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { Colors } from "@/constants/colors";
import { buildApiUrl } from "@/hooks/useApi";
import { useAuth } from "@/context/AuthContext";

export default function NewMatchScreen() {
  const { bookingId, gameId } = useLocalSearchParams<{ bookingId?: string; gameId?: string }>();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;
  const { token } = useAuth();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function createMatch() {
      try {
        let url = "";
        if (bookingId) {
          url = buildApiUrl(`/matches/from-booking/${bookingId}`);
        } else if (gameId) {
          url = buildApiUrl(`/matches/from-game/${gameId}`);
        } else {
          setError("Δεν βρέθηκε κράτηση ή παιχνίδι.");
          return;
        }

        const res = await fetch(url, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        });
        const data = await res.json();

        if (!res.ok) {
          setError(data.message || "Σφάλμα κατά τη δημιουργία αγώνα.");
          return;
        }

        router.replace(`/match/${data.id}` as any);
      } catch (e) {
        setError("Αδύνατη η σύνδεση με τον server.");
      }
    }

    if (token) {
      createMatch();
    }
  }, [token, bookingId, gameId]);

  if (error) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <Text style={[styles.errorText, { color: "#EF4444" }]}>{error}</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ActivityIndicator size="large" color={Colors.primary} />
      <Text style={[styles.loadingText, { color: theme.textMuted }]}>Δημιουργία αρχείου αγώνα...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16 },
  loadingText: { fontSize: 15, fontFamily: "Nunito_400Regular" },
  errorText: { fontSize: 15, fontFamily: "Nunito_600SemiBold", textAlign: "center", paddingHorizontal: 40 },
});
