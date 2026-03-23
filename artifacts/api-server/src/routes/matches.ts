import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  matchesTable, matchParticipantsTable, playerStatsTable,
  playerRatingsTable, matchReportsTable,
  usersTable, venuesTable, courtsTable, bookingsTable,
  openGamesTable, openGamePlayersTable, venueImagesTable,
} from "@workspace/db/schema";
import { eq, and, desc, inArray } from "drizzle-orm";
import { authMiddleware, type AuthRequest } from "../middleware/auth";
import { awardPoints } from "../helpers/points";

const router: IRouter = Router();

async function enrichMatch(match: typeof matchesTable.$inferSelect, userId?: number) {
  const [venue] = await db.select().from(venuesTable).where(eq(venuesTable.id, match.venueId)).limit(1);
  const [court] = match.courtId
    ? await db.select().from(courtsTable).where(eq(courtsTable.id, match.courtId)).limit(1)
    : [null];
  const [primaryImage] = await db.select().from(venueImagesTable)
    .where(and(eq(venueImagesTable.venueId, match.venueId), eq(venueImagesTable.isPrimary, true)))
    .limit(1);
  const [organizer] = await db.select().from(usersTable).where(eq(usersTable.id, match.organizerId)).limit(1);

  const rawParticipants = await db.select().from(matchParticipantsTable)
    .where(eq(matchParticipantsTable.matchId, match.id));

  const participants = await Promise.all(rawParticipants.map(async (p) => {
    const [u] = await db.select().from(usersTable).where(eq(usersTable.id, p.userId)).limit(1);
    return {
      id: p.id,
      userId: p.userId,
      userName: u ? `${u.firstName} ${u.lastName}` : "Παίκτης",
      userImage: u?.image || null,
      team: p.team,
      confirmedAt: p.confirmedAt,
    };
  }));

  let myParticipation = null;
  if (userId) {
    myParticipation = rawParticipants.find((p) => p.userId === userId) || null;
  }

  return {
    id: match.id,
    sport: match.sport,
    venueId: match.venueId,
    venueName: venue?.name || "",
    venueSlug: venue?.slug || "",
    venueImage: primaryImage?.url || null,
    courtId: match.courtId,
    courtName: court?.name || "",
    bookingId: match.bookingId,
    openGameId: match.openGameId,
    organizerId: match.organizerId,
    organizerName: organizer ? `${organizer.firstName} ${organizer.lastName}` : "",
    status: match.status,
    scheduledAt: match.scheduledAt,
    completedAt: match.completedAt,
    scoreTeamA: match.scoreTeamA,
    scoreTeamB: match.scoreTeamB,
    notes: match.notes,
    participants,
    myParticipation,
    createdAt: match.createdAt,
  };
}

async function upsertPlayerStats(userId: number, sport: string) {
  const existing = await db.select().from(playerStatsTable)
    .where(and(eq(playerStatsTable.userId, userId), eq(playerStatsTable.sport, sport as any)))
    .limit(1);
  if (existing.length === 0) {
    const [row] = await db.insert(playerStatsTable).values({
      userId,
      sport: sport as any,
    }).returning();
    return row;
  }
  return existing[0];
}

async function updateStatsAfterMatch(match: typeof matchesTable.$inferSelect) {
  if (match.scoreTeamA === null || match.scoreTeamB === null) return;

  const participants = await db.select().from(matchParticipantsTable)
    .where(eq(matchParticipantsTable.matchId, match.id));

  const scoreA = match.scoreTeamA;
  const scoreB = match.scoreTeamB;
  const winnerTeam = scoreA > scoreB ? "TEAM_A" : scoreB > scoreA ? "TEAM_B" : "DRAW";

  for (const p of participants) {
    if (p.team === "NONE") continue;
    await upsertPlayerStats(p.userId, match.sport);

    const [stats] = await db.select().from(playerStatsTable)
      .where(and(eq(playerStatsTable.userId, p.userId), eq(playerStatsTable.sport, match.sport as any)))
      .limit(1);
    if (!stats) continue;

    const currentRating = parseFloat(String(stats.rating));
    let newWins = stats.wins;
    let newLosses = stats.losses;
    let newDraws = stats.draws;
    let ratingDelta = 0;

    if (winnerTeam === "DRAW") {
      newDraws++;
    } else if (p.team === winnerTeam) {
      newWins++;
      ratingDelta = 20;
    } else {
      newLosses++;
      ratingDelta = -20;
    }

    await db.update(playerStatsTable).set({
      gamesPlayed: stats.gamesPlayed + 1,
      wins: newWins,
      losses: newLosses,
      draws: newDraws,
      rating: Math.max(100, currentRating + ratingDelta).toFixed(2),
      updatedAt: new Date(),
    }).where(eq(playerStatsTable.id, stats.id));

    await awardPoints(p.userId, "GAME_PLAYED", match.id, `Played match #${match.id}`);
    if (winnerTeam === "DRAW") {
      await awardPoints(p.userId, "GAME_DRAW", match.id, `Draw in match #${match.id}`);
    } else if (p.team === winnerTeam) {
      await awardPoints(p.userId, "GAME_WON", match.id, `Won match #${match.id}`);
    }
  }
}

