import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { bookingsTable, courtsTable, venuesTable, venueImagesTable, availabilityRulesTable } from "@workspace/db/schema";
import { eq, and, gte, lte, desc } from "drizzle-orm";
import { authMiddleware, type AuthRequest } from "../middleware/auth";

const router: IRouter = Router();

async function enrichBooking(booking: typeof bookingsTable.$inferSelect) {
  const [court] = await db.select().from(courtsTable).where(eq(courtsTable.id, booking.courtId)).limit(1);
  const [venue] = await db.select().from(venuesTable).where(eq(venuesTable.id, court?.venueId || 0)).limit(1);
  const [primaryImage] = await db.select().from(venueImagesTable)
    .where(and(eq(venueImagesTable.venueId, venue?.id || 0), eq(venueImagesTable.isPrimary, true)))
    .limit(1);

  return {
    ...booking,
    totalPrice: parseFloat(String(booking.totalPrice)),
    platformFee: parseFloat(String(booking.platformFee)),
    courtName: court?.name || "",
    venueName: venue?.name || "",
    venueSlug: venue?.slug || "",
    venueImage: primaryImage?.url || null,
    sport: court?.sport || "FOOTBALL_5X5",
  };
}

router.get("/", authMiddleware, async (req: AuthRequest, res) => {
  const { status } = req.query as { status?: string };
  const now = new Date();

  let bookings = await db.select().from(bookingsTable)
    .where(eq(bookingsTable.userId, req.userId!))
    .orderBy(desc(bookingsTable.startTime));

  if (status === "upcoming") {
    bookings = bookings.filter((b) => b.startTime > now && b.status !== "CANCELLED" && b.status !== "EXPIRED");
  } else if (status === "past") {
    bookings = bookings.filter((b) => b.startTime <= now && b.status !== "CANCELLED");
  } else if (status === "cancelled") {
    bookings = bookings.filter((b) => b.status === "CANCELLED" || b.status === "EXPIRED");
  }

  const enriched = await Promise.all(bookings.map(enrichBooking));
  res.json(enriched);
});

router.post("/", authMiddleware, async (req: AuthRequest, res) => {
  const { courtId, date, startTime, endTime, notes } = req.body;

  const [court] = await db.select().from(courtsTable).where(eq(courtsTable.id, parseInt(courtId))).limit(1);
  if (!court) {
    res.status(404).json({ error: "not_found", message: "Court not found" });
    return;
  }

  // Support both ISO full timestamps and date+time combos
  let startDateTime: Date;
  let endDateTime: Date;
  if (startTime && startTime.includes("T")) {
    startDateTime = new Date(startTime);
    endDateTime = new Date(endTime);
  } else if (date && startTime) {
    startDateTime = new Date(`${date}T${startTime}:00.000Z`);
    endDateTime = new Date(`${date}T${endTime}:00.000Z`);
  } else {
    res.status(400).json({ error: "validation_error", message: "startTime and endTime are required" });
    return;
  }
  const durationMinutes = (endDateTime.getTime() - startDateTime.getTime()) / 60000;

  // Check for conflicts
  const conflicts = await db.select().from(bookingsTable)
    .where(and(
      eq(bookingsTable.courtId, court.id),
      gte(bookingsTable.endTime, startDateTime),
      lte(bookingsTable.startTime, endDateTime),
    ));

  const hasConflict = conflicts.some((b) => b.status !== "CANCELLED" && b.status !== "EXPIRED");
  if (hasConflict) {
    res.status(409).json({ error: "slot_taken", message: "This time slot is no longer available" });
    return;
  }

  // Price calc from availability rules
  const dayOfWeek = ["SUN","MON","TUE","WED","THU","FRI","SAT"][startDateTime.getDay()];
  const rules = await db.select().from(availabilityRulesTable)
    .where(and(eq(availabilityRulesTable.courtId, court.id), eq(availabilityRulesTable.isActive, true)));
  const dayRule = rules.find((r) => r.dayOfWeek === dayOfWeek) || rules[0];
  const hourRate = dayRule ? parseFloat(String(dayRule.pricePerSlot)) : 25;
  const slots = durationMinutes / (dayRule?.slotDuration || 60);
  const totalPrice = slots * hourRate;
  const platformFee = totalPrice * 0.05;
  const ownerEarnings = totalPrice - platformFee;

  const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

  const [booking] = await db.insert(bookingsTable).values({
    userId: req.userId!,
    courtId: court.id,
    startTime: startDateTime,
    endTime: endDateTime,
    durationMinutes,
    status: "CONFIRMED", // simplified: no payment flow in mobile demo
    totalPrice: totalPrice.toFixed(2),
    platformFee: platformFee.toFixed(2),
    ownerEarnings: ownerEarnings.toFixed(2),
    notes: notes || null,
    expiresAt,
    confirmedAt: new Date(),
  }).returning();

  const enriched = await enrichBooking(booking);
  res.status(201).json(enriched);
});

router.get("/:id", authMiddleware, async (req: AuthRequest, res) => {
  const [booking] = await db.select().from(bookingsTable)
    .where(and(eq(bookingsTable.id, parseInt(req.params.id)), eq(bookingsTable.userId, req.userId!)))
    .limit(1);

  if (!booking) {
    res.status(404).json({ error: "not_found", message: "Booking not found" });
    return;
  }

  const enriched = await enrichBooking(booking);
  res.json(enriched);
});

router.post("/:id/cancel", authMiddleware, async (req: AuthRequest, res) => {
  const [booking] = await db.select().from(bookingsTable)
    .where(and(eq(bookingsTable.id, parseInt(req.params.id)), eq(bookingsTable.userId, req.userId!)))
    .limit(1);

  if (!booking) {
    res.status(404).json({ error: "not_found", message: "Booking not found" });
    return;
  }

  if (booking.status === "CANCELLED") {
    res.status(400).json({ error: "already_cancelled", message: "Booking is already cancelled" });
    return;
  }

  const [updated] = await db.update(bookingsTable)
    .set({ status: "CANCELLED", cancelledAt: new Date() })
    .where(eq(bookingsTable.id, booking.id))
    .returning();

  const enriched = await enrichBooking(updated);
  res.json(enriched);
});

export default router;
