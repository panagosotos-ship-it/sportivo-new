import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { favoritesTable, venuesTable, venueSportsTable, venueImagesTable, citiesTable, availabilityRulesTable, courtsTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { authMiddleware, type AuthRequest } from "../middleware/auth";

const router: IRouter = Router();

router.get("/", authMiddleware, async (req: AuthRequest, res) => {
  const favorites = await db.select().from(favoritesTable).where(eq(favoritesTable.userId, req.userId!));

  const venueDetails = await Promise.all(favorites.map(async (fav) => {
    const [venue] = await db.select().from(venuesTable).where(eq(venuesTable.id, fav.venueId)).limit(1);
    if (!venue) return null;
    const [city] = await db.select().from(citiesTable).where(eq(citiesTable.id, venue.cityId)).limit(1);
    const sports = await db.select().from(venueSportsTable).where(eq(venueSportsTable.venueId, venue.id));
    const [primaryImage] = await db.select().from(venueImagesTable)
      .where(and(eq(venueImagesTable.venueId, venue.id), eq(venueImagesTable.isPrimary, true)))
      .limit(1);
    const courts = await db.select().from(courtsTable).where(and(eq(courtsTable.venueId, venue.id), eq(courtsTable.isActive, true)));
    let minPrice = 0;
    for (const court of courts) {
      const rules = await db.select().from(availabilityRulesTable).where(and(eq(availabilityRulesTable.courtId, court.id), eq(availabilityRulesTable.isActive, true)));
      for (const r of rules) {
        const p = parseFloat(String(r.pricePerSlot));
        if (!minPrice || p < minPrice) minPrice = p;
      }
    }
    return {
      id: venue.id, slug: venue.slug, name: venue.name, address: venue.address,
      city: city?.name || "", status: venue.status,
      avgRating: parseFloat(String(venue.avgRating)), reviewCount: venue.reviewCount,
      minPrice, sports: sports.map((s) => s.sport), primaryImage: primaryImage?.url || null, isFavorited: true,
    };
  }));

  res.json(venueDetails.filter(Boolean));
});

router.post("/:venueId", authMiddleware, async (req: AuthRequest, res) => {
  const venueId = parseInt(req.params.venueId);
  const existing = await db.select().from(favoritesTable)
    .where(and(eq(favoritesTable.userId, req.userId!), eq(favoritesTable.venueId, venueId)))
    .limit(1);

  if (existing.length === 0) {
    await db.insert(favoritesTable).values({ userId: req.userId!, venueId });
  }
  res.json({ success: true });
});

router.delete("/:venueId", authMiddleware, async (req: AuthRequest, res) => {
  const venueId = parseInt(req.params.venueId);
  await db.delete(favoritesTable)
    .where(and(eq(favoritesTable.userId, req.userId!), eq(favoritesTable.venueId, venueId)));
  res.json({ success: true });
});

export default router;
