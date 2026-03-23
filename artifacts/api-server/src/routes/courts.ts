import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { courtsTable, availabilityRulesTable, bookingsTable, venuesTable } from "@workspace/db/schema";
import { eq, and, gte, lte } from "drizzle-orm";
import { authMiddleware, type AuthRequest } from "../middleware/auth";

const router: IRouter = Router();

const DAY_MAP: Record<string, string> = {
  "0": "SUN",
  "1": "MON",
  "2": "TUE",
  "3": "WED",
  "4": "THU",
  "5": "FRI",
  "6": "SAT",
};

router.get("/:courtId", async (req, res) => {
  const courtId = parseInt(req.params.courtId);
  const [court] = await db.select().from(courtsTable).where(eq(courtsTable.id, courtId)).limit(1);
  if (!court) {
    res.status(404).json({ error: "not_found", message: "Court not found" });
    return;
  }
  const [venue] = await db.select().from(venuesTable).where(eq(venuesTable.id, court.venueId)).limit(1);
  res.json({ ...court, venueName: venue?.name || "", venueSlug: venue?.slug || "" });
});

async function getSlots(req: any, res: any) {
  const courtId = parseInt(req.params.courtId);
  const { date } = req.query as { date: string };

  if (!date) {
    res.status(400).json({ error: "validation_error", message: "date is required" });
    return;
  }

  const [court] = await db.select().from(courtsTable).where(eq(courtsTable.id, courtId)).limit(1);
  if (!court) {
    res.status(404).json({ error: "not_found", message: "Court not found" });
    return;
  }

  const dateObj = new Date(date + "T12:00:00.000Z");
  const dayOfWeek = DAY_MAP[dateObj.getDay().toString()];

  const rules = await db.select().from(availabilityRulesTable)
    .where(and(
      eq(availabilityRulesTable.courtId, courtId),
      eq(availabilityRulesTable.dayOfWeek, dayOfWeek as any),
      eq(availabilityRulesTable.isActive, true)
    ));

  if (rules.length === 0) {
    res.json({ date, slots: [], court });
    return;
  }

  const startOfDay = new Date(date + "T00:00:00.000Z");
  const endOfDay = new Date(date + "T23:59:59.999Z");

  const existingBookings = await db.select().from(bookingsTable)
    .where(and(
      eq(bookingsTable.courtId, courtId),
      gte(bookingsTable.startTime, startOfDay),
      lte(bookingsTable.endTime, endOfDay),
    ));

  const slots: Array<{
    startTime: string;
    endTime: string;
    available: boolean;
    pricePerSlot: string;
    durationMinutes: number;
  }> = [];

  for (const rule of rules) {
    const [openH, openM] = rule.openTime.split(":").map(Number);
    const [closeH, closeM] = rule.closeTime.split(":").map(Number);
    const duration = rule.slotDuration;
    const price = parseFloat(String(rule.pricePerSlot));

    let currentMinutes = openH * 60 + openM;
    const closeMinutes = closeH * 60 + closeM;

    while (currentMinutes + duration <= closeMinutes) {
      const startH = Math.floor(currentMinutes / 60);
      const startMin = currentMinutes % 60;
      const endMinutes = currentMinutes + duration;
      const endH = Math.floor(endMinutes / 60);
      const endMin = endMinutes % 60;

      const slotStartISO = `${date}T${String(startH).padStart(2, "0")}:${String(startMin).padStart(2, "0")}:00.000Z`;
      const slotEndISO = `${date}T${String(endH).padStart(2, "0")}:${String(endMin).padStart(2, "0")}:00.000Z`;

      const slotStartTime = new Date(slotStartISO);
      const slotEndTime = new Date(slotEndISO);

      const isBooked = existingBookings.some((b) => {
        return (
          b.status !== "CANCELLED" &&
          b.status !== "EXPIRED" &&
          b.startTime < slotEndTime &&
          b.endTime > slotStartTime
        );
      });

      slots.push({
        startTime: slotStartISO,
        endTime: slotEndISO,
        available: !isBooked,
        pricePerSlot: price.toFixed(2),
        durationMinutes: duration,
      });

      currentMinutes = endMinutes;
    }
  }

  res.json({ date, slots, court: { ...court, minPrice: parseFloat(String(rules[0]?.pricePerSlot || "0")) } });
}

router.get("/:courtId/slots", getSlots);
router.get("/:courtId/availability", getSlots);

router.post("/venue/:venueId/court", authMiddleware, async (req: AuthRequest, res) => {
  const venueId = parseInt(req.params.venueId);
  const { name, sport, surface, isIndoor, amenities } = req.body;

  const [venue] = await db.select().from(venuesTable).where(eq(venuesTable.id, venueId)).limit(1);
  if (!venue || venue.ownerId !== req.userId) {
    res.status(403).json({ error: "forbidden", message: "Not authorized" });
    return;
  }

  const [court] = await db.insert(courtsTable).values({
    venueId,
    name,
    sport,
    surface,
    isIndoor: isIndoor ?? false,
    amenities: amenities || [],
  }).returning();

  res.status(201).json(court);
});

export default router;