router.get("/", authMiddleware, async (req: AuthRequest, res) => {
  const { sport, page = "1" } = req.query as Record<string, string>;
  const pageNum = Math.max(1, parseInt(page) || 1);
  const limit = 20;
  const offset = (pageNum - 1) * limit;

  const myParticipations = await db.select().from(matchParticipantsTable)
    .where(eq(matchParticipantsTable.userId, req.userId!));

  const matchIds = myParticipations.map((p) => p.matchId);
  if (matchIds.length === 0) {
    res.json({ matches: [], total: 0, page: pageNum });
    return;
  }

  let matches = await db.select().from(matchesTable)
    .where(inArray(matchesTable.id, matchIds))
    .orderBy(desc(matchesTable.scheduledAt))
    .limit(limit)
    .offset(offset);

  if (sport) {
    matches = matches.filter((m) => m.sport === sport);
  }

  const enriched = await Promise.all(matches.map((m) => enrichMatch(m, req.userId)));
  res.json({ matches: enriched, total: matchIds.length, page: pageNum });
});

router.post("/", authMiddleware, async (req: AuthRequest, res) => {
  const { bookingId, openGameId, sport, venueId, courtId, scheduledAt, playerIds, notes } = req.body;

  if (!sport || !venueId || !scheduledAt) {
    res.status(400).json({ error: "validation_error", message: "sport, venueId, scheduledAt are required" });
    return;
  }

  const [match] = await db.insert(matchesTable).values({
    sport,
    venueId: parseInt(venueId),
    courtId: courtId ? parseInt(courtId) : null,
    bookingId: bookingId ? parseInt(bookingId) : null,
    openGameId: openGameId ? parseInt(openGameId) : null,
    organizerId: req.userId!,
    scheduledAt: new Date(scheduledAt),
    notes: notes || null,
  }).returning();

  const participantIds: number[] = Array.isArray(playerIds) ? playerIds.map(Number) : [req.userId!];
  if (!participantIds.includes(req.userId!)) participantIds.unshift(req.userId!);

  await db.insert(matchParticipantsTable).values(
    participantIds.map((uid) => ({ matchId: match.id, userId: uid, team: "NONE" as const }))
  );

  const enriched = await enrichMatch(match, req.userId);
  res.status(201).json(enriched);
});

router.post("/from-booking/:bookingId", authMiddleware, async (req: AuthRequest, res) => {
  const bookingId = parseInt(req.params.bookingId);
  const [booking] = await db.select().from(bookingsTable)
    .where(and(eq(bookingsTable.id, bookingId), eq(bookingsTable.userId, req.userId!)))
    .limit(1);

  if (!booking) {
    res.status(404).json({ error: "not_found", message: "Booking not found" });
    return;
  }

  const existing = await db.select().from(matchesTable)
    .where(eq(matchesTable.bookingId, bookingId)).limit(1);

  if (existing.length > 0) {
    const enriched = await enrichMatch(existing[0], req.userId);
    res.json(enriched);
    return;
  }

  const [court] = await db.select().from(courtsTable).where(eq(courtsTable.id, booking.courtId)).limit(1);
  if (!court) {
    res.status(404).json({ error: "not_found", message: "Court not found" });
    return;
  }

  const [match] = await db.insert(matchesTable).values({
    sport: court.sport,
    venueId: court.venueId,
    courtId: court.id,
    bookingId: booking.id,
    organizerId: req.userId!,
    scheduledAt: booking.startTime,
  }).returning();

  await db.insert(matchParticipantsTable).values({
    matchId: match.id,
    userId: req.userId!,
    team: "NONE",
  });

  const enriched = await enrichMatch(match, req.userId);
  res.status(201).json(enriched);
});

