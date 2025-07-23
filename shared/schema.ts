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

// 사업체 프로필 테이블
export const businessProfiles = pgTable("business_profiles", {
  id: serial("id").primaryKey(),
  writerName: text("writer_name"),
  businessName: text("business_name"),
  position: text("position"),
  experience: text("experience"),
  achievements: text("achievements"),
  specialties: text("specialties"),
  differentiators: text("differentiators"),
  credentials: text("credentials"),
  contact: text("contact"),
  description: text("description"),
  story: text("story"),
  writingStyle: text("writing_style"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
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
  description: z.string().optional(),
  story: z.string().optional(),
  writingStyle: z.string().optional(),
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

export const insertBusinessProfileSchema = createInsertSchema(businessProfiles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertColumn = z.infer<typeof insertColumnSchema>;
export type Column = typeof columns.$inferSelect;
export type BusinessProfile = typeof businessProfiles.$inferSelect;
export type InsertBusinessProfile = z.infer<typeof insertBusinessProfileSchema>;

// 광고 소재 템플릿 스키마
export const adTemplates = pgTable("ad_templates", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  category: text("category").notNull(), // "학원", "미용실", "카페" 등
  platform: text("platform").notNull(), // "instagram", "facebook", "flyer" 등
  format: text("format").notNull(), // "1:1", "9:16", "16:9" 등
  backgroundImage: text("background_image"),
  backgroundColor: text("background_color").default("#ffffff"),
  elements: jsonb("elements").notNull(), // 텍스트, 이미지 요소들
  createdAt: timestamp("created_at").defaultNow(),
});

// 사용자 생성 광고 소재 스키마
export const adCreations = pgTable("ad_creations", {
  id: serial("id").primaryKey(),
  templateId: integer("template_id").references(() => adTemplates.id),
  title: text("title").notNull(),
  elements: jsonb("elements").notNull(), // 수정된 요소들
  backgroundImage: text("background_image"),
  backgroundColor: text("background_color"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const adTemplateSchema = z.object({
  name: z.string(),
  category: z.string(),
  platform: z.string(),
  format: z.string(),
  backgroundImage: z.string().optional(),
  backgroundColor: z.string().default("#ffffff"),
  elements: z.array(z.object({
    id: z.string(),
    type: z.enum(["text", "image"]),
    content: z.string(),
    x: z.number(),
    y: z.number(),
    width: z.number(),
    height: z.number(),
    fontSize: z.number().optional(),
    fontColor: z.string().optional(),
    fontFamily: z.string().optional(),
    fontWeight: z.string().optional(),
    textAlign: z.string().optional(),
    rotation: z.number().optional(),
  })),
});

export const adCreationSchema = z.object({
  templateId: z.number().optional(),
  title: z.string(),
  elements: z.array(z.object({
    id: z.string(),
    type: z.enum(["text", "image"]),
    content: z.string(),
    x: z.number(),
    y: z.number(),
    width: z.number(),
    height: z.number(),
    fontSize: z.number().optional(),
    fontColor: z.string().optional(),
    fontFamily: z.string().optional(),
    fontWeight: z.string().optional(),
    textAlign: z.string().optional(),
    rotation: z.number().optional(),
  })),
  backgroundImage: z.string().optional(),
  backgroundColor: z.string().default("#ffffff"),
});

export const insertAdTemplateSchema = createInsertSchema(adTemplates).omit({
  id: true,
  createdAt: true,
});

export const insertAdCreationSchema = createInsertSchema(adCreations).omit({
  id: true,
  createdAt: true,
});

export type AdTemplate = typeof adTemplates.$inferSelect;
export type AdCreation = typeof adCreations.$inferSelect;
export type InsertAdTemplate = z.infer<typeof insertAdTemplateSchema>;
export type InsertAdCreation = z.infer<typeof insertAdCreationSchema>;
