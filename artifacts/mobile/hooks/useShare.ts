import { Share, Platform, Alert } from "react-native";

export interface ShareVenueOptions {
  name: string;
  address: string;
  slug: string;
}

export interface ShareGameOptions {
  sport: string;
  venueName: string;
  dateStr: string;
  timeStr: string;
  openSpots: number;
  pricePerPlayer: number;
  gameId: number;
}

function getAppBaseUrl() {
  if (typeof window !== "undefined" && window.location) {
    return window.location.origin;
  }
  return "https://sportivo.gr";
}

export function useShare() {
  const shareVenue = async (opts: ShareVenueOptions) => {
    const url = `${getAppBaseUrl()}/venue/${opts.slug}`;
    const message = `🏟️ ${opts.name}\n📍 ${opts.address}\n\nΚάνε κράτηση στο Sportivo:\n${url}`;

    if (Platform.OS === "web") {
      if (navigator?.share) {
        try {
          await navigator.share({ title: opts.name, text: message, url });
          return;
        } catch {
        }
      }
      try {
        await navigator.clipboard.writeText(url);
        Alert.alert("Αντιγράφηκε!", "Ο σύνδεσμος αντιγράφηκε στο πρόχειρο.");
      } catch {
        Alert.alert("Κοινοποίηση", message);
      }
      return;
    }

    try {
      await Share.share({ message, url: Platform.OS === "ios" ? url : undefined });
    } catch {
    }
  };

  const shareGame = async (opts: ShareGameOptions) => {
    const url = `${getAppBaseUrl()}/game/${opts.gameId}`;
    const SPORT_LABELS: Record<string, string> = {
      FOOTBALL_5X5: "Ποδόσφαιρο 5x5", FOOTBALL_7X7: "Ποδόσφαιρο 7x7",
      FOOTBALL_11X11: "Ποδόσφαιρο 11x11", TENNIS: "Τένις", PADEL: "Padel", BASKETBALL: "Μπάσκετ",
    };
    const sportLabel = SPORT_LABELS[opts.sport] || opts.sport;
    const message = `⚽ Open Game: ${sportLabel}\n🏟️ ${opts.venueName}\n📅 ${opts.dateStr} ${opts.timeStr}\n👥 ${opts.openSpots} κενές θέσεις · €${opts.pricePerPlayer}/παίκτη\n\nΣυμμετάσχετε στο Sportivo:\n${url}`;

    if (Platform.OS === "web") {
      if (navigator?.share) {
        try {
          await navigator.share({ title: `Open Game - ${sportLabel}`, text: message, url });
          return;
        } catch {
        }
      }
      try {
        await navigator.clipboard.writeText(url);
        Alert.alert("Αντιγράφηκε!", "Ο σύνδεσμος αντιγράφηκε στο πρόχειρο.");
      } catch {
        Alert.alert("Κοινοποίηση", message);
      }
      return;
    }

    try {
      await Share.share({ message, url: Platform.OS === "ios" ? url : undefined });
    } catch {
    }
  };

  return { shareVenue, shareGame };
}