router.post("/from-game/:gameId", authMiddleware, async (req: AuthRequest, res) => {
  const gameId = parseInt(req.params.gameId);
  const [game] = await db.select().from(openGamesTable)
    .where(eq(openGamesTable.id, gameId)).limit(1);

  if (!game) {
    res.status(404).json({ error: "not_found", message: "Game not found" });
    return;
  }
  if (game.organizerId !== req.userId) {
    res.status(403).json({ error: "forbidden", message: "Only the organizer can create a match record" });
    return;
  }

  const existing = await db.select().from(matchesTable)
    .where(eq(matchesTable.openGameId, gameId)).limit(1);

  if (existing.length > 0) {
    const enriched = await enrichMatch(existing[0], req.userId);
    res.json(enriched);
    return;
  }

  const [court] = await db.select().from(courtsTable).where(eq(courtsTable.id, game.courtId)).limit(1);

  const [match] = await db.insert(matchesTable).values({
    sport: game.sport,
    venueId: court?.venueId || game.courtId,
    courtId: game.courtId,
    openGameId: game.id,
    organizerId: req.userId!,
    scheduledAt: game.startTime,
  }).returning();

  const joinedPlayers = await db.select().from(openGamePlayersTable)
    .where(and(eq(openGamePlayersTable.openGameId, gameId), eq(openGamePlayersTable.status, "JOINED")));

  await db.insert(matchParticipantsTable).values(
    joinedPlayers.map((p) => ({ matchId: match.id, userId: p.userId, team: "NONE" as const }))
  );

  const enriched = await enrichMatch(match, req.userId);
  res.status(201).json(enriched);
});

router.get("/:id", authMiddleware, async (req: AuthRequest, res) => {
  const [match] = await db.select().from(matchesTable)
    .where(eq(matchesTable.id, parseInt(req.params.id))).limit(1);

  if (!match) {
    res.status(404).json({ error: "not_found", message: "Match not found" });
    return;
  }

  const enriched = await enrichMatch(match, req.userId);
  res.json(enriched);
});

router.patch("/:id/result", authMiddleware, async (req: AuthRequest, res) => {
  const matchId = parseInt(req.params.id);
  const [match] = await db.select().from(matchesTable).where(eq(matchesTable.id, matchId)).limit(1);
  if (!match) {
    res.status(404).json({ error: "not_found", message: "Match not found" });
    return;
  }
  if (match.organizerId !== req.userId) {
    const isParticipant = await db.select().from(matchParticipantsTable)
      .where(and(eq(matchParticipantsTable.matchId, matchId), eq(matchParticipantsTable.userId, req.userId!)))
      .limit(1);
    if (isParticipant.length === 0) {
      res.status(403).json({ error: "forbidden", message: "Only participants can submit results" });
      return;
    }
  }
  if (match.status === "COMPLETED") {
    res.status(400).json({ error: "already_completed", message: "Match already completed" });
    return;
  }

  const { scoreTeamA, scoreTeamB, teams, notes } = req.body;

  if (Array.isArray(teams)) {
    for (const assignment of teams) {
      const { userId, team } = assignment;
      await db.update(matchParticipantsTable).set({
        team: team as any,
        confirmedAt: new Date(),
      }).where(and(
        eq(matchParticipantsTable.matchId, matchId),
        eq(matchParticipantsTable.userId, parseInt(userId))
      ));
    }
  }

  const [updated] = await db.update(matchesTable).set({
    scoreTeamA: scoreTeamA !== undefined ? parseInt(scoreTeamA) : match.scoreTeamA,
    scoreTeamB: scoreTeamB !== undefined ? parseInt(scoreTeamB) : match.scoreTeamB,
    notes: notes || match.notes,
    status: "COMPLETED",
    completedAt: new Date(),
    updatedAt: new Date(),
  }).where(eq(matchesTable.id, matchId)).returning();

  await updateStatsAfterMatch(updated);

  const enriched = await enrichMatch(updated, req.userId);
  res.json(enriched);
});

