import React, { useEffect, useRef, useState, useCallback } from "react";
import { View, StyleSheet, TouchableOpacity, Text, useColorScheme, ActivityIndicator } from "react-native";
import { Feather, Ionicons } from "@expo/vector-icons";
import Constants from "expo-constants";
import { Colors } from "@/constants/colors";
import { VenuePreviewCard } from "./VenuePreviewCard";
import { GamePreviewCard } from "./GamePreviewCard";
import type { MapVenue } from "./VenuePreviewCard";
import type { MapGame } from "./GamePreviewCard";

const MAPBOX_TOKEN =
  (Constants.expoConfig?.extra as any)?.mapboxToken ||
  process.env.EXPO_PUBLIC_MAPBOX_TOKEN ||
  "";
const ATHENS_CENTER: [number, number] = [23.7275, 37.9838];
const DEFAULT_ZOOM = 11;

interface Props {
  venues: MapVenue[];
  games: MapGame[];
  userLocation?: { latitude: number; longitude: number } | null;
  onVenuePress?: (v: MapVenue) => void;
  onGamePress?: (g: MapGame) => void;
  onRequestLocation?: () => void;
  showGames?: boolean;
}

function injectMapboxCSS() {
  if (typeof document === "undefined") return;
  const id = "mapbox-gl-css";
  if (!document.getElementById(id)) {
    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href = "https://api.mapbox.com/mapbox-gl-js/v2.15.0/mapbox-gl.css";
    document.head.appendChild(link);
  }
}

