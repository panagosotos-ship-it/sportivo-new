import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  venuesTable,
  venueImagesTable,
  venueSportsTable,
  courtsTable,
  citiesTable,
  usersTable,
  favoritesTable,
  availabilityRulesTable,
} from "@workspace/db/schema";
import { eq, and, ilike, inArray, desc, sql, gte, lte, or } from "drizzle-orm";
import { optionalAuth, authMiddleware, type AuthRequest } from "../middleware/auth";

const router: IRouter = Router();

function slugify(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 60) + "-" + Date.now();
}

async function buildVenueSummary(venue: typeof venuesTable.$inferSelect, userId?: number) {
  const [city] = await db.select().from(citiesTable).where(eq(citiesTable.id, venue.cityId)).limit(1);
  const sports = await db.select().from(venueSportsTable).where(eq(venueSportsTable.venueId, venue.id));
  const primaryImage = await db.select().from(venueImagesTable)
    .where(and(eq(venueImagesTable.venueId, venue.id), eq(venueImagesTable.isPrimary, true)))
    .limit(1);

  let isFavorited = false;
  if (userId) {
    const fav = await db.select().from(favoritesTable)
      .where(and(eq(favoritesTable.userId, userId), eq(favoritesTable.venueId, venue.id)))
      .limit(1);
    isFavorited = fav.length > 0;
  }

  const courts = await db.select().from(courtsTable)
    .where(and(eq(courtsTable.venueId, venue.id), eq(courtsTable.isActive, true)));

  let minPrice: number | undefined;
  for (const court of courts) {
    const rules = await db.select().from(availabilityRulesTable)
      .where(and(eq(availabilityRulesTable.courtId, court.id), eq(availabilityRulesTable.isActive, true)));
    for (const rule of rules) {
      const p = parseFloat(String(rule.pricePerSlot));
      if (minPrice === undefined || p < minPrice) minPrice = p;
    }
  }

  return {
    id: venue.id,
    slug: venue.slug,
    name: venue.name,
    address: venue.address,
    city: city?.name || "",
    status: venue.status,
    avgRating: parseFloat(String(venue.avgRating)),
    reviewCount: venue.reviewCount,
    minPrice: minPrice || 0,
    sports: sports.map((s) => s.sport),
    primaryImage: primaryImage[0]?.url || null,
    isFavorited,
    latitude: venue.latitude ? parseFloat(String(venue.latitude)) : null,
    longitude: venue.longitude ? parseFloat(String(venue.longitude)) : null,
  };
}

router.get("/featured", optionalAuth, async (req: AuthRequest, res) => {
  const venues = await db.select().from(venuesTable)
    .where(eq(venuesTable.status, "ACTIVE"))
    .orderBy(desc(venuesTable.avgRating))
    .limit(6);

  const summaries = await Promise.all(venues.map((v) => buildVenueSummary(v, req.userId)));
  res.json(summaries);
});

router.get("/", optionalAuth, async (req: AuthRequest, res) => {
  const { sport, cityId, minPrice: minP, maxPrice: maxP, page = "1", limit: lim = "12", q } = req.query as Record<string, string>;

  const pageNum = parseInt(page) || 1;
  const limitNum = parseInt(lim) || 12;
  const offset = (pageNum - 1) * limitNum;

  const conditions = [eq(venuesTable.status, "ACTIVE")];

  if (cityId) conditions.push(eq(venuesTable.cityId, parseInt(cityId)));
  if (q) conditions.push(or(ilike(venuesTable.name, `%${q}%`), ilike(venuesTable.address, `%${q}%`))!);

  let venueIds: number[] | undefined;
  if (sport) {
    const sportVenues = await db.select({ venueId: venueSportsTable.venueId })
      .from(venueSportsTable)
      .where(eq(venueSportsTable.sport, sport as any));
    venueIds = sportVenues.map((sv) => sv.venueId);
    if (venueIds.length === 0) {
      res.json({ venues: [], total: 0, page: pageNum, totalPages: 0 });
      return;
    }
  }

  if (venueIds && venueIds.length > 0) {
    conditions.push(inArray(venuesTable.id, venueIds));
  }

  const [countResult] = await db.select({ count: sql<number>`count(*)` }).from(venuesTable).where(and(...conditions));
  const total = Number(countResult.count);

  const venues = await db.select().from(venuesTable)
    .where(and(...conditions))
    .orderBy(desc(venuesTable.avgRating))
    .limit(limitNum)
    .offset(offset);

  const summaries = await Promise.all(venues.map((v) => buildVenueSummary(v, req.userId)));

  res.json({
    venues: summaries,
    total,
    page: pageNum,
    totalPages: Math.ceil(total / limitNum),
  });
});

