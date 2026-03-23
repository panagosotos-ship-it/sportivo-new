import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { reviewsTable, usersTable, venuesTable } from "@workspace/db/schema";
import { eq, avg, count } from "drizzle-orm";
import { authMiddleware, type AuthRequest } from "../middleware/auth";

const router: IRouter = Router();

router.get("/venue/:venueId", async (req, res) => {
  const venueId = parseInt(req.params.venueId);
  const reviews = await db.select().from(reviewsTable)
    .where(eq(reviewsTable.venueId, venueId));

  const enriched = await Promise.all(reviews.map(async (r) => {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, r.userId)).limit(1);
    return {
      ...r,
      userName: user ? `${user.firstName} ${user.lastName}` : "User",
      userImage: user?.image || null,
    };
  }));

  res.json(enriched);
});

router.post("/venue/:venueId", authMiddleware, async (req: AuthRequest, res) => {
  const venueId = parseInt(req.params.venueId);
  const { rating, title, body } = req.body;

  if (!rating || rating < 1 || rating > 5) {
    res.status(400).json({ error: "validation_error", message: "Rating must be between 1 and 5" });
    return;
  }

  const [review] = await db.insert(reviewsTable).values({
    userId: req.userId!,
    venueId,
    rating: parseInt(rating),
    title: title || null,
    body: body || null,
    isVerified: false,
    isVisible: true,
  }).returning();

  // Update venue avg rating
  const [result] = await db.select({
    avgRating: avg(reviewsTable.rating),
    reviewCount: count(),
  }).from(reviewsTable).where(eq(reviewsTable.venueId, venueId));

  await db.update(venuesTable).set({
    avgRating: String(parseFloat(String(result.avgRating || "0")).toFixed(2)),
    reviewCount: Number(result.reviewCount),
  }).where(eq(venuesTable.id, venueId));

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!)).limit(1);
  res.status(201).json({
    ...review,
    userName: user ? `${user.firstName} ${user.lastName}` : "",
    userImage: user?.image || null,
  });
});

export default router;
