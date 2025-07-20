import { 
  columns, type Column, type InsertColumn, 
  users, type User, type InsertUser,
  adTemplates, type AdTemplate, type InsertAdTemplate,
  adCreations, type AdCreation, type InsertAdCreation
} from "@shared/schema";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getColumn(id: number): Promise<Column | undefined>;
  createColumn(column: InsertColumn): Promise<Column>;
  getUserColumns(userId: number): Promise<Column[]>;
  
  // Ad template methods
  getAdTemplate(id: number): Promise<AdTemplate | undefined>;
  createAdTemplate(template: InsertAdTemplate): Promise<AdTemplate>;
  getAdTemplates(): Promise<AdTemplate[]>;
  
  // Ad creation methods
  getAdCreation(id: number): Promise<AdCreation | undefined>;
  createAdCreation(creation: InsertAdCreation): Promise<AdCreation>;
  getUserAdCreations(userId: number): Promise<AdCreation[]>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private columns: Map<number, Column>;
  private adTemplates: Map<number, AdTemplate>;
  private adCreations: Map<number, AdCreation>;
  private currentUserId: number;
  private currentColumnId: number;
  private currentAdTemplateId: number;
  private currentAdCreationId: number;

  constructor() {
    this.users = new Map();
    this.columns = new Map();
    this.adTemplates = new Map();
    this.adCreations = new Map();
    this.currentUserId = 1;
    this.currentColumnId = 1;
    this.currentAdTemplateId = 1;
    this.currentAdCreationId = 1;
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
}

export const storage = new MemStorage();
