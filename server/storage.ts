import { 
  columns, type Column, type InsertColumn, 
  users, type User, type UpsertUser,
  adTemplates, type AdTemplate, type InsertAdTemplate,
  adCreations, type AdCreation, type InsertAdCreation,
  businessProfiles, type BusinessProfile, type InsertBusinessProfile,
  references, type Reference, type InsertReference,
  savedColumnData, type SavedColumnData, type InsertSavedColumnData,
  customPrompts, type CustomPrompt, type InsertCustomPrompt
} from "@shared/schema";
import { db } from "./db";
import { eq, and } from "drizzle-orm";

export interface IStorage {
  // User operations for simple auth
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: UpsertUser): Promise<User>;
  updateUser(id: string, updateData: Partial<UpsertUser>): Promise<User>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Column methods with user association
  getColumn(id: number): Promise<Column | undefined>;
  createColumn(column: InsertColumn): Promise<Column>;
  getUserColumns(userId: string): Promise<Column[]>;
  
  // Business profile methods with user association
  getUserBusinessProfiles(userId: string): Promise<BusinessProfile[]>;
  getBusinessProfile(id: number): Promise<BusinessProfile | undefined>;
  createBusinessProfile(profile: InsertBusinessProfile): Promise<BusinessProfile>;
  updateBusinessProfile(id: number, updateData: Partial<InsertBusinessProfile>): Promise<BusinessProfile | null>;
  
  // Ad template methods (global)
  getAdTemplate(id: number): Promise<AdTemplate | undefined>;
  createAdTemplate(template: InsertAdTemplate): Promise<AdTemplate>;
  getAdTemplates(): Promise<AdTemplate[]>;
  
  // Ad creation methods with user association
  getAdCreation(id: number): Promise<AdCreation | undefined>;
  createAdCreation(creation: InsertAdCreation): Promise<AdCreation>;
  getUserAdCreations(userId: string): Promise<AdCreation[]>;
  
  // Reference methods with user association
  getReference(id: number): Promise<Reference | undefined>;
  createReference(reference: InsertReference): Promise<Reference>;
  getUserReferences(userId: string, category?: string): Promise<Reference[]>;
  updateReference(id: number, updateData: Partial<InsertReference>): Promise<Reference | null>;
  deleteReference(id: number): Promise<boolean>;
  
  // Saved column data methods with user association
  getSavedColumnData(userId: string): Promise<SavedColumnData[]>;
  getSavedColumnDataById(userId: string, id: number): Promise<SavedColumnData | undefined>;
  saveSavedColumnData(data: InsertSavedColumnData): Promise<SavedColumnData>;
  deleteSavedColumnData(userId: string, id: number): Promise<boolean>;
  
  // Custom prompt methods with user association
  getUserCustomPrompts(userId: string): Promise<CustomPrompt[]>;
  getCustomPrompt(id: number): Promise<CustomPrompt | undefined>;
  getUserDefaultPrompt(userId: string): Promise<CustomPrompt | undefined>;
  createCustomPrompt(prompt: InsertCustomPrompt): Promise<CustomPrompt>;
  updateCustomPrompt(id: number, updateData: Partial<InsertCustomPrompt>): Promise<CustomPrompt | null>;
  deleteCustomPrompt(id: number): Promise<boolean>;
  setDefaultPrompt(userId: string, promptId: number): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  // User operations for simple auth
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .returning();
    return user;
  }

  async updateUser(id: string, updateData: Partial<UpsertUser>): Promise<User> {
    const [user] = await db
      .update(users)
      .set({
        ...updateData,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Column methods with user association
  async getColumn(id: number): Promise<Column | undefined> {
    const [column] = await db.select().from(columns).where(eq(columns.id, id));
    return column || undefined;
  }

  async createColumn(insertColumn: any): Promise<Column> {
    const [column] = await db
      .insert(columns)
      .values(insertColumn)
      .returning();
    return column;
  }

  async getUserColumns(userId: string): Promise<Column[]> {
    return await db.select().from(columns).where(eq(columns.userId, userId));
  }

  // Business profile methods with user association
  async getUserBusinessProfiles(userId: string): Promise<BusinessProfile[]> {
    return await db.select().from(businessProfiles).where(eq(businessProfiles.userId, userId));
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

  // Ad template methods (global)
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

  // Ad creation methods with user association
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

  async getUserAdCreations(userId: string): Promise<AdCreation[]> {
    return await db.select().from(adCreations).where(eq(adCreations.userId, userId));
  }

  // Reference operations with user association
  async getReference(id: number): Promise<Reference | undefined> {
    const [reference] = await db.select().from(references).where(eq(references.id, id));
    return reference;
  }

  async createReference(referenceData: InsertReference): Promise<Reference> {
    const [reference] = await db
      .insert(references)
      .values({
        ...referenceData,
        updatedAt: new Date(),
      })
      .returning();
    return reference;
  }

  async getUserReferences(userId: string, category?: string): Promise<Reference[]> {
    if (category) {
      return await db.select()
        .from(references)
        .where(and(eq(references.userId, userId), eq(references.category, category)));
    }
    return await db.select()
      .from(references)
      .where(eq(references.userId, userId));
  }

  async updateReference(id: number, updateData: Partial<InsertReference>): Promise<Reference | null> {
    const [reference] = await db
      .update(references)
      .set({
        ...updateData,
        updatedAt: new Date(),
      })
      .where(eq(references.id, id))
      .returning();
    return reference || null;
  }

  async deleteReference(id: number): Promise<boolean> {
    const result = await db.delete(references).where(eq(references.id, id));
    return (result.rowCount || 0) > 0;
  }

  // Saved column data operations with user association
  async getSavedColumnData(userId: string): Promise<SavedColumnData[]> {
    return await db.select()
      .from(savedColumnData)
      .where(eq(savedColumnData.userId, userId))
      .orderBy(savedColumnData.createdAt);
  }

  async getSavedColumnDataById(userId: string, id: number): Promise<SavedColumnData | undefined> {
    const [data] = await db.select()
      .from(savedColumnData)
      .where(and(eq(savedColumnData.id, id), eq(savedColumnData.userId, userId)));
    return data;
  }

  async saveSavedColumnData(data: InsertSavedColumnData): Promise<SavedColumnData> {
    const [savedData] = await db
      .insert(savedColumnData)
      .values({
        ...data,
        updatedAt: new Date(),
      })
      .returning();
    return savedData;
  }

  async deleteSavedColumnData(userId: string, id: number): Promise<boolean> {
    const result = await db
      .delete(savedColumnData)
      .where(and(eq(savedColumnData.id, id), eq(savedColumnData.userId, userId)));
    return (result.rowCount || 0) > 0;
  }

  // Custom prompt operations with user association
  async getUserCustomPrompts(userId: string, contentType?: string): Promise<CustomPrompt[]> {
    const conditions = [eq(customPrompts.userId, userId)];
    if (contentType) {
      conditions.push(eq(customPrompts.contentType, contentType));
    }
    
    return await db.select()
      .from(customPrompts)
      .where(and(...conditions))
      .orderBy(customPrompts.createdAt);
  }

  async getCustomPrompt(id: number): Promise<CustomPrompt | undefined> {
    const [prompt] = await db.select()
      .from(customPrompts)
      .where(eq(customPrompts.id, id));
    return prompt;
  }

  async getUserDefaultPrompt(userId: string, contentType?: string): Promise<CustomPrompt | undefined> {
    const conditions = [eq(customPrompts.userId, userId), eq(customPrompts.isDefault, true)];
    if (contentType) {
      conditions.push(eq(customPrompts.contentType, contentType));
    }
    
    const [prompt] = await db.select()
      .from(customPrompts)
      .where(and(...conditions));
    return prompt;
  }

  async createCustomPrompt(promptData: InsertCustomPrompt): Promise<CustomPrompt> {
    // 새로운 기본 프롬프트를 생성하는 경우, 같은 contentType의 기존 기본 프롬프트를 해제
    if (promptData.isDefault) {
      await db.update(customPrompts)
        .set({ isDefault: false })
        .where(and(
          eq(customPrompts.userId, promptData.userId), 
          eq(customPrompts.isDefault, true),
          eq(customPrompts.contentType, promptData.contentType || 'brand_blog')
        ));
    }

    const [prompt] = await db
      .insert(customPrompts)
      .values(promptData)
      .returning();
    return prompt;
  }

  async updateCustomPrompt(id: number, updateData: Partial<InsertCustomPrompt>): Promise<CustomPrompt | null> {
    // 기본 프롬프트로 설정하는 경우, 다른 기본 프롬프트들을 해제
    if (updateData.isDefault) {
      const [currentPrompt] = await db.select()
        .from(customPrompts)
        .where(eq(customPrompts.id, id));
      
      if (currentPrompt) {
        await db.update(customPrompts)
          .set({ isDefault: false })
          .where(and(eq(customPrompts.userId, currentPrompt.userId), eq(customPrompts.isDefault, true)));
      }
    }

    const [prompt] = await db
      .update(customPrompts)
      .set({
        ...updateData,
        updatedAt: new Date(),
      })
      .where(eq(customPrompts.id, id))
      .returning();
    return prompt || null;
  }

  async deleteCustomPrompt(id: number): Promise<boolean> {
    const result = await db.delete(customPrompts).where(eq(customPrompts.id, id));
    return (result.rowCount || 0) > 0;
  }

  async setDefaultPrompt(userId: string, promptId: number): Promise<boolean> {
    // 기존 기본 프롬프트 해제
    await db.update(customPrompts)
      .set({ isDefault: false })
      .where(and(eq(customPrompts.userId, userId), eq(customPrompts.isDefault, true)));

    // 새로운 기본 프롬프트 설정
    const result = await db.update(customPrompts)
      .set({ isDefault: true })
      .where(and(eq(customPrompts.id, promptId), eq(customPrompts.userId, userId)));
    
    return (result.rowCount || 0) > 0;
  }
}



export const storage = new DatabaseStorage();
