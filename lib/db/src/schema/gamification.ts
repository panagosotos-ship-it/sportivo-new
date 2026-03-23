import {
  pgTable, serial, integer, text, timestamp, pgEnum, numeric, boolean,
} from "drizzle-orm/pg-core";
import { usersTable } from "./users";
import { sportTypeEnum } from "./venues";

export const pointEventTypeEnum = pgEnum("point_event_type", [
  "GAME_PLAYED",
  "GAME_WON",
  "GAME_DRAW",
  "OPEN_GAME_JOINED",
  "OPEN_GAME_FILLED",
  "REFERRAL_SENT",
  "REFERRAL_COMPLETED",
  "FIRST_BOOKING",
  "SPORTSMANSHIP_BONUS",
]);

export const teamRoleEnum = pgEnum("team_role", ["OWNER", "MEMBER"]);

export const pointsEventsTable = pgTable("points_events", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  type: pointEventTypeEnum("type").notNull(),
  amount: integer("amount").notNull(),
  description: text("description"),
  refId: integer("ref_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const referralsTable = pgTable("referrals", {
  id: serial("id").primaryKey(),
  inviterId: integer("inviter_id").notNull().references(() => usersTable.id),
  invitedId: integer("invited_id").notNull().references(() => usersTable.id),
  completedAt: timestamp("completed_at"),
  pointsAwarded: boolean("points_awarded").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const teamsTable = pgTable("teams", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  sport: sportTypeEnum("sport").notNull(),
  description: text("description"),
  createdById: integer("created_by_id").notNull().references(() => usersTable.id),
  wins: integer("wins").notNull().default(0),
  losses: integer("losses").notNull().default(0),
  draws: integer("draws").notNull().default(0),
  points: integer("points").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const teamMembersTable = pgTable("team_members", {
  id: serial("id").primaryKey(),
  teamId: integer("team_id").notNull().references(() => teamsTable.id),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  role: teamRoleEnum("role").notNull().default("MEMBER"),
  joinedAt: timestamp("joined_at").defaultNow().notNull(),
});

export type PointsEvent = typeof pointsEventsTable.$inferSelect;
export type Referral = typeof referralsTable.$inferSelect;
export type Team = typeof teamsTable.$inferSelect;
export type TeamMember = typeof teamMembersTable.$inferSelect;
