import { db } from "./db";
import type { InferInsertModel } from "drizzle-orm";
import * as schema from "@shared/schema";

export interface QuizSubmissionShape {
  id?: number;
  gender: string;
  age: string;
  timeSpent: string;
  styleDesc: string;
  colors: string;
  priority: string;
  shoppingFrequency: string;
  suggestions: string;
  garmentPreference?: string | null;
  outfitFavorite?: string | null;
  boldColors?: string | null;
  budget?: string | null;
  lifestylePrimary?: string | null;
  personalityType?: string | null;
  fashionGoal?: string | null;
  accessoryUsage?: string | null;
  footwearChoice?: string | null;
  trendInfluence?: string | null;
  materialPreference?: string | null;
  idealFit?: string | null;
  calculatedResult: string;
  email?: string | null;
  userFeedback?: string | null;
  createdAt?: Date | null;
}

function safeInsert<T>(value: T): Promise<T> {
  return Promise.resolve(value);
}

export class StorageFallback {
  private users = new Map<string, any>();
  private savedDesigns: any[] = [];
  private chatMessages: any[] = [];

  async createQuizSubmission(input: QuizSubmissionShape): Promise<QuizSubmissionShape> {
    return {
      id: Date.now(),
      ...input,
      createdAt: new Date(),
    };
  }

  async createOrUpdateUser(input: any) {
    const id = input.id || `user-${Date.now()}`;
    const user = { ...input, id, createdAt: input.createdAt || new Date() };
    this.users.set(id, user);
    return user;
  }

  async getUser(id: string) {
    return this.users.get(id) || null;
  }

  async getUserByEmail(email: string) {
    for (const user of Array.from(this.users.values())) {
      if (user.email === email) return user;
    }
    return null;
  }

  async saveDesign(input: { userId: string, prompt: string, imageUrl: string }) {
    const design = { id: Date.now(), ...input, createdAt: new Date() };
    this.savedDesigns.push(design);
    return design;
  }

  async getSavedDesignsByUserId(userId: string) {
    return this.savedDesigns.filter(d => d.userId === userId);
  }

  async saveChatMessage(input: { userId: string, role: string, content: string }) {
    const msg = { id: Date.now(), ...input, createdAt: new Date() };
    this.chatMessages.push(msg);
    return msg;
  }

  async getChatMessages(userId: string) {
    return this.chatMessages.filter(m => m.userId === userId);
  }

  async getResultsByUserId(userId: string) {
    return [];
  }

  async createResult(input: any) {
    return { id: Date.now(), ...input, createdAt: new Date() };
  }

  async updateQuizFeedback(id: number, feedback: string) {
    return { id, feedback };
  }

  async deleteUser(id: string) {
    return { id, deleted: true };
  }

  async getAdvancedAnalytics() {
    return {
      totalUsers: this.users.size,
      totalQuizzes: 0,
      totalDesigns: this.savedDesigns.length,
      totalChats: this.chatMessages.length,
      conversionRate: 0,
      avgConfidence: 0,
    };
  }

  async getAllUsers() {
    return Array.from(this.users.values());
  }

  async getAllDesigns() {
    return this.savedDesigns;
  }

  async deleteDesign(id: number) {
    this.savedDesigns = this.savedDesigns.filter(d => d.id !== id);
    return { id, deleted: true };
  }

  async getAllChatMessages() {
    return this.chatMessages;
  }
}

export const storageFallback = new StorageFallback();
