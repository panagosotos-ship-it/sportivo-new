import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { teamsTable, teamMembersTable, usersTable } from "@workspace/db/schema";
import { eq, and, desc, sql } from "drizzle-orm";
import { authMiddleware, optionalAuth, type AuthRequest } from "../middleware/auth";

const router: IRouter = Router();

function makeSlug(name: string) {
  return name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "").slice(0, 40) + "-" + Math.random().toString(36).slice(2, 6);
}

async function enrichTeam(team: typeof teamsTable.$inferSelect, userId?: number) {
  const members = await db
    .select({
      id: teamMembersTable.id,
      userId: teamMembersTable.userId,
      role: teamMembersTable.role,
      joinedAt: teamMembersTable.joinedAt,
      firstName: usersTable.firstName,
      lastName: usersTable.lastName,
      image: usersTable.image,
    })
    .from(teamMembersTable)
    .innerJoin(usersTable, eq(teamMembersTable.userId, usersTable.id))
    .where(eq(teamMembersTable.teamId, team.id));

  const [creator] = await db.select().from(usersTable).where(eq(usersTable.id, team.createdById)).limit(1);
  const myMembership = userId ? members.find((m) => m.userId === userId) : null;

  return {
    ...team,
    memberCount: members.length,
    members: members.map((m) => ({
      id: m.id,
      userId: m.userId,
      name: `${m.firstName} ${m.lastName}`,
      image: m.image,
      role: m.role,
      joinedAt: m.joinedAt,
    })),
    creatorName: creator ? `${creator.firstName} ${creator.lastName}` : "",
    isMember: !!myMembership,
    myRole: myMembership?.role ?? null,
  };
}

router.get("/", optionalAuth, async (req: AuthRequest, res) => {
  const { sport, page = "1" } = req.query as Record<string, string>;
  const pageNum = Math.max(1, parseInt(page) || 1);
  const limit = 20;
  const offset = (pageNum - 1) * limit;

  let query = db.select().from(teamsTable).orderBy(desc(teamsTable.points)).limit(limit).offset(offset).$dynamic();
  if (sport) query = query.where(eq(teamsTable.sport, sport as any));

  const teams = await query;
  const enriched = await Promise.all(teams.map((t) => enrichTeam(t, req.userId)));
  res.json({ teams: enriched, page: pageNum });
});

router.get("/:id", optionalAuth, async (req: AuthRequest, res) => {
  const { id } = req.params;
  const [team] = await db.select().from(teamsTable).where(eq(teamsTable.id, parseInt(id))).limit(1);
  if (!team) { res.status(404).json({ error: "Team not found" }); return; }
  res.json(await enrichTeam(team, req.userId));
});

router.post("/", authMiddleware, async (req: AuthRequest, res) => {
  const { name, sport, description } = req.body;
  if (!name || !sport) { res.status(400).json({ error: "name and sport required" }); return; }

  const slug = makeSlug(name);
  const [team] = await db.insert(teamsTable).values({
    name, slug, sport, description: description ?? null,
    createdById: req.userId!,
  }).returning();

  await db.insert(teamMembersTable).values({
    teamId: team.id,
    userId: req.userId!,
    role: "OWNER",
  });

  res.status(201).json(await enrichTeam(team, req.userId));
});

router.post("/:id/join", authMiddleware, async (req: AuthRequest, res) => {
  const teamId = parseInt(req.params.id);
  const [team] = await db.select().from(teamsTable).where(eq(teamsTable.id, teamId)).limit(1);
  if (!team) { res.status(404).json({ error: "Team not found" }); return; }

  const existing = await db.select().from(teamMembersTable)
    .where(and(eq(teamMembersTable.teamId, teamId), eq(teamMembersTable.userId, req.userId!)))
    .limit(1);
  if (existing.length > 0) { res.status(400).json({ error: "Already a member" }); return; }

  await db.insert(teamMembersTable).values({ teamId, userId: req.userId!, role: "MEMBER" });
  res.json(await enrichTeam(team, req.userId));
});

router.post("/:id/leave", authMiddleware, async (req: AuthRequest, res) => {
  const teamId = parseInt(req.params.id);
  const [team] = await db.select().from(teamsTable).where(eq(teamsTable.id, teamId)).limit(1);
  if (!team) { res.status(404).json({ error: "Team not found" }); return; }

  if (team.createdById === req.userId) { res.status(400).json({ error: "Owner cannot leave team" }); return; }

  await db.delete(teamMembersTable)
    .where(and(eq(teamMembersTable.teamId, teamId), eq(teamMembersTable.userId, req.userId!)));

  res.json({ success: true });
});

export default router;
