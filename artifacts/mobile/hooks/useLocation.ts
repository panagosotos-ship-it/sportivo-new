import { useState, useCallback } from "react";
import * as ExpoLocation from "expo-location";
import { Alert, Platform } from "react-native";

export interface LocationState {
  coords: { latitude: number; longitude: number } | null;
  loading: boolean;
  error: string | null;
}

export function useLocation() {
  const [location, setLocation] = useState<LocationState>({
    coords: null,
    loading: false,
    error: null,
  });

  const requestLocation = useCallback(async () => {
    setLocation((s) => ({ ...s, loading: true, error: null }));

    try {
      const { status } = await ExpoLocation.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setLocation({ coords: null, loading: false, error: "denied" });
        if (Platform.OS !== "web") {
          Alert.alert(
            "Απαιτείται άδεια",
            "Ενεργοποίησε την πρόσβαση τοποθεσίας στις Ρυθμίσεις για να δεις κοντινά γήπεδα.",
            [{ text: "OK" }]
          );
        }
        return null;
      }

      const pos = await ExpoLocation.getCurrentPositionAsync({
        accuracy: ExpoLocation.Accuracy.Balanced,
      });

      const coords = {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      };
      setLocation({ coords, loading: false, error: null });
      return coords;
    } catch (e: any) {
      const msg = e?.message || "location_error";
      setLocation({ coords: null, loading: false, error: msg });
      return null;
    }
  }, []);

  const clearLocation = useCallback(() => {
    setLocation({ coords: null, loading: false, error: null });
  }, []);

  return { location, requestLocation, clearLocation };
}
