import { pgTable, serial, integer, numeric, text, timestamp, boolean, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { courtsTable } from "./courts";
import { bookingsTable } from "./bookings";
import { sportTypeEnum } from "./venues";

export const skillLevelEnum = pgEnum("skill_level", ["BEGINNER", "INTERMEDIATE", "ADVANCED", "PRO", "ANY"]);
export const genderPrefEnum = pgEnum("gender_preference", ["MIXED", "MALE_ONLY", "FEMALE_ONLY"]);
export const gameStatusEnum = pgEnum("game_status", ["OPEN", "FULL", "CONFIRMED", "CANCELLED", "COMPLETED"]);
export const gamePlayerStatusEnum = pgEnum("game_player_status", ["JOINED", "WAITLISTED", "CANCELLED", "REFUNDED"]);

export const openGamesTable = pgTable("open_games", {
  id: serial("id").primaryKey(),
  organizerId: integer("organizer_id").notNull().references(() => usersTable.id),
  bookingId: integer("booking_id").references(() => bookingsTable.id),
  courtId: integer("court_id").notNull().references(() => courtsTable.id),
  sport: sportTypeEnum("sport").notNull(),
  maxPlayers: integer("max_players").notNull(),
  minPlayers: integer("min_players").notNull(),
  skillLevel: skillLevelEnum("skill_level").notNull().default("ANY"),
  genderPreference: genderPrefEnum("gender_preference").notNull().default("MIXED"),
  description: text("description"),
  status: gameStatusEnum("status").notNull().default("OPEN"),
  pricePerPlayer: numeric("price_per_player", { precision: 8, scale: 2 }).notNull(),
  isPublic: boolean("is_public").notNull().default(true),
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time").notNull(),
  fulfillmentCheckAt: timestamp("fulfillment_check_at"),
  fulfilledAt: timestamp("fulfilled_at"),
  cancelledAt: timestamp("cancelled_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const openGamePlayersTable = pgTable("open_game_players", {
  id: serial("id").primaryKey(),
  openGameId: integer("open_game_id").notNull().references(() => openGamesTable.id),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  status: gamePlayerStatusEnum("status").notNull().default("JOINED"),
  paidAmount: numeric("paid_amount", { precision: 8, scale: 2 }),
  stripePaymentIntentId: text("stripe_payment_intent_id"),
  joinedAt: timestamp("joined_at").defaultNow().notNull(),
  cancelledAt: timestamp("cancelled_at"),
});

export const insertOpenGameSchema = createInsertSchema(openGamesTable).omit({ id: true, createdAt: true });
export type InsertOpenGame = z.infer<typeof insertOpenGameSchema>;
export type OpenGame = typeof openGamesTable.$inferSelect;
export type OpenGamePlayer = typeof openGamePlayersTable.$inferSelect;
