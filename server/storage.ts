import { 
  columns, type Column, type InsertColumn, 
  users, type User, type InsertUser,
  adTemplates, type AdTemplate, type InsertAdTemplate,
  adCreations, type AdCreation, type InsertAdCreation,
  businessProfiles, type BusinessProfile, type InsertBusinessProfile
} from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getColumn(id: number): Promise<Column | undefined>;
  createColumn(column: InsertColumn): Promise<Column>;
  getUserColumns(userId: number): Promise<Column[]>;
  
  // Business profile methods
  getBusinessProfiles(): Promise<BusinessProfile[]>;
  getBusinessProfile(id: number): Promise<BusinessProfile | undefined>;
  createBusinessProfile(profile: InsertBusinessProfile): Promise<BusinessProfile>;
  updateBusinessProfile(id: number, updateData: Partial<InsertBusinessProfile>): Promise<BusinessProfile | null>;
  
  // Ad template methods
  getAdTemplate(id: number): Promise<AdTemplate | undefined>;
  createAdTemplate(template: InsertAdTemplate): Promise<AdTemplate>;
  getAdTemplates(): Promise<AdTemplate[]>;
  
  // Ad creation methods
  getAdCreation(id: number): Promise<AdCreation | undefined>;
  createAdCreation(creation: InsertAdCreation): Promise<AdCreation>;
  getUserAdCreations(userId: number): Promise<AdCreation[]>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async getColumn(id: number): Promise<Column | undefined> {
    const [column] = await db.select().from(columns).where(eq(columns.id, id));
    return column || undefined;
  }

  async createColumn(insertColumn: InsertColumn): Promise<Column> {
    const [column] = await db
      .insert(columns)
      .values(insertColumn)
      .returning();
    return column;
  }

  async getUserColumns(userId: number): Promise<Column[]> {
    return await db.select().from(columns);
  }

  async getBusinessProfiles(): Promise<BusinessProfile[]> {
    return await db.select().from(businessProfiles);
  }

  async getBusinessProfile(id: number): Promise<BusinessProfile | undefined> {
    const [profile] = await db.select().from(businessProfiles).where(eq(businessProfiles.id, id));
    return profile || undefined;
  }

  async createBusinessProfile(insertProfile: InsertBusinessProfile): Promise<BusinessProfile> {
    const [profile] = await db
      .insert(businessProfiles)
      .values(insertProfile)
      .returning();
    return profile;
  }

  async updateBusinessProfile(id: number, updateData: Partial<InsertBusinessProfile>): Promise<BusinessProfile | null> {
    const [updated] = await db
      .update(businessProfiles)
      .set(updateData)
      .where(eq(businessProfiles.id, id))
      .returning();
    return updated || null;
  }

  async getAdTemplate(id: number): Promise<AdTemplate | undefined> {
    const [template] = await db.select().from(adTemplates).where(eq(adTemplates.id, id));
    return template || undefined;
  }

  async createAdTemplate(insertTemplate: InsertAdTemplate): Promise<AdTemplate> {
    const [template] = await db
      .insert(adTemplates)
      .values(insertTemplate)
      .returning();
    return template;
  }

  async getAdTemplates(): Promise<AdTemplate[]> {
    return await db.select().from(adTemplates);
  }

  async getAdCreation(id: number): Promise<AdCreation | undefined> {
    const [creation] = await db.select().from(adCreations).where(eq(adCreations.id, id));
    return creation || undefined;
  }

  async createAdCreation(insertCreation: InsertAdCreation): Promise<AdCreation> {
    const [creation] = await db
      .insert(adCreations)
      .values(insertCreation)
      .returning();
    return creation;
  }

  async getUserAdCreations(userId: number): Promise<AdCreation[]> {
    return await db.select().from(adCreations);
  }
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private columns: Map<number, Column>;
  private adTemplates: Map<number, AdTemplate>;
  private adCreations: Map<number, AdCreation>;
  private businessProfiles: Map<number, BusinessProfile>;
  private currentUserId: number;
  private currentColumnId: number;
  private currentAdTemplateId: number;
  private currentAdCreationId: number;
  private currentBusinessProfileId: number;

  constructor() {
    this.users = new Map();
    this.columns = new Map();
    this.adTemplates = new Map();
    this.adCreations = new Map();
    this.businessProfiles = new Map();
    this.currentUserId = 1;
    this.currentColumnId = 1;
    this.currentAdTemplateId = 1;
    this.currentAdCreationId = 1;
    this.currentBusinessProfileId = 1;
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentUserId++;
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async getColumn(id: number): Promise<Column | undefined> {
    return this.columns.get(id);
  }

  async createColumn(insertColumn: InsertColumn): Promise<Column> {
    const id = this.currentColumnId++;
    const column: Column = { 
      ...insertColumn, 
      id, 
      createdAt: new Date(),
      relatedKeywords: insertColumn.relatedKeywords || null,
      targetAudience: insertColumn.targetAudience || null,
      problem: insertColumn.problem || null,
      solution: insertColumn.solution || null,
      actionInduction: insertColumn.actionInduction || null,
      businessProfile: insertColumn.businessProfile || null,
      keywordAnalysis: insertColumn.keywordAnalysis || null
    };
    this.columns.set(id, column);
    return column;
  }

  async getUserColumns(userId: number): Promise<Column[]> {
    // For simplicity, return all columns since we don't have user association yet
    return Array.from(this.columns.values());
  }

  // Ad template methods
  async getAdTemplate(id: number): Promise<AdTemplate | undefined> {
    return this.adTemplates.get(id);
  }

  async createAdTemplate(insertTemplate: InsertAdTemplate): Promise<AdTemplate> {
    const id = this.currentAdTemplateId++;
    const template: AdTemplate = { 
      ...insertTemplate, 
      id, 
      createdAt: new Date(),
      backgroundImage: insertTemplate.backgroundImage || null
    };
    this.adTemplates.set(id, template);
    return template;
  }

  async getAdTemplates(): Promise<AdTemplate[]> {
    return Array.from(this.adTemplates.values());
  }

  // Ad creation methods
  async getAdCreation(id: number): Promise<AdCreation | undefined> {
    return this.adCreations.get(id);
  }

  async createAdCreation(insertCreation: InsertAdCreation): Promise<AdCreation> {
    const id = this.currentAdCreationId++;
    const creation: AdCreation = { 
      ...insertCreation, 
      id, 
      createdAt: new Date(),
      templateId: insertCreation.templateId || null,
      backgroundImage: insertCreation.backgroundImage || null
    };
    this.adCreations.set(id, creation);
    return creation;
  }

  async getUserAdCreations(userId: number): Promise<AdCreation[]> {
    // For simplicity, return all ad creations since we don't have user association yet
    return Array.from(this.adCreations.values());
  }

  // Business profile methods
  async getBusinessProfiles(): Promise<BusinessProfile[]> {
    return Array.from(this.businessProfiles.values());
  }

  async getBusinessProfile(id: number): Promise<BusinessProfile | undefined> {
    return this.businessProfiles.get(id);
  }

  async createBusinessProfile(insertProfile: InsertBusinessProfile): Promise<BusinessProfile> {
    const id = this.currentBusinessProfileId++;
    const profile: BusinessProfile = {
      ...insertProfile,
      id,
      createdAt: new Date(),
      updatedAt: new Date(),
      description: insertProfile.description || null,
      story: insertProfile.story || null,
      writingStyle: insertProfile.writingStyle || null
    };
    this.businessProfiles.set(id, profile);
    return profile;
  }

  async updateBusinessProfile(id: number, updateData: Partial<InsertBusinessProfile>): Promise<BusinessProfile | null> {
    const existing = this.businessProfiles.get(id);
    if (!existing) {
      return null;
    }
    
    const updated: BusinessProfile = {
      ...existing,
      ...updateData,
      updatedAt: new Date(),
    };
    this.businessProfiles.set(id, updated);
    return updated;
  }
}

export const storage = new DatabaseStorage();
