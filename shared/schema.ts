import { pgTable, text, serial, integer, boolean, timestamp, jsonb, varchar, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table for Replit Auth
export const users = pgTable("users", {
  id: varchar("id").primaryKey().notNull(),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  password: varchar("password"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const columns = pgTable("columns", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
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
  subtitles: jsonb("subtitles"),
  pdfContent: text("pdf_content"),
  researchData: jsonb("research_data"),
  keywordAnalysis: jsonb("keyword_analysis"),
  createdAt: timestamp("created_at").defaultNow(),
});

// 저장된 칼럼 데이터 (진행상황 저장용)
export const savedColumnData = pgTable("saved_column_data", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  name: text("name").notNull(), // 저장명 (메인키워드 기반)
  columnData: jsonb("column_data").notNull(), // 전체 칼럼 데이터
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// 사업체 프로필 테이블
export const businessProfiles = pgTable("business_profiles", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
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
  content: true, // 서버에서 AI로 생성되므로 클라이언트 요청에서 제외
}).extend({
  businessProfile: businessProfileSchema.optional(),
  subtitles: z.array(z.string()).optional(),
  pdfContent: z.string().optional(),
  researchData: z.any().optional(),
});

export const insertBusinessProfileSchema = createInsertSchema(businessProfiles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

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
  userId: varchar("user_id").notNull().references(() => users.id),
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

// 레퍼런스 저장소 테이블
export const references = pgTable("references", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  category: text("category").notNull(), // "speech", "education", "business" 등
  type: text("type").notNull(), // "pdf", "text"
  content: text("content"), // 텍스트 콘텐츠 또는 PDF에서 추출한 텍스트
  filePath: text("file_path"), // PDF 파일 경로 (업로드된 경우)
  tags: text("tags"), // 쉼표로 구분된 태그들
  description: text("description"), // 간단한 설명
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const referenceSchema = z.object({
  title: z.string().min(1, "제목을 입력해주세요"),
  category: z.string().min(1, "카테고리를 선택해주세요"),
  type: z.enum(["pdf", "text"]),
  content: z.string().optional(),
  tags: z.string().optional(),
  description: z.string().optional(),
});

export const insertReferenceSchema = createInsertSchema(references).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type Reference = typeof references.$inferSelect;
export type InsertReference = z.infer<typeof insertReferenceSchema>;

export const adCreationSchema = z.object({
  userId: z.string(),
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

export const insertSavedColumnDataSchema = createInsertSchema(savedColumnData).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// 사용자 정의 프롬프트 테이블
export const customPrompts = pgTable("custom_prompts", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  content: text("content").notNull(),
  contentType: text("content_type").notNull().default("brand_blog"), // "brand_blog", "review", "column"
  isDefault: boolean("is_default").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertCustomPromptSchema = createInsertSchema(customPrompts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Type definitions
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type UpdateUser = Partial<Omit<InsertUser, 'id' | 'createdAt'>>;
export type InsertColumn = z.infer<typeof insertColumnSchema>;
export type Column = typeof columns.$inferSelect;
export type BusinessProfile = typeof businessProfiles.$inferSelect;
export type InsertBusinessProfile = z.infer<typeof insertBusinessProfileSchema>;
export type AdTemplate = typeof adTemplates.$inferSelect;
export type AdCreation = typeof adCreations.$inferSelect;
export type InsertAdTemplate = z.infer<typeof insertAdTemplateSchema>;
export type InsertAdCreation = z.infer<typeof insertAdCreationSchema>;
export type SavedColumnData = typeof savedColumnData.$inferSelect;
export type InsertSavedColumnData = z.infer<typeof insertSavedColumnDataSchema>;
export type CustomPrompt = typeof customPrompts.$inferSelect;
export type InsertCustomPrompt = z.infer<typeof insertCustomPromptSchema>;
