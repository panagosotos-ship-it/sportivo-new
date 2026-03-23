import { pgTable, serial, text, integer, boolean, numeric, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { venuesTable } from "./venues";
import { sportTypeEnum } from "./venues";

export const surfaceTypeEnum = pgEnum("surface_type", [
  "ARTIFICIAL_GRASS",
  "NATURAL_GRASS",
  "CLAY",
  "HARD_COURT",
  "SYNTHETIC",
  "PARQUET",
  "CONCRETE",
]);

export const dayOfWeekEnum = pgEnum("day_of_week", ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"]);

export const courtsTable = pgTable("courts", {
  id: serial("id").primaryKey(),
  venueId: integer("venue_id").notNull().references(() => venuesTable.id),
  name: text("name").notNull(),
  sport: sportTypeEnum("sport").notNull(),
  surface: surfaceTypeEnum("surface").notNull(),
  isIndoor: boolean("is_indoor").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  amenities: text("amenities").array().notNull().default([]),
  recommendedShoes: text("recommended_shoes"),
  courtNotes: text("court_notes"),
});

export const availabilityRulesTable = pgTable("availability_rules", {
  id: serial("id").primaryKey(),
  courtId: integer("court_id").notNull().references(() => courtsTable.id),
  dayOfWeek: dayOfWeekEnum("day_of_week").notNull(),
  openTime: text("open_time").notNull(),
  closeTime: text("close_time").notNull(),
  slotDuration: integer("slot_duration").notNull().default(60),
  pricePerSlot: numeric("price_per_slot", { precision: 8, scale: 2 }).notNull(),
  isActive: boolean("is_active").notNull().default(true),
});

export const insertCourtSchema = createInsertSchema(courtsTable).omit({ id: true });
export type InsertCourt = z.infer<typeof insertCourtSchema>;
export type Court = typeof courtsTable.$inferSelect;
export type AvailabilityRule = typeof availabilityRulesTable.$inferSelect;
