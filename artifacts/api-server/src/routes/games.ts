import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { openGamesTable, openGamePlayersTable, courtsTable, venuesTable, venueImagesTable, usersTable, citiesTable } from "@workspace/db/schema";
import { eq, and, desc, sql, lt } from "drizzle-orm";
import { authMiddleware, optionalAuth, type AuthRequest } from "../middleware/auth";
import { awardPoints } from "../helpers/points";

const router: IRouter = Router();

async function enrichGame(game: typeof openGamesTable.$inferSelect, userId?: number) {
  const [court] = await db.select().from(courtsTable).where(eq(courtsTable.id, game.courtId)).limit(1);
  const [venue] = await db.select().from(venuesTable).where(eq(venuesTable.id, court?.venueId || 0)).limit(1);
  const [primaryImage] = await db.select().from(venueImagesTable)
    .where(and(eq(venueImagesTable.venueId, venue?.id || 0), eq(venueImagesTable.isPrimary, true)))
    .limit(1);
  const [organizer] = await db.select().from(usersTable).where(eq(usersTable.id, game.organizerId)).limit(1);
  const [city] = await db.select().from(citiesTable).where(eq(citiesTable.id, venue?.cityId || 0)).limit(1);

  const players = await db.select().from(openGamePlayersTable)
    .where(and(eq(openGamePlayersTable.openGameId, game.id)));

  const activePlayers = players.filter((p) => p.status === "JOINED" || p.status === "WAITLISTED");

  const enrichedPlayers = await Promise.all(activePlayers.map(async (p) => {
    const [u] = await db.select().from(usersTable).where(eq(usersTable.id, p.userId)).limit(1);
    return {
      id: p.id,
      userId: p.userId,
      userName: u ? `${u.firstName} ${u.lastName}` : "Player",
      userImage: u?.image || null,
      status: p.status,
      joinedAt: p.joinedAt,
    };
  }));

  const currentPlayers = players.filter((p) => p.status === "JOINED").length;

  let myStatus: "JOINED" | "WAITLISTED" | "NONE" | "ORGANIZER" = "NONE";
  if (userId) {
    if (userId === game.organizerId) {
      myStatus = "ORGANIZER";
    } else {
      const myPlayer = players.find((p) => p.userId === userId);
      if (myPlayer) {
        myStatus = myPlayer.status as "JOINED" | "WAITLISTED";
      }
    }
  }

  const now = new Date();
  const startMs = new Date(game.startTime).getTime();
  const hoursUntilStart = Math.max(0, (startMs - now.getTime()) / 3600000);
  const cutoffMs = startMs - 2 * 3600000;
  const hoursUntilCutoff = Math.max(0, (cutoffMs - now.getTime()) / 3600000);
  const spotsLeft = game.maxPlayers - currentPlayers;
  const spotsUntilMin = Math.max(0, game.minPlayers - currentPlayers);
  const isFull = currentPlayers >= game.maxPlayers;
  const isPastCutoff = now.getTime() > cutoffMs;
  const willAutoCancel = !isPastCutoff && currentPlayers < game.minPlayers;

  return {
    id: game.id,
    organizerId: game.organizerId,
    organizerName: organizer ? `${organizer.firstName} ${organizer.lastName}` : "",
    organizerImage: organizer?.image || null,
    sport: game.sport,
    venueName: venue?.name || "",
    venueSlug: venue?.slug || "",
    venueImage: primaryImage?.url || null,
    venueAddress: venue?.address || "",
    cityName: city?.name || "",
    courtName: court?.name || "",
    latitude: venue?.latitude ? parseFloat(String(venue.latitude)) : null,
    longitude: venue?.longitude ? parseFloat(String(venue.longitude)) : null,
    maxPlayers: game.maxPlayers,
    minPlayers: game.minPlayers,
    currentPlayers,
    spotsLeft,
    spotsUntilMin,
    isFull,
    hoursUntilStart: Math.round(hoursUntilStart * 10) / 10,
    hoursUntilCutoff: Math.round(hoursUntilCutoff * 10) / 10,
    isPastCutoff,
    willAutoCancel,
    skillLevel: game.skillLevel,
    genderPreference: game.genderPreference,
    description: game.description,
    status: game.status,
    pricePerPlayer: parseFloat(String(game.pricePerPlayer)),
    isPublic: game.isPublic,
    startTime: game.startTime,
    endTime: game.endTime,
    players: enrichedPlayers,
    myStatus,
    createdAt: game.createdAt,
  };
}

