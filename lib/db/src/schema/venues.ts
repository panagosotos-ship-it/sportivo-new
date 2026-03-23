import { pgTable, serial, text, integer, numeric, boolean, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { citiesTable } from "./cities";
import { usersTable } from "./users";

export const venueStatusEnum = pgEnum("venue_status", ["DRAFT", "PENDING_REVIEW", "ACTIVE", "SUSPENDED", "CLOSED"]);
export const sportTypeEnum = pgEnum("sport_type", ["FOOTBALL_5X5", "FOOTBALL_7X7", "FOOTBALL_11X11", "TENNIS", "PADEL", "BASKETBALL"]);

export const venuesTable = pgTable("venues", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  address: text("address").notNull(),
  latitude: numeric("latitude", { precision: 10, scale: 7 }),
  longitude: numeric("longitude", { precision: 10, scale: 7 }),
  phone: text("phone"),
  website: text("website"),
  status: venueStatusEnum("status").notNull().default("DRAFT"),
  isActive: boolean("is_active").notNull().default(false),
  avgRating: numeric("avg_rating", { precision: 3, scale: 2 }).notNull().default("0"),
  reviewCount: integer("review_count").notNull().default(0),
  cityId: integer("city_id").notNull().references(() => citiesTable.id),
  ownerId: integer("owner_id").notNull().references(() => usersTable.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const venueImagesTable = pgTable("venue_images", {
  id: serial("id").primaryKey(),
  venueId: integer("venue_id").notNull().references(() => venuesTable.id),
  url: text("url").notNull(),
  publicId: text("public_id"),
  isPrimary: boolean("is_primary").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  alt: text("alt"),
});

export const venueSportsTable = pgTable("venue_sports", {
  id: serial("id").primaryKey(),
  venueId: integer("venue_id").notNull().references(() => venuesTable.id),
  sport: sportTypeEnum("sport").notNull(),
});

export const insertVenueSchema = createInsertSchema(venuesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertVenue = z.infer<typeof insertVenueSchema>;
export type Venue = typeof venuesTable.$inferSelect;
export type VenueImage = typeof venueImagesTable.$inferSelect;
