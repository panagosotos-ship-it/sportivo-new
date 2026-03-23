import { db } from "@workspace/db";
import {
  usersTable, citiesTable, venuesTable, venueImagesTable, venueSportsTable,
  courtsTable, availabilityRulesTable,
} from "@workspace/db/schema";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";

async function main() {
  console.log("🌱 Seeding database...");

  // Cities
  const [athens] = await db.insert(citiesTable).values([
    { name: "Αθήνα", slug: "athina", nameEn: "Athens" },
    { name: "Θεσσαλονίκη", slug: "thessaloniki", nameEn: "Thessaloniki" },
    { name: "Πειραιάς", slug: "piraeus", nameEn: "Piraeus" },
    { name: "Πάτρα", slug: "patra", nameEn: "Patras" },
  ]).onConflictDoNothing().returning();

  const cities = await db.select().from(citiesTable);
  const athensCity = cities.find((c) => c.slug === "athina") || cities[0];

  // Owner user
  const passwordHash = await bcrypt.hash("password123", 10);
  const [owner] = await db.insert(usersTable).values({
    firstName: "Γιώργης",
    lastName: "Παπαδόπουλος",
    email: "owner@sportivo.gr",
    passwordHash,
    role: "OWNER",
  }).onConflictDoNothing().returning();

  const [player] = await db.insert(usersTable).values({
    firstName: "Μαρία",
    lastName: "Νικολάου",
    email: "player@sportivo.gr",
    passwordHash,
    role: "USER",
  }).onConflictDoNothing().returning();

  const ownerId = owner?.id || (await db.select().from(usersTable).where(eq(usersTable.email, "owner@sportivo.gr")).limit(1))[0].id;

  // Venues
  const venueData = [
    {
      slug: "syntagma-sports-center",
      name: "Syntagma Sports Center",
      description: "Σύγχρονο αθλητικό κέντρο στην καρδιά της Αθήνας. Εξοπλισμένο με τα καλύτερα γήπεδα ποδοσφαίρου και padel στην πόλη.",
      address: "Λεωφόρος Αμαλίας 26, Αθήνα",
      sports: ["FOOTBALL_5X5", "PADEL", "TENNIS"],
      images: [
        { url: "https://images.unsplash.com/photo-1577223625816-7546f13df25d?w=800&q=80", isPrimary: true, alt: "Main court" },
        { url: "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=800&q=80", isPrimary: false, alt: "Padel court" },
      ],
      avgRating: "4.8",
      reviewCount: 234,
    },
    {
      slug: "kolonaki-padel-club",
      name: "Kolonaki Padel Club",
      description: "Το πρεμιέρ padel club της Αθήνας, με 6 γήπεδα υψηλών προδιαγραφών και εξαιρετικές εγκαταστάσεις.",
      address: "Σκουφά 12, Κολωνάκι, Αθήνα",
      sports: ["PADEL", "TENNIS"],
      images: [
        { url: "https://images.unsplash.com/photo-1554068865-24cecd4e34b8?w=800&q=80", isPrimary: true, alt: "Padel" },
        { url: "https://images.unsplash.com/photo-1596733430284-f7437764b1a9?w=800&q=80", isPrimary: false, alt: "Tennis" },
      ],
      avgRating: "4.9",
      reviewCount: 189,
    },
    {
      slug: "marousi-football-park",
      name: "Marousi Football Park",
      description: "Πεντακάθαρα γήπεδα ποδοσφαίρου 5x5 και 7x7 με τεχνητό χλοοτάπητα τελευταίας γενιάς και φωτισμό LED.",
      address: "Κηφισίας 125, Μαρούσι, Αθήνα",
      sports: ["FOOTBALL_5X5", "FOOTBALL_7X7"],
      images: [
        { url: "https://images.unsplash.com/photo-1459865264687-595d652de67e?w=800&q=80", isPrimary: true, alt: "Football" },
        { url: "https://images.unsplash.com/photo-1575361204480-aadea25e6e68?w=800&q=80", isPrimary: false, alt: "Football court" },
      ],
      avgRating: "4.6",
      reviewCount: 312,
    },
    {
      slug: "neo-psichiko-basketball-arena",
      name: "Neo Psichiko Basketball Arena",
      description: "Επαγγελματικά γήπεδα μπάσκετ για ερασιτέχνες και ημι-επαγγελματίες, με παρκέ δάπεδο και κλιματισμό.",
      address: "Δημ. Βασιλείου 5, Νέο Ψυχικό, Αθήνα",
      sports: ["BASKETBALL"],
      images: [
        { url: "https://images.unsplash.com/photo-1546519638-68e109498ffc?w=800&q=80", isPrimary: true, alt: "Basketball" },
      ],
      avgRating: "4.7",
      reviewCount: 98,
    },
    {
      slug: "glyfada-tennis-club",
      name: "Glyfada Tennis Club",
      description: "Ο κορυφαίος τενιστικός όμιλος της Αττικής με 12 γήπεδα clay και hard court, δίπλα στη θάλασσα.",
      address: "Ακτή Βουλιαγμένης 8, Γλυφάδα, Αθήνα",
      sports: ["TENNIS"],
      images: [
        { url: "https://images.unsplash.com/photo-1622279457486-62dcc4a431d6?w=800&q=80", isPrimary: true, alt: "Tennis" },
        { url: "https://images.unsplash.com/photo-1560012057-4372e14c5085?w=800&q=80", isPrimary: false, alt: "Court view" },
      ],
      avgRating: "4.5",
      reviewCount: 445,
    },
    {
      slug: "piraeus-sport-complex",
      name: "Piraeus Sport Complex",
      description: "Μεγάλο αθλητικό κέντρο στον Πειραιά με ποδόσφαιρο, μπάσκετ και padel σε ένα μέρος.",
      address: "Ακτή Μιαούλη 55, Πειραιάς",
      sports: ["FOOTBALL_5X5", "BASKETBALL", "PADEL"],
      images: [
        { url: "https://images.unsplash.com/photo-1575361204480-aadea25e6e68?w=800&q=80", isPrimary: true, alt: "Sports complex" },
      ],
      avgRating: "4.4",
      reviewCount: 167,
    },
  ];

  for (const vd of venueData) {
    const existing = await db.select().from(venuesTable).where(eq(venuesTable.slug, vd.slug)).limit(1);
    if (existing.length > 0) continue;

    const [venue] = await db.insert(venuesTable).values({
      slug: vd.slug,
      name: vd.name,
      description: vd.description,
      address: vd.address,
      cityId: athensCity.id,
      ownerId,
      status: "ACTIVE",
      isActive: true,
      avgRating: vd.avgRating,
      reviewCount: vd.reviewCount,
    }).returning();

    await db.insert(venueSportsTable).values(
      vd.sports.map((s) => ({ venueId: venue.id, sport: s as any }))
    );

    await db.insert(venueImagesTable).values(
      vd.images.map((img, i) => ({ venueId: venue.id, url: img.url, isPrimary: img.isPrimary, sortOrder: i, alt: img.alt }))
    );

    // Add courts based on sports
    for (const sport of vd.sports) {
      let surface: any = "ARTIFICIAL_GRASS";
      let courtName = "";
      if (sport === "TENNIS") surface = "CLAY";
      if (sport === "BASKETBALL") surface = "PARQUET";
      if (sport === "PADEL") surface = "SYNTHETIC";

      const courtNames: Record<string, string[]> = {
        FOOTBALL_5X5: ["Γήπεδο A - Ποδόσφαιρο 5x5", "Γήπεδο B - Ποδόσφαιρο 5x5"],
        FOOTBALL_7X7: ["Γήπεδο C - Ποδόσφαιρο 7x7"],
        FOOTBALL_11X11: ["Γήπεδο D - Ποδόσφαιρο 11x11"],
        TENNIS: ["Γήπεδο Τένις 1", "Γήπεδο Τένις 2"],
        PADEL: ["Γήπεδο Padel 1", "Γήπεδο Padel 2"],
        BASKETBALL: ["Γήπεδο Μπάσκετ A"],
      };

      const names = courtNames[sport] || [`${sport} Court`];
      for (const name of names.slice(0, 2)) {
        const [court] = await db.insert(courtsTable).values({
          venueId: venue.id, name, sport: sport as any, surface, isIndoor: sport === "BASKETBALL",
          amenities: ["parking", "showers", "changing_rooms", "lighting"],
        }).returning();

        // Set availability rules Mon-Sun
        const days = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
        const prices: Record<string, number> = {
          FOOTBALL_5X5: 30, FOOTBALL_7X7: 45, FOOTBALL_11X11: 80,
          TENNIS: 20, PADEL: 25, BASKETBALL: 35,
        };
        const price = prices[sport] || 25;

        for (const day of days) {
          await db.insert(availabilityRulesTable).values({
            courtId: court.id,
            dayOfWeek: day as any,
            openTime: "08:00",
            closeTime: "23:00",
            slotDuration: 60,
            pricePerSlot: price.toString(),
            isActive: true,
          });
        }
      }
    }
  }

  console.log("✅ Seed complete!");
}

main().catch(console.error).finally(() => process.exit(0));