router.post("/:id/rate", authMiddleware, async (req: AuthRequest, res) => {
  const matchId = parseInt(req.params.id);
  const [match] = await db.select().from(matchesTable).where(eq(matchesTable.id, matchId)).limit(1);
  if (!match) {
    res.status(404).json({ error: "not_found", message: "Match not found" });
    return;
  }

  const isParticipant = await db.select().from(matchParticipantsTable)
    .where(and(eq(matchParticipantsTable.matchId, matchId), eq(matchParticipantsTable.userId, req.userId!)))
    .limit(1);
  if (isParticipant.length === 0) {
    res.status(403).json({ error: "forbidden", message: "Only participants can rate others" });
    return;
  }

  const { ratings } = req.body;
  if (!Array.isArray(ratings) || ratings.length === 0) {
    res.status(400).json({ error: "validation_error", message: "ratings array is required" });
    return;
  }

  const created = [];
  for (const r of ratings) {
    const { userId, rating, feedback } = r;
    if (parseInt(userId) === req.userId) continue;
    if (!rating || rating < 1 || rating > 5) continue;

    const existing = await db.select().from(playerRatingsTable)
      .where(and(
        eq(playerRatingsTable.matchId, matchId),
        eq(playerRatingsTable.raterId, req.userId!),
        eq(playerRatingsTable.ratedUserId, parseInt(userId))
      )).limit(1);
    if (existing.length > 0) continue;

    const [row] = await db.insert(playerRatingsTable).values({
      matchId,
      raterId: req.userId!,
      ratedUserId: parseInt(userId),
      rating: parseInt(rating),
      feedback: feedback || null,
    }).returning();
    created.push(row);

    const allRatings = await db.select().from(playerRatingsTable)
      .where(eq(playerRatingsTable.ratedUserId, parseInt(userId)));
    const avg = allRatings.reduce((sum, x) => sum + x.rating, 0) / allRatings.length;

    await db.update(playerStatsTable).set({
      sportsmanshipScore: avg.toFixed(2),
      sportsmanshipCount: allRatings.length,
      updatedAt: new Date(),
    }).where(and(
      eq(playerStatsTable.userId, parseInt(userId)),
      eq(playerStatsTable.sport, match.sport)
    ));
  }

  res.json({ created });
});

router.post("/:id/report", authMiddleware, async (req: AuthRequest, res) => {
  const matchId = parseInt(req.params.id);
  const { reportedUserId, reason, details } = req.body;

  if (!reportedUserId || !reason) {
    res.status(400).json({ error: "validation_error", message: "reportedUserId and reason are required" });
    return;
  }

  const [match] = await db.select().from(matchesTable).where(eq(matchesTable.id, matchId)).limit(1);
  if (!match) {
    res.status(404).json({ error: "not_found", message: "Match not found" });
    return;
  }

  const [report] = await db.insert(matchReportsTable).values({
    matchId,
    reporterId: req.userId!,
    reportedUserId: parseInt(reportedUserId),
    reason,
    details: details || null,
  }).returning();

  res.status(201).json(report);
});

router.get("/stats/me", authMiddleware, async (req: AuthRequest, res) => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!)).limit(1);
  const stats = await db.select().from(playerStatsTable)
    .where(eq(playerStatsTable.userId, req.userId!))
    .orderBy(desc(playerStatsTable.gamesPlayed));

  const { getTier } = await import("../helpers/points");
  const pts = user?.points ?? 0;
  const tier = getTier(pts);

  res.json({
    points: pts,
    tier: tier.name,
    tierColor: tier.color,
    tierEmoji: tier.emoji,
    referralCode: user?.referralCode ?? null,
    sportStats: stats.map((s) => ({
      ...s,
      rating: parseFloat(String(s.rating)),
      sportsmanshipScore: s.sportsmanshipScore ? parseFloat(String(s.sportsmanshipScore)) : null,
      winRate: s.gamesPlayed > 0 ? Math.round((s.wins / s.gamesPlayed) * 100) : 0,
    })),
  });
});

router.get("/stats/:userId", authMiddleware, async (req: AuthRequest, res) => {
  const userId = parseInt(req.params.userId);
  const stats = await db.select().from(playerStatsTable)
    .where(eq(playerStatsTable.userId, userId))
    .orderBy(desc(playerStatsTable.gamesPlayed));
  res.json(stats.map((s) => ({
    ...s,
    rating: parseFloat(String(s.rating)),
    sportsmanshipScore: s.sportsmanshipScore ? parseFloat(String(s.sportsmanshipScore)) : null,
    winRate: s.gamesPlayed > 0 ? Math.round((s.wins / s.gamesPlayed) * 100) : 0,
  })));
});

export default router;