export function VenueMapView({ venues, games, userLocation, onRequestLocation, showGames = true }: Props) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? Colors.dark : Colors.light;

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const popupRef = useRef<any>(null);

  const [mapLoaded, setMapLoaded] = useState(false);
  const [noToken, setNoToken] = useState(false);
  const [selectedVenue, setSelectedVenue] = useState<MapVenue | null>(null);
  const [selectedGame, setSelectedGame] = useState<MapGame | null>(null);
  const [popupPos, setPopupPos] = useState<{ x: number; y: number } | null>(null);

  const clearPopup = useCallback(() => {
    setSelectedVenue(null);
    setSelectedGame(null);
    setPopupPos(null);
  }, []);

  useEffect(() => {
    if (!MAPBOX_TOKEN) {
      setNoToken(true);
      return;
    }

    injectMapboxCSS();

    let mapboxgl: any;
    let cancelled = false;

    import("mapbox-gl").then((mod) => {
      if (cancelled) return;
      mapboxgl = mod.default || mod;
      mapboxgl.accessToken = MAPBOX_TOKEN;

      if (!mapContainerRef.current) return;

      const map = new mapboxgl.Map({
        container: mapContainerRef.current,
        style: isDark
          ? "mapbox://styles/mapbox/dark-v11"
          : "mapbox://styles/mapbox/streets-v12",
        center: ATHENS_CENTER,
        zoom: DEFAULT_ZOOM,
        attributionControl: false,
      });

      map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "bottom-right");
      map.addControl(new mapboxgl.ScaleControl(), "bottom-left");

      map.on("load", () => {
        if (cancelled) return;
        setMapLoaded(true);
        mapRef.current = map;
      });

      map.on("click", () => clearPopup());

      return () => {
        cancelled = true;
        map.remove();
        mapRef.current = null;
      };
    }).catch(() => {
      if (!cancelled) setNoToken(true);
    });

    return () => { cancelled = true; };
  }, [isDark]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;

    let mapboxgl: any;
    import("mapbox-gl").then((mod) => {
      mapboxgl = mod.default || mod;
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];

      venues.forEach((venue) => {
        if (venue.latitude == null || venue.longitude == null) return;

        const el = document.createElement("div");
        el.className = "venue-marker";
        el.style.cssText = `
          width: 36px; height: 36px; border-radius: 18px;
          background: ${Colors.primary}; border: 3px solid #fff;
          display: flex; align-items: center; justify-content: center;
          cursor: pointer; box-shadow: 0 2px 8px rgba(0,0,0,0.3);
          transition: transform 0.15s ease;
          font-size: 14px; color: #fff; font-weight: 800;
        `;
        el.innerHTML = `<span style="line-height:1">🏟</span>`;
        el.addEventListener("mouseenter", () => { el.style.transform = "scale(1.15)"; });
        el.addEventListener("mouseleave", () => { el.style.transform = "scale(1)"; });

        const marker = new mapboxgl.Marker({ element: el, anchor: "center" })
          .setLngLat([venue.longitude!, venue.latitude!])
          .addTo(map);

        el.addEventListener("click", (e: MouseEvent) => {
          e.stopPropagation();
          clearPopup();
          const rect = (map.getContainer() as HTMLElement).getBoundingClientRect();
          setPopupPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
          setSelectedVenue(venue);
        });

        markersRef.current.push(marker);
      });

      if (showGames) {
        games.forEach((game) => {
          if (game.latitude == null || game.longitude == null) return;

          const el = document.createElement("div");
          el.style.cssText = `
            width: 32px; height: 32px; border-radius: 8px;
            background: ${Colors.accent}; border: 3px solid #fff;
            display: flex; align-items: center; justify-content: center;
            cursor: pointer; box-shadow: 0 2px 8px rgba(0,0,0,0.3);
            transition: transform 0.15s ease; font-size: 12px;
          `;
          el.innerHTML = `<span style="line-height:1">⚽</span>`;
          el.addEventListener("mouseenter", () => { el.style.transform = "scale(1.15)"; });
          el.addEventListener("mouseleave", () => { el.style.transform = "scale(1)"; });

          const marker = new mapboxgl.Marker({ element: el, anchor: "center" })
            .setLngLat([game.longitude!, game.latitude!])
            .addTo(map);

          el.addEventListener("click", (e: MouseEvent) => {
            e.stopPropagation();
            clearPopup();
            const rect = (map.getContainer() as HTMLElement).getBoundingClientRect();
            setPopupPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
            setSelectedGame(game);
          });

          markersRef.current.push(marker);
        });
      }
    });

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
    };
  }, [venues, games, mapLoaded, showGames]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded || !userLocation) return;

    import("mapbox-gl").then((mod) => {
      const mapboxgl = mod.default || mod;
      const el = document.createElement("div");
      el.style.cssText = `
        width: 20px; height: 20px; border-radius: 10px;
        background: #3B82F6; border: 3px solid #fff;
        box-shadow: 0 0 0 6px rgba(59,130,246,0.25);
      `;
      new mapboxgl.Marker({ element: el, anchor: "center" })
        .setLngLat([userLocation.longitude, userLocation.latitude])
        .addTo(map);

      map.flyTo({ center: [userLocation.longitude, userLocation.latitude], zoom: 13, duration: 1200 });
    });
  }, [userLocation, mapLoaded]);

  const recenterMap = () => {
    const map = mapRef.current;
    if (!map) return;
    if (userLocation) {
      map.flyTo({ center: [userLocation.longitude, userLocation.latitude], zoom: 13, duration: 800 });
    } else {
      map.flyTo({ center: ATHENS_CENTER, zoom: DEFAULT_ZOOM, duration: 800 });
    }
  };

  if (noToken) {
    return (
      <View style={[styles.noToken, { backgroundColor: theme.background }]}>
        <Ionicons name="map-outline" size={52} color={theme.textMuted} />
        <Text style={[styles.noTokenTitle, { color: theme.text }]}>Απαιτείται Mapbox Token</Text>
        <Text style={[styles.noTokenSub, { color: theme.textMuted }]}>
          Πρόσθεσε το EXPO_PUBLIC_MAPBOX_TOKEN{"\n"}στις μεταβλητές περιβάλλοντος.
        </Text>
      </View>
    );
  }

  const clampX = (x: number) => Math.min(Math.max(x, 0), (mapContainerRef.current?.clientWidth ?? 800) - 290);
  const clampY = (y: number) => Math.min(Math.max(y - 220, 8), (mapContainerRef.current?.clientHeight ?? 600) - 340);

  return (
    <View style={styles.container}>
      {/* Native div for Mapbox — only works on web */}
      <div
        ref={mapContainerRef as any}
        style={{ width: "100%", height: "100%", position: "absolute", top: 0, left: 0 }}
      />

      {!mapLoaded && (
        <View style={styles.loading}>
          <ActivityIndicator color={Colors.primary} size="large" />
        </View>
      )}

      {/* Floating controls */}
      <View style={styles.controls}>
        <TouchableOpacity
          style={[styles.controlBtn, { backgroundColor: theme.card }]}
          onPress={onRequestLocation}
        >
          <Feather name="crosshair" size={18} color={Colors.primary} />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.controlBtn, { backgroundColor: theme.card }]}
          onPress={recenterMap}
        >
          <Feather name="map-pin" size={18} color={theme.textMuted} />
        </TouchableOpacity>
      </View>

      {/* Legend */}
      <View style={[styles.legend, { backgroundColor: theme.card }]}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: Colors.primary, borderRadius: 8 }]} />
          <Text style={[styles.legendText, { color: theme.textSecondary }]}>Γήπεδα</Text>
        </View>
        {showGames && (
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: Colors.accent, borderRadius: 4 }]} />
            <Text style={[styles.legendText, { color: theme.textSecondary }]}>Open Games</Text>
          </View>
        )}
      </View>

      {/* Venue popup */}
      {selectedVenue && popupPos && (
        <div
          style={{
            position: "absolute",
            left: clampX(popupPos.x - 140),
            top: clampY(popupPos.y),
            zIndex: 100,
          }}
        >
          <VenuePreviewCard venue={selectedVenue} onClose={clearPopup} />
        </div>
      )}

      {/* Game popup */}
      {selectedGame && popupPos && (
        <div
          style={{
            position: "absolute",
            left: clampX(popupPos.x - 140),
            top: clampY(popupPos.y),
            zIndex: 100,
          }}
        >
          <GamePreviewCard game={selectedGame} onClose={clearPopup} />
        </div>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: "relative",
  } as any,
  loading: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.7)",
    zIndex: 5,
  },
  controls: {
    position: "absolute",
    top: 12,
    right: 12,
    gap: 8,
    zIndex: 10,
  } as any,
  controlBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 3,
  },
  legend: {
    position: "absolute",
    bottom: 36,
    left: 12,
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    zIndex: 10,
  } as any,
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  legendDot: {
    width: 12,
    height: 12,
  },
  legendText: {
    fontSize: 11,
    fontFamily: "Nunito_600SemiBold",
  },
  noToken: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    padding: 32,
  },
  noTokenTitle: {
    fontSize: 17,
    fontFamily: "Nunito_700Bold",
    textAlign: "center",
  },
  noTokenSub: {
    fontSize: 13,
    fontFamily: "Nunito_400Regular",
    textAlign: "center",
    lineHeight: 20,
  },
});
