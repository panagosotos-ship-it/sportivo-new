import {
  pgTable, serial, integer, numeric, text, timestamp, pgEnum,
} from "drizzle-orm/pg-core";
import { usersTable } from "./users";
import { courtsTable } from "./courts";
import { venuesTable } from "./venues";
import { bookingsTable } from "./bookings";
import { openGamesTable } from "./games";
import { sportTypeEnum } from "./venues";

export const matchStatusEnum = pgEnum("match_status", [
  "PENDING",
  "COMPLETED",
  "DISPUTED",
  "CANCELLED",
]);

export const matchTeamEnum = pgEnum("match_team", [
  "TEAM_A",
  "TEAM_B",
  "NONE",
]);

export const reportStatusEnum = pgEnum("report_status", [
  "PENDING",
  "REVIEWED",
  "RESOLVED",
  "DISMISSED",
]);

export const matchesTable = pgTable("matches", {
  id: serial("id").primaryKey(),
  sport: sportTypeEnum("sport").notNull(),
  venueId: integer("venue_id").notNull().references(() => venuesTable.id),
  courtId: integer("court_id").references(() => courtsTable.id),
  bookingId: integer("booking_id").references(() => bookingsTable.id),
  openGameId: integer("open_game_id").references(() => openGamesTable.id),
  organizerId: integer("organizer_id").notNull().references(() => usersTable.id),
  status: matchStatusEnum("status").notNull().default("PENDING"),
  scheduledAt: timestamp("scheduled_at").notNull(),
  completedAt: timestamp("completed_at"),
  scoreTeamA: integer("score_team_a"),
  scoreTeamB: integer("score_team_b"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const matchParticipantsTable = pgTable("match_participants", {
  id: serial("id").primaryKey(),
  matchId: integer("match_id").notNull().references(() => matchesTable.id),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  team: matchTeamEnum("team").notNull().default("NONE"),
  confirmedAt: timestamp("confirmed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const playerStatsTable = pgTable("player_stats", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  sport: sportTypeEnum("sport").notNull(),
  gamesPlayed: integer("games_played").notNull().default(0),
  wins: integer("wins").notNull().default(0),
  losses: integer("losses").notNull().default(0),
  draws: integer("draws").notNull().default(0),
  rating: numeric("rating", { precision: 6, scale: 2 }).notNull().default("1000"),
  sportsmanshipScore: numeric("sportsmanship_score", { precision: 4, scale: 2 }).default("0"),
  sportsmanshipCount: integer("sportsmanship_count").notNull().default(0),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const playerRatingsTable = pgTable("player_ratings", {
  id: serial("id").primaryKey(),
  matchId: integer("match_id").notNull().references(() => matchesTable.id),
  raterId: integer("rater_id").notNull().references(() => usersTable.id),
  ratedUserId: integer("rated_user_id").notNull().references(() => usersTable.id),
  rating: integer("rating").notNull(),
  feedback: text("feedback"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const matchReportsTable = pgTable("match_reports", {
  id: serial("id").primaryKey(),
  matchId: integer("match_id").notNull().references(() => matchesTable.id),
  reporterId: integer("reporter_id").notNull().references(() => usersTable.id),
  reportedUserId: integer("reported_user_id").notNull().references(() => usersTable.id),
  reason: text("reason").notNull(),
  details: text("details"),
  status: reportStatusEnum("status").notNull().default("PENDING"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Match = typeof matchesTable.$inferSelect;
export type MatchParticipant = typeof matchParticipantsTable.$inferSelect;
export type PlayerStats = typeof playerStatsTable.$inferSelect;
export type PlayerRating = typeof playerRatingsTable.$inferSelect;
export type MatchReport = typeof matchReportsTable.$inferSelect;
