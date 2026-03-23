import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { playerStatsTable, usersTable } from "@workspace/db/schema";
import { eq, desc, sql } from "drizzle-orm";
import { optionalAuth, type AuthRequest } from "../middleware/auth";
import { getTier } from "../helpers/points";

const router: IRouter = Router();

router.get("/", optionalAuth, async (req: AuthRequest, res) => {
  const { sport, limit = "50", page = "1" } = req.query as Record<string, string>;
  const pageNum = Math.max(1, parseInt(page) || 1);
  const limitNum = Math.min(100, parseInt(limit) || 50);
  const offset = (pageNum - 1) * limitNum;

  let query = db
    .select({
      userId: playerStatsTable.userId,
      sport: playerStatsTable.sport,
      rating: playerStatsTable.rating,
      gamesPlayed: playerStatsTable.gamesPlayed,
      wins: playerStatsTable.wins,
      losses: playerStatsTable.losses,
      draws: playerStatsTable.draws,
      sportsmanshipScore: playerStatsTable.sportsmanshipScore,
      firstName: usersTable.firstName,
      lastName: usersTable.lastName,
      image: usersTable.image,
      points: usersTable.points,
    })
    .from(playerStatsTable)
    .innerJoin(usersTable, eq(playerStatsTable.userId, usersTable.id))
    .orderBy(desc(playerStatsTable.rating))
    .limit(limitNum)
    .offset(offset)
    .$dynamic();

  if (sport) {
    query = query.where(eq(playerStatsTable.sport, sport as any));
  }

  const rows = await query;

  const entries = rows.map((r, idx) => {
    const pts = Number(r.points ?? 0);
    const tier = getTier(pts);
    const winRate = r.gamesPlayed > 0
      ? Math.round((r.wins / r.gamesPlayed) * 100)
      : 0;
    return {
      rank: offset + idx + 1,
      userId: r.userId,
      name: `${r.firstName} ${r.lastName}`,
      image: r.image,
      sport: r.sport,
      rating: parseFloat(String(r.rating)),
      gamesPlayed: r.gamesPlayed,
      wins: r.wins,
      losses: r.losses,
      draws: r.draws,
      winRate,
      sportsmanshipScore: r.sportsmanshipScore ? parseFloat(String(r.sportsmanshipScore)) : null,
      points: pts,
      tier: tier.name,
      tierColor: tier.color,
      tierEmoji: tier.emoji,
      isMe: req.userId === r.userId,
    };
  });

  const totalQuery = sport
    ? db.select({ count: sql<number>`count(*)` }).from(playerStatsTable).where(eq(playerStatsTable.sport, sport as any))
    : db.select({ count: sql<number>`count(*)` }).from(playerStatsTable);
  const [{ count }] = await totalQuery;

  res.json({ entries, total: Number(count), page: pageNum, sport: sport || null });
});

export default router;
