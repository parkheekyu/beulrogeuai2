import { columns, type Column, type InsertColumn, users, type User, type InsertUser } from "@shared/schema";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getColumn(id: number): Promise<Column | undefined>;
  createColumn(column: InsertColumn): Promise<Column>;
  getUserColumns(userId: number): Promise<Column[]>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private columns: Map<number, Column>;
  private currentUserId: number;
  private currentColumnId: number;

  constructor() {
    this.users = new Map();
    this.columns = new Map();
    this.currentUserId = 1;
    this.currentColumnId = 1;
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
}

export const storage = new MemStorage();
