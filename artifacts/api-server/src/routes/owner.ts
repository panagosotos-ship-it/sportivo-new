import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  venuesTable,
  venueSportsTable,
  venueImagesTable,
  courtsTable,
  bookingsTable,
  citiesTable,
  availabilityRulesTable,
} from "@workspace/db/schema";
import { eq, and, desc, count, sum, avg, gte, inArray } from "drizzle-orm";
import { authMiddleware, type AuthRequest } from "../middleware/auth";

const router: IRouter = Router();

router.get("/dashboard", authMiddleware, async (req: AuthRequest, res) => {
  const venues = await db.select().from(venuesTable).where(eq(venuesTable.ownerId, req.userId!));
  const venueIds = venues.map((v) => v.id);

  const courts = venueIds.length
    ? await db.select().from(courtsTable).where(inArray(courtsTable.venueId, venueIds))
    : [];

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const courtIds = courts.map((c) => c.id);
  const allBookings = courtIds.length
    ? await db.select().from(bookingsTable).where(inArray(bookingsTable.courtId, courtIds))
        .orderBy(desc(bookingsTable.createdAt))
    : [];

  const thisMonthBookings = allBookings.filter((b) => b.createdAt >= startOfMonth && b.status !== "CANCELLED");
  const revenueThisMonth = thisMonthBookings.reduce((sum, b) => sum + parseFloat(String(b.ownerEarnings || 0)), 0);

  const avgRatingNum = venues.reduce((s, v) => s + parseFloat(String(v.avgRating)), 0) / (venues.length || 1);

  const recentBookings = await Promise.all(allBookings.slice(0, 5).map(async (b) => {
    const [court] = await db.select().from(courtsTable).where(eq(courtsTable.id, b.courtId)).limit(1);
    const [venue] = court ? await db.select().from(venuesTable).where(eq(venuesTable.id, court.venueId)).limit(1) : [null];
    return {
      ...b,
      totalPrice: parseFloat(String(b.totalPrice)),
      platformFee: parseFloat(String(b.platformFee)),
      courtName: court?.name || "",
      venueName: venue?.name || "",
      venueSlug: venue?.slug || "",
      venueImage: null,
      sport: court?.sport || "FOOTBALL_5X5",
    };
  }));

  res.json({
    totalVenues: venues.length,
    totalCourts: courts.length,
    bookingsThisMonth: thisMonthBookings.length,
    revenueThisMonth: parseFloat(revenueThisMonth.toFixed(2)),
    avgRating: parseFloat(avgRatingNum.toFixed(2)),
    recentBookings,
  });
});

router.get("/venues", authMiddleware, async (req: AuthRequest, res) => {
  const venues = await db.select().from(venuesTable).where(eq(venuesTable.ownerId, req.userId!));
  const details = await Promise.all(venues.map(async (v) => {
    const sports = await db.select().from(venueSportsTable).where(eq(venueSportsTable.venueId, v.id));
    const images = await db.select().from(venueImagesTable).where(eq(venueImagesTable.venueId, v.id));
    const courts = await db.select().from(courtsTable).where(eq(courtsTable.venueId, v.id));
    const [city] = await db.select().from(citiesTable).where(eq(citiesTable.id, v.cityId)).limit(1);
    return {
      ...v,
      avgRating: parseFloat(String(v.avgRating)),
      sports: sports.map((s) => s.sport),
      images: images.map((img) => ({ id: img.id, url: img.url, isPrimary: img.isPrimary, alt: img.alt })),
      courts,
      city: city?.name || "",
      cityId: v.cityId,
      reviewCount: v.reviewCount,
      isFavorited: false,
    };
  }));
  res.json(details);
});