router.get("/", optionalAuth, async (req: AuthRequest, res) => {
  const { sport, page = "1" } = req.query as Record<string, string>;
  const pageNum = parseInt(page) || 1;
  const limitNum = 12;
  const offset = (pageNum - 1) * limitNum;

  let games = await db.select().from(openGamesTable)
    .where(eq(openGamesTable.isPublic, true))
    .orderBy(desc(openGamesTable.startTime))
    .limit(limitNum)
    .offset(offset);

  if (sport) {
    games = games.filter((g) => g.sport === sport);
  }

  const [countResult] = await db.select({ count: sql<number>`count(*)` }).from(openGamesTable)
    .where(eq(openGamesTable.isPublic, true));

  const enriched = await Promise.all(games.map((g) => enrichGame(g, req.userId)));

  res.json({
    games: enriched,
    total: Number(countResult.count),
    page: pageNum,
    totalPages: Math.ceil(Number(countResult.count) / limitNum),
  });
});

router.get("/:id", optionalAuth, async (req: AuthRequest, res) => {
  const [game] = await db.select().from(openGamesTable).where(eq(openGamesTable.id, parseInt(req.params.id))).limit(1);
  if (!game) {
    res.status(404).json({ error: "not_found", message: "Game not found" });
    return;
  }
  const enriched = await enrichGame(game, req.userId);
  res.json(enriched);
});

router.post("/", authMiddleware, async (req: AuthRequest, res) => {
  const { venueId, courtId, sport, startTime, endTime, maxPlayers, minPlayers, skillLevel, genderPreference, description, isPublic } = req.body;

  const startDateTime = new Date(startTime);
  const endDateTime = new Date(endTime);
  const durationHours = (endDateTime.getTime() - startDateTime.getTime()) / 3600000;
  const hourlyRate = 25;
  const totalCost = durationHours * hourlyRate;
  const pricePerPlayer = maxPlayers > 0 ? totalCost / maxPlayers : 5;

  const [game] = await db.insert(openGamesTable).values({
    organizerId: req.userId!,
    courtId: parseInt(courtId),
    sport,
    maxPlayers: parseInt(maxPlayers),
    minPlayers: parseInt(minPlayers),
    skillLevel: skillLevel || "ANY",
    genderPreference: genderPreference || "MIXED",
    description: description || null,
    status: "OPEN",
    pricePerPlayer: pricePerPlayer.toFixed(2),
    isPublic: isPublic !== false,
    startTime: startDateTime,
    endTime: endDateTime,
  }).returning();

  // Auto-join organizer
  await db.insert(openGamePlayersTable).values({
    openGameId: game.id,
    userId: req.userId!,
    status: "JOINED",
    paidAmount: pricePerPlayer.toFixed(2),
  });

  const enriched = await enrichGame(game, req.userId);
  res.status(201).json(enriched);
});

