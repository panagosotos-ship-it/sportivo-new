import { db } from "@workspace/db";
import {
  usersTable, citiesTable, venuesTable, venueImagesTable, venueSportsTable,
  courtsTable, availabilityRulesTable,
} from "@workspace/db/schema";
import { eq } from "drizzle-orm";

async function main() {
  console.log("🌱 Seeding real Athens venues...");

  const cities = await db.select().from(citiesTable);
  const athensCity = cities.find((c) => c.slug === "athina") || cities[0];
  if (!athensCity) {
    throw new Error("Athens city not found — run the main seed first");
  }

  const ownerRows = await db.select().from(usersTable).where(eq(usersTable.email, "owner@sportivo.gr")).limit(1);
  if (ownerRows.length === 0) {
    throw new Error("Owner user not found — run the main seed first");
  }
  const ownerId = ownerRows[0].id;

  const venueData = [
    // ──────────────────────────────────────────────────────────────────────────
    // 1. Telekom Center Athens – Sports Hall
    // https://telekomcenterathens.gr/en/sports-hall/
    // ──────────────────────────────────────────────────────────────────────────
    {
      slug: "telekom-center-athens",
      name: "Telekom Center Athens",
      description:
        "Το πιο σύγχρονο πολυλειτουργικό αθλητικό κέντρο στην Ευρώπη. Το Sports Hall φιλοξενεί υψηλής ποιότητας γήπεδα για επαγγελματίες και ερασιτέχνες αθλητές, με state-of-the-art εγκαταστάσεις και premium χώρους φιλοξενίας.",
      address: "Λεωφόρος Κηφισίας 229, Αμαρούσιο, 151 23, Αθήνα",
      latitude: "38.0263000",
      longitude: "23.7974000",
      phone: null as string | null,
      website: "https://telekomcenterathens.gr",
      sports: ["BASKETBALL", "FOOTBALL_5X5"],
      images: [
        {
          url: "https://telekomcenterathens.gr/wp-content/uploads/2025/12/sports-hall.jpg",
          isPrimary: true,
          alt: "Sports Hall",
        },
        {
          url: "https://telekomcenterathens.gr/wp-content/uploads/2025/12/green-court.jpg",
          isPrimary: false,
          alt: "Green court",
        },
        {
          url: "https://telekomcenterathens.gr/wp-content/uploads/2025/12/sports-hall-2.jpg",
          isPrimary: false,
          alt: "Sports Hall view 2",
        },
        {
          url: "https://telekomcenterathens.gr/wp-content/uploads/2025/12/sports-hall-3.jpg",
          isPrimary: false,
          alt: "Sports Hall view 3",
        },
        {
          url: "https://telekomcenterathens.gr/wp-content/uploads/2025/12/SAK03213-1-scaled-e1768219988981.jpg",
          isPrimary: false,
          alt: "Arena overview",
        },
      ],
      avgRating: "4.8",
      reviewCount: 156,
      courts: [
        {
          name: "Γήπεδο Μπάσκετ A - Sports Hall",
          sport: "BASKETBALL",
          surface: "PARQUET",
          isIndoor: true,
          pricePerSlot: 45,
        },
        {
          name: "Γήπεδο Μπάσκετ B - Sports Hall",
          sport: "BASKETBALL",
          surface: "PARQUET",
          isIndoor: true,
          pricePerSlot: 45,
        },
        {
          name: "Γήπεδο Ποδοσφαίρου 5x5 - Sports Hall",
          sport: "FOOTBALL_5X5",
          surface: "SYNTHETIC",
          isIndoor: true,
          pricePerSlot: 40,
        },
      ],
    },

    // ──────────────────────────────────────────────────────────────────────────
    // 2. Campeon Football Club
    // https://maps.app.goo.gl/2b8qvpd6zoSuNY9h6 → 38.0369992, 23.8094246
    // ──────────────────────────────────────────────────────────────────────────
    {
      slug: "campeon-football-club",
      name: "Campeon Football Club",
      description:
        "Σύγχρονο ποδοσφαιρικό κλαμπ στην ανατολική Αθήνα (Γέρακας) με εξαιρετικές εγκαταστάσεις. Γήπεδα τεχνητού χλοοτάπητα τελευταίας γενιάς για αγώνες 5x5 και 7x7, με φωτισμό LED και ιδανικές συνθήκες για εβδομαδιαίες αναμετρήσεις.",
      address: "Γέρακας, 153 44, Ανατολική Αττική, Αθήνα",
      latitude: "38.0369992",
      longitude: "23.8094246",
      phone: null as string | null,
      website: null as string | null,
      sports: ["FOOTBALL_5X5", "FOOTBALL_7X7"],
      images: [
        {
          url: "https://images.unsplash.com/photo-1459865264687-595d652de67e?w=800&q=80",
          isPrimary: true,
          alt: "Football pitch Campeon",
        },
        {
          url: "https://images.unsplash.com/photo-1575361204480-aadea25e6e68?w=800&q=80",
          isPrimary: false,
          alt: "Football 5x5 court",
        },
        {
          url: "https://images.unsplash.com/photo-1552667466-07770ae110d0?w=800&q=80",
          isPrimary: false,
          alt: "Night football",
        },
      ],
      avgRating: "4.5",
      reviewCount: 127,
      courts: [
        {
          name: "Γήπεδο Α - Ποδόσφαιρο 5x5",
          sport: "FOOTBALL_5X5",
          surface: "ARTIFICIAL_GRASS",
          isIndoor: false,
          pricePerSlot: 30,
        },
        {
          name: "Γήπεδο Β - Ποδόσφαιρο 5x5",
          sport: "FOOTBALL_5X5",
          surface: "ARTIFICIAL_GRASS",
          isIndoor: false,
          pricePerSlot: 30,
        },
        {
          name: "Γήπεδο Γ - Ποδόσφαιρο 7x7",
          sport: "FOOTBALL_7X7",
          surface: "ARTIFICIAL_GRASS",
          isIndoor: false,
          pricePerSlot: 45,
        },
      ],
    },

    // ──────────────────────────────────────────────────────────────────────────
    // 3. Football Club 55
    // https://maps.app.goo.gl/vsTNLPY9KY9h4D4B6 → 38.0422358, 23.823755
    // ──────────────────────────────────────────────────────────────────────────
    {
      slug: "football-club-55",
      name: "Football Club 55",
      description:
        "Επαγγελματικές εγκαταστάσεις ποδοσφαίρου στην περιοχή Βριλησσίων-Μαρουσίου. Γήπεδα υψηλών προδιαγραφών με τεχνητό χλοοτάπητα, ιδανικά για τακτικά φιλικά και τουρνουά. Παρέχονται αποδυτήρια, ντους και χώρος στάθμευσης.",
      address: "Βριλήσσια, 152 35, Αθήνα",
      latitude: "38.0422358",
      longitude: "23.8237550",
      phone: null as string | null,
      website: null as string | null,
      sports: ["FOOTBALL_5X5", "FOOTBALL_7X7"],
      images: [
        {
          url: "https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=800&q=80",
          isPrimary: true,
          alt: "Football Club 55 pitch",
        },
        {
          url: "https://images.unsplash.com/photo-1529900748604-07564a03e7a6?w=800&q=80",
          isPrimary: false,
          alt: "5x5 football court",
        },
        {
          url: "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=800&q=80",
          isPrimary: false,
          alt: "Players on court",
        },
      ],
      avgRating: "4.4",
      reviewCount: 89,
      courts: [
        {
          name: "Γήπεδο 1 - Ποδόσφαιρο 5x5",
          sport: "FOOTBALL_5X5",
          surface: "ARTIFICIAL_GRASS",
          isIndoor: false,
          pricePerSlot: 30,
        },
        {
          name: "Γήπεδο 2 - Ποδόσφαιρο 5x5",
          sport: "FOOTBALL_5X5",
          surface: "ARTIFICIAL_GRASS",
          isIndoor: false,
          pricePerSlot: 30,
        },
        {
          name: "Γήπεδο 3 - Ποδόσφαιρο 7x7",
          sport: "FOOTBALL_7X7",
          surface: "ARTIFICIAL_GRASS",
          isIndoor: false,
          pricePerSlot: 45,
        },
      ],
    },

    // ──────────────────────────────────────────────────────────────────────────
    // 4. Padel Place Marousi
    // https://maps.app.goo.gl/ML2jcyYwdg7xZURm6 → 38.0422308, 23.8229283
    // https://padelplacemarousi.gr/
    // 6 WPT courts (3 indoor with 9m retractable roof), MONDO surfaces
    // ──────────────────────────────────────────────────────────────────────────
    {
      slug: "padel-place-marousi",
      name: "Padel Place Marousi",
      description:
        "Το μοναδικό club στην Ελλάδα με 6 World Padel Tour γήπεδα. Τα 3 από αυτά είναι στεγασμένα με υπερσύγχρονο στέγαστρο ύψους 9 μέτρων και δυνατότητα ανοίγματος οροφής. Επίσημα φώτα WPT για 1η φορά στην Ελλάδα, αγωνιστικές μοκέτες MONDO και χώροι πρασίνου για χαλάρωση.",
      address: "Μαρούσι, 151 22, Αθήνα",
      latitude: "38.0422308",
      longitude: "23.8229283",
      phone: "698 598 5000",
      website: "https://padelplacemarousi.gr",
      sports: ["PADEL"],
      images: [
        {
          url: "https://images.unsplash.com/photo-1554068865-24cecd4e34b8?w=800&q=80",
          isPrimary: true,
          alt: "Padel Place Marousi — WPT court",
        },
        {
          url: "https://images.unsplash.com/photo-1596733430284-f7437764b1a9?w=800&q=80",
          isPrimary: false,
          alt: "Indoor padel court",
        },
        {
          url: "https://images.unsplash.com/photo-1602211844066-d3bb556e983b?w=800&q=80",
          isPrimary: false,
          alt: "Padel court panoramic",
        },
      ],
      avgRating: "4.9",
      reviewCount: 203,
      courts: [
        {
          name: "Γήπεδο Padel 1 - Υπαίθριο WPT",
          sport: "PADEL",
          surface: "SYNTHETIC",
          isIndoor: false,
          pricePerSlot: 35,
        },
        {
          name: "Γήπεδο Padel 2 - Υπαίθριο WPT",
          sport: "PADEL",
          surface: "SYNTHETIC",
          isIndoor: false,
          pricePerSlot: 35,
        },
        {
          name: "Γήπεδο Padel 3 - Υπαίθριο WPT",
          sport: "PADEL",
          surface: "SYNTHETIC",
          isIndoor: false,
          pricePerSlot: 35,
        },
        {
          name: "Γήπεδο Padel 4 - Στεγασμένο WPT",
          sport: "PADEL",
          surface: "SYNTHETIC",
          isIndoor: true,
          pricePerSlot: 40,
        },
        {
          name: "Γήπεδο Padel 5 - Στεγασμένο WPT",
          sport: "PADEL",
          surface: "SYNTHETIC",
          isIndoor: true,
          pricePerSlot: 40,
        },
        {
          name: "Γήπεδο Padel 6 - Στεγασμένο WPT",
          sport: "PADEL",
          surface: "SYNTHETIC",
          isIndoor: true,
          pricePerSlot: 40,
        },
      ],
    },
  ];

  const days = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"] as const;

  for (const vd of venueData) {
    const existing = await db
      .select()
      .from(venuesTable)
      .where(eq(venuesTable.slug, vd.slug))
      .limit(1);

    if (existing.length > 0) {
      console.log(`  ⏭  Skipping ${vd.name} (already exists)`);
      continue;
    }

    console.log(`  ➕ Inserting ${vd.name}...`);

    const [venue] = await db
      .insert(venuesTable)
      .values({
        slug: vd.slug,
        name: vd.name,
        description: vd.description,
        address: vd.address,
        latitude: vd.latitude,
        longitude: vd.longitude,
        phone: vd.phone ?? undefined,
        website: vd.website ?? undefined,
        cityId: athensCity.id,
        ownerId,
        status: "ACTIVE",
        isActive: true,
        avgRating: vd.avgRating,
        reviewCount: vd.reviewCount,
      })
      .returning();

    // Sports
    await db.insert(venueSportsTable).values(
      vd.sports.map((s) => ({ venueId: venue.id, sport: s as any }))
    );

    // Images
    await db.insert(venueImagesTable).values(
      vd.images.map((img, i) => ({
        venueId: venue.id,
        url: img.url,
        isPrimary: img.isPrimary,
        sortOrder: i,
        alt: img.alt,
      }))
    );

    // Courts + availability rules
    for (const courtDef of vd.courts) {
      const [court] = await db
        .insert(courtsTable)
        .values({
          venueId: venue.id,
          name: courtDef.name,
          sport: courtDef.sport as any,
          surface: courtDef.surface as any,
          isIndoor: courtDef.isIndoor,
          amenities: ["parking", "showers", "changing_rooms", "lighting"],
        })
        .returning();

      for (const day of days) {
        await db.insert(availabilityRulesTable).values({
          courtId: court.id,
          dayOfWeek: day,
          openTime: "08:00",
          closeTime: "23:00",
          slotDuration: 60,
          pricePerSlot: courtDef.pricePerSlot.toString(),
          isActive: true,
        });
      }
    }

    console.log(`  ✅ ${vd.name} inserted (${vd.courts.length} courts)`);
  }

  console.log("\n✅ Real venue seed complete!");
}

main().catch(console.error).finally(() => process.exit(0));