router.post("/venues", authMiddleware, async (req: AuthRequest, res) => {
  const { name, description, address, cityId, phone, website, sports } = req.body;
  if (!name || !address || !cityId) {
    res.status(400).json({ error: "validation_error", message: "Missing fields" });
    return;
  }

  const slug = name.toLowerCase().replace(/[^a-z0-9\s]/g, "").replace(/\s+/g, "-") + "-" + Date.now();

  const [venue] = await db.insert(venuesTable).values({
    slug, name, description: description || null, address,
    cityId: parseInt(cityId), phone: phone || null, website: website || null,
    ownerId: req.userId!, status: "DRAFT",
  }).returning();

  if (sports && Array.isArray(sports)) {
    await db.insert(venueSportsTable).values(sports.map((s: string) => ({ venueId: venue.id, sport: s as any })));
  }

  const sportsRows = await db.select().from(venueSportsTable).where(eq(venueSportsTable.venueId, venue.id));
  const [city] = await db.select().from(citiesTable).where(eq(citiesTable.id, venue.cityId)).limit(1);

  res.status(201).json({
    ...venue, avgRating: 0, sports: sportsRows.map((s) => s.sport),
    images: [], courts: [], city: city?.name || "", cityId: venue.cityId,
    reviewCount: 0, isFavorited: false,
  });
});

router.put("/venues/:id", authMiddleware, async (req: AuthRequest, res) => {
  const venueId = parseInt(req.params.id);
  const [venue] = await db.select().from(venuesTable).where(eq(venuesTable.id, venueId)).limit(1);
  if (!venue || venue.ownerId !== req.userId) {
    res.status(403).json({ error: "forbidden" });
    return;
  }
  const { name, description, address, cityId, phone, website, sports } = req.body;
  const [updated] = await db.update(venuesTable)
    .set({ name, description, address, cityId: parseInt(cityId), phone, website, updatedAt: new Date() })
    .where(eq(venuesTable.id, venueId))
    .returning();

  if (sports && Array.isArray(sports)) {
    await db.delete(venueSportsTable).where(eq(venueSportsTable.venueId, venueId));
    await db.insert(venueSportsTable).values(sports.map((s: string) => ({ venueId, sport: s as any })));
  }

  const sportsRows = await db.select().from(venueSportsTable).where(eq(venueSportsTable.venueId, venueId));
  const images = await db.select().from(venueImagesTable).where(eq(venueImagesTable.venueId, venueId));
  const courts = await db.select().from(courtsTable).where(eq(courtsTable.venueId, venueId));
  const [city] = await db.select().from(citiesTable).where(eq(citiesTable.id, updated.cityId)).limit(1);

  res.json({
    ...updated, avgRating: parseFloat(String(updated.avgRating)),
    sports: sportsRows.map((s) => s.sport),
    images: images.map((img) => ({ id: img.id, url: img.url, isPrimary: img.isPrimary, alt: img.alt })),
    courts, city: city?.name || "", cityId: updated.cityId, reviewCount: updated.reviewCount, isFavorited: false,
  });
});

router.get("/bookings", authMiddleware, async (req: AuthRequest, res) => {
  const venues = await db.select().from(venuesTable).where(eq(venuesTable.ownerId, req.userId!));
  const venueIds = venues.map((v) => v.id);
  const courts = venueIds.length
    ? await db.select().from(courtsTable)
    : [];

  const ownerCourts = courts.filter((c) => venueIds.includes(c.venueId));
  const courtIds = ownerCourts.map((c) => c.id);

  const bookings = courtIds.length
    ? await db.select().from(bookingsTable)
        .where(inArray(bookingsTable.courtId, courtIds))
        .orderBy(desc(bookingsTable.createdAt))
    : [];

  const enriched = await Promise.all(bookings.map(async (b) => {
    const [court] = await db.select().from(courtsTable).where(eq(courtsTable.id, b.courtId)).limit(1);
    const [venue] = court ? await db.select().from(venuesTable).where(eq(venuesTable.id, court.venueId)).limit(1) : [null];
    return {
      ...b, totalPrice: parseFloat(String(b.totalPrice)), platformFee: parseFloat(String(b.platformFee)),
      courtName: court?.name || "", venueName: venue?.name || "", venueSlug: venue?.slug || "",
      venueImage: null, sport: court?.sport || "FOOTBALL_5X5",
    };
  }));

  res.json(enriched);
});

export default router;