router.post("/:id/join", authMiddleware, async (req: AuthRequest, res) => {
  const gameId = parseInt(req.params.id);
  const [game] = await db.select().from(openGamesTable).where(eq(openGamesTable.id, gameId)).limit(1);
  if (!game) {
    res.status(404).json({ error: "not_found", message: "Game not found" });
    return;
  }

  if (game.organizerId === req.userId) {
    res.status(400).json({ error: "organizer", message: "You are the organizer" });
    return;
  }

  const existing = await db.select().from(openGamePlayersTable)
    .where(and(eq(openGamePlayersTable.openGameId, gameId), eq(openGamePlayersTable.userId, req.userId!)))
    .limit(1);

  if (existing.length > 0) {
    res.status(400).json({ error: "already_joined", message: "Already joined" });
    return;
  }

  const currentJoined = await db.select().from(openGamePlayersTable)
    .where(and(eq(openGamePlayersTable.openGameId, gameId), eq(openGamePlayersTable.status, "JOINED")));

  const isWaitlist = currentJoined.length >= game.maxPlayers;

  await db.insert(openGamePlayersTable).values({
    openGameId: gameId,
    userId: req.userId!,
    status: isWaitlist ? "WAITLISTED" : "JOINED",
    paidAmount: String(game.pricePerPlayer),
  });

  const newTotal = currentJoined.length + 1;
  if (!isWaitlist && newTotal >= game.maxPlayers) {
    await db.update(openGamesTable).set({ status: "FULL", fulfilledAt: new Date() }).where(eq(openGamesTable.id, gameId));
    await awardPoints(game.organizerId, "OPEN_GAME_FILLED", gameId, `Game #${gameId} filled`);
  }

  if (!isWaitlist) {
    await awardPoints(req.userId!, "OPEN_GAME_JOINED", gameId, `Joined game #${gameId}`);
  }

  const updated = await db.select().from(openGamesTable).where(eq(openGamesTable.id, gameId)).limit(1);
  const enriched = await enrichGame(updated[0], req.userId);
  res.json(enriched);
});

router.post("/:id/leave", authMiddleware, async (req: AuthRequest, res) => {
  const gameId = parseInt(req.params.id);
  const [game] = await db.select().from(openGamesTable).where(eq(openGamesTable.id, gameId)).limit(1);
  if (!game) {
    res.status(404).json({ error: "not_found", message: "Game not found" });
    return;
  }

  await db.update(openGamePlayersTable)
    .set({ status: "CANCELLED", cancelledAt: new Date() })
    .where(and(eq(openGamePlayersTable.openGameId, gameId), eq(openGamePlayersTable.userId, req.userId!)));

  const currentJoined = await db.select().from(openGamePlayersTable)
    .where(and(eq(openGamePlayersTable.openGameId, gameId), eq(openGamePlayersTable.status, "JOINED")));

  if (game.status === "FULL" && currentJoined.length < game.maxPlayers) {
    await db.update(openGamesTable).set({ status: "OPEN" }).where(eq(openGamesTable.id, gameId));
  }

  const updated = await db.select().from(openGamesTable).where(eq(openGamesTable.id, gameId)).limit(1);
  const enriched = await enrichGame(updated[0], req.userId);
  res.json(enriched);
});

router.post("/check-cancellations", async (req, res) => {
  const now = new Date();
  const cutoffWindow = new Date(now.getTime() + 2 * 3600000);

  const candidates = await db.select().from(openGamesTable)
    .where(
      and(
        eq(openGamesTable.status, "OPEN"),
        lt(openGamesTable.startTime, cutoffWindow),
      )
    );

  const cancelled: number[] = [];
  for (const game of candidates) {
    const players = await db.select().from(openGamePlayersTable)
      .where(and(eq(openGamePlayersTable.openGameId, game.id), eq(openGamePlayersTable.status, "JOINED")));
    if (players.length < game.minPlayers) {
      await db.update(openGamesTable)
        .set({ status: "CANCELLED", cancelledAt: now })
        .where(eq(openGamesTable.id, game.id));
      await db.update(openGamePlayersTable)
        .set({ status: "REFUNDED" })
        .where(and(eq(openGamePlayersTable.openGameId, game.id), eq(openGamePlayersTable.status, "JOINED")));
      cancelled.push(game.id);
    }
  }

  res.json({ cancelled, count: cancelled.length });
});

export default router;