router.get("/:slug", optionalAuth, async (req: AuthRequest, res) => {
  const { slug } = req.params;
  const [venue] = await db.select().from(venuesTable).where(eq(venuesTable.slug, slug)).limit(1);
  if (!venue) {
    res.status(404).json({ error: "not_found", message: "Venue not found" });
    return;
  }

  const [city] = await db.select().from(citiesTable).where(eq(citiesTable.id, venue.cityId)).limit(1);
  const [owner] = await db.select().from(usersTable).where(eq(usersTable.id, venue.ownerId)).limit(1);
  const sports = await db.select().from(venueSportsTable).where(eq(venueSportsTable.venueId, venue.id));
  const images = await db.select().from(venueImagesTable).where(eq(venueImagesTable.venueId, venue.id)).orderBy(venueImagesTable.sortOrder);
  const courts = await db.select().from(courtsTable)
    .where(and(eq(courtsTable.venueId, venue.id), eq(courtsTable.isActive, true)));

  let isFavorited = false;
  if (req.userId) {
    const fav = await db.select().from(favoritesTable)
      .where(and(eq(favoritesTable.userId, req.userId), eq(favoritesTable.venueId, venue.id)))
      .limit(1);
    isFavorited = fav.length > 0;
  }

  let minPrice: number | undefined;
  const courtsWithPrice = await Promise.all(courts.map(async (court) => {
    const rules = await db.select().from(availabilityRulesTable)
      .where(and(eq(availabilityRulesTable.courtId, court.id), eq(availabilityRulesTable.isActive, true)));
    let courtMinPrice: number | undefined;
    for (const rule of rules) {
      const p = parseFloat(String(rule.pricePerSlot));
      if (courtMinPrice === undefined || p < courtMinPrice) courtMinPrice = p;
      if (minPrice === undefined || p < minPrice) minPrice = p;
    }
    return { ...court, minPrice: courtMinPrice || 0 };
  }));

  res.json({
    id: venue.id,
    slug: venue.slug,
    name: venue.name,
    description: venue.description,
    address: venue.address,
    latitude: venue.latitude ? parseFloat(String(venue.latitude)) : null,
    longitude: venue.longitude ? parseFloat(String(venue.longitude)) : null,
    phone: venue.phone,
    website: venue.website,
    status: venue.status,
    avgRating: parseFloat(String(venue.avgRating)),
    reviewCount: venue.reviewCount,
    sports: sports.map((s) => s.sport),
    images: images.map((img) => ({
      id: img.id,
      url: img.url,
      isPrimary: img.isPrimary,
      alt: img.alt,
    })),
    courts: courtsWithPrice,
    city: city?.name || "",
    cityId: venue.cityId,
    ownerId: venue.ownerId,
    ownerName: owner ? `${owner.firstName} ${owner.lastName}` : "",
    isFavorited,
    createdAt: venue.createdAt,
  });
});

// Owner routes
router.get("/owner/list", authMiddleware, async (req: AuthRequest, res) => {
  const venues = await db.select().from(venuesTable).where(eq(venuesTable.ownerId, req.userId!));
  const details = await Promise.all(venues.map(async (v) => {
    const sports = await db.select().from(venueSportsTable).where(eq(venueSportsTable.venueId, v.id));
    const images = await db.select().from(venueImagesTable).where(eq(venueImagesTable.venueId, v.id));
    const courts = await db.select().from(courtsTable).where(eq(courtsTable.venueId, v.id));
    const [city] = await db.select().from(citiesTable).where(eq(citiesTable.id, v.cityId)).limit(1);
    return {
      ...v,
      sports: sports.map((s) => s.sport),
      images: images.map((img) => ({ id: img.id, url: img.url, isPrimary: img.isPrimary, alt: img.alt })),
      courts,
      city: city?.name || "",
      cityId: v.cityId,
      avgRating: parseFloat(String(v.avgRating)),
      reviewCount: v.reviewCount,
    };
  }));
  res.json(details);
});

router.post("/owner/create", authMiddleware, async (req: AuthRequest, res) => {
  const { name, description, address, cityId, phone, website, sports } = req.body;
  if (!name || !address || !cityId || !sports?.length) {
    res.status(400).json({ error: "validation_error", message: "Missing required fields" });
    return;
  }

  const slug = slugify(name);
  const [venue] = await db.insert(venuesTable).values({
    slug,
    name,
    description: description || null,
    address,
    cityId: parseInt(cityId),
    phone: phone || null,
    website: website || null,
    ownerId: req.userId!,
    status: "DRAFT",
  }).returning();

  if (sports && Array.isArray(sports)) {
    await db.insert(venueSportsTable).values(
      sports.map((s: string) => ({ venueId: venue.id, sport: s as any }))
    );
  }

  const sportsRows = await db.select().from(venueSportsTable).where(eq(venueSportsTable.venueId, venue.id));
  const [city] = await db.select().from(citiesTable).where(eq(citiesTable.id, venue.cityId)).limit(1);

  res.status(201).json({
    ...venue,
    sports: sportsRows.map((s) => s.sport),
    images: [],
    courts: [],
    city: city?.name || "",
    cityId: venue.cityId,
    avgRating: 0,
    reviewCount: 0,
  });
});

export { slugify };
export default router;
