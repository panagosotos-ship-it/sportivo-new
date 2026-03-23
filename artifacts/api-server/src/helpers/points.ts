import { db } from "@workspace/db";
import { usersTable, pointsEventsTable } from "@workspace/db/schema";
import { eq, sql } from "drizzle-orm";

export const POINTS = {
  GAME_PLAYED: 20,
  GAME_WON: 50,
  GAME_DRAW: 10,
  OPEN_GAME_JOINED: 10,
  OPEN_GAME_FILLED: 50,
  REFERRAL_SENT: 25,
  REFERRAL_COMPLETED: 100,
  FIRST_BOOKING: 30,
  SPORTSMANSHIP_BONUS: 15,
} as const;

export type PointEventType = keyof typeof POINTS;

export const TIERS = [
  { name: "Elite", minPoints: 1500, color: "#FFD700", emoji: "🏆" },
  { name: "Gold",  minPoints: 600,  color: "#F59E0B", emoji: "🥇" },
  { name: "Silver",minPoints: 200,  color: "#9CA3AF", emoji: "🥈" },
  { name: "Bronze",minPoints: 0,    color: "#92400E", emoji: "🥉" },
] as const;

export function getTier(points: number) {
  return TIERS.find((t) => points >= t.minPoints) ?? TIERS[TIERS.length - 1];
}

export async function awardPoints(
  userId: number,
  type: PointEventType,
  refId?: number,
  description?: string,
) {
  const amount = POINTS[type];

  await db.insert(pointsEventsTable).values({
    userId,
    type,
    amount,
    refId: refId ?? null,
    description: description ?? null,
  });

  await db.update(usersTable)
    .set({ points: sql`${usersTable.points} + ${amount}` })
    .where(eq(usersTable.id, userId));

  return amount;
}
