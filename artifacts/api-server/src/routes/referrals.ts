import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { usersTable, referralsTable } from "@workspace/db/schema";
import { eq, sql } from "drizzle-orm";
import { authMiddleware, type AuthRequest } from "../middleware/auth";
import { awardPoints } from "../helpers/points";

const router: IRouter = Router();

function generateReferralCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 8; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

router.get("/my-code", authMiddleware, async (req: AuthRequest, res) => {
  let [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!)).limit(1);
  if (!user) { res.status(404).json({ error: "User not found" }); return; }

  if (!user.referralCode) {
    let code = generateReferralCode();
    let attempts = 0;
    while (attempts < 10) {
      const existing = await db.select().from(usersTable).where(eq(usersTable.referralCode, code)).limit(1);
      if (existing.length === 0) break;
      code = generateReferralCode();
      attempts++;
    }
    await db.update(usersTable).set({ referralCode: code }).where(eq(usersTable.id, req.userId!));
    user = { ...user, referralCode: code };
  }

  const referrals = await db.select({
    id: referralsTable.id,
    invitedId: referralsTable.invitedId,
    completedAt: referralsTable.completedAt,
    pointsAwarded: referralsTable.pointsAwarded,
    createdAt: referralsTable.createdAt,
  }).from(referralsTable).where(eq(referralsTable.inviterId, req.userId!));

  res.json({
    referralCode: user.referralCode,
    totalReferrals: referrals.length,
    completedReferrals: referrals.filter((r) => r.completedAt).length,
    referrals,
  });
});

router.post("/apply", authMiddleware, async (req: AuthRequest, res) => {
  const { code } = req.body;
  if (!code) { res.status(400).json({ error: "code required" }); return; }

  const [inviter] = await db.select().from(usersTable).where(eq(usersTable.referralCode, code.toUpperCase())).limit(1);
  if (!inviter) { res.status(404).json({ error: "Invalid referral code" }); return; }
  if (inviter.id === req.userId) { res.status(400).json({ error: "Cannot use your own referral code" }); return; }

  const existing = await db.select().from(referralsTable)
    .where(eq(referralsTable.invitedId, req.userId!))
    .limit(1);
  if (existing.length > 0) { res.status(400).json({ error: "Referral already applied" }); return; }

  const now = new Date();
  await db.insert(referralsTable).values({
    inviterId: inviter.id,
    invitedId: req.userId!,
    completedAt: now,
    pointsAwarded: true,
  });

  await awardPoints(inviter.id, "REFERRAL_COMPLETED", req.userId, `Referral completed by user ${req.userId}`);
  await awardPoints(req.userId!, "REFERRAL_COMPLETED", inviter.id, `Joined via referral from user ${inviter.id}`);

  res.json({ success: true, message: "Referral applied! You both earned 100 points." });
});

export default router;
