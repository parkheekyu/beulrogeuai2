import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const columns = pgTable("columns", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  mainKeyword: text("main_keyword").notNull(),
  relatedKeywords: text("related_keywords"),
  category: text("category").notNull(),
  targetAudience: text("target_audience"),
  problem: text("problem"),
  solution: text("solution"),
  actionInduction: text("action_induction"),
  businessProfile: jsonb("business_profile"),
  keywordAnalysis: jsonb("keyword_analysis"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const businessProfileSchema = z.object({
  writerName: z.string().optional(),
  businessName: z.string().optional(),
  position: z.string().optional(),
  experience: z.string().optional(),
  achievements: z.string().optional(),
  specialties: z.string().optional(),
  differentiators: z.string().optional(),
  credentials: z.string().optional(),
  contact: z.string().optional(),
});

export const insertColumnSchema = createInsertSchema(columns).omit({
  id: true,
  createdAt: true,
  content: true, // AI가 생성하므로 제외
}).extend({
  businessProfile: businessProfileSchema.optional(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertColumn = z.infer<typeof insertColumnSchema>;
export type Column = typeof columns.$inferSelect;
export type BusinessProfile = z.infer<typeof businessProfileSchema>;
