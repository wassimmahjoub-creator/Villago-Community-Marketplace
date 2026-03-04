import { eq, and } from "drizzle-orm";
import { db } from "./db";
import {
  users,
  communities,
  userCommunities,
  vendorProfiles,
  type User,
  type Community,
  type VendorProfile,
} from "@shared/schema";
import { hashPassword } from "./auth";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(email: string, name: string, passwordHash: string): Promise<User>;
  updateUser(id: string, data: Partial<Pick<User, "name" | "type" | "avatarUrl" | "isOnboarded">>): Promise<User | undefined>;
  getCommunities(): Promise<Community[]>;
  setUserCommunities(userId: string, communityIds: string[], primaryId: string | null): Promise<void>;
  getUserCommunities(userId: string): Promise<Array<Community & { isPrimary: boolean }>>;
  getVendorProfile(userId: string): Promise<VendorProfile | undefined>;
  createVendorProfile(userId: string, data: Partial<VendorProfile>): Promise<VendorProfile>;
  updateVendorProfile(userId: string, data: Partial<VendorProfile>): Promise<VendorProfile | undefined>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email.toLowerCase()));
    return user;
  }

  async createUser(email: string, name: string, passwordHash: string): Promise<User> {
    const [user] = await db
      .insert(users)
      .values({ email: email.toLowerCase(), name, passwordHash })
      .returning();
    return user;
  }

  async updateUser(id: string, data: Partial<Pick<User, "name" | "type" | "avatarUrl" | "isOnboarded">>): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set(data)
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async getCommunities(): Promise<Community[]> {
    return db.select().from(communities);
  }

  async setUserCommunities(userId: string, communityIds: string[], primaryId: string | null): Promise<void> {
    await db.delete(userCommunities).where(eq(userCommunities.userId, userId));

    if (communityIds.length > 0) {
      await db.insert(userCommunities).values(
        communityIds.map(cId => ({
          userId,
          communityId: cId,
          isPrimary: cId === primaryId,
        }))
      );
    }
  }

  async getUserCommunities(userId: string): Promise<Array<Community & { isPrimary: boolean }>> {
    const rows = await db
      .select({
        id: communities.id,
        name: communities.name,
        type: communities.type,
        color: communities.color,
        icon: communities.icon,
        isPrimary: userCommunities.isPrimary,
      })
      .from(userCommunities)
      .innerJoin(communities, eq(userCommunities.communityId, communities.id))
      .where(eq(userCommunities.userId, userId));

    return rows.map(r => ({ ...r, isPrimary: r.isPrimary ?? false }));
  }

  async getVendorProfile(userId: string): Promise<VendorProfile | undefined> {
    const [profile] = await db.select().from(vendorProfiles).where(eq(vendorProfiles.userId, userId));
    return profile;
  }

  async createVendorProfile(userId: string, data: Partial<VendorProfile>): Promise<VendorProfile> {
    const [profile] = await db
      .insert(vendorProfiles)
      .values({ ...data, userId })
      .returning();
    return profile;
  }

  async updateVendorProfile(userId: string, data: Partial<VendorProfile>): Promise<VendorProfile | undefined> {
    const [profile] = await db
      .update(vendorProfiles)
      .set(data)
      .where(eq(vendorProfiles.userId, userId))
      .returning();
    return profile;
  }
}

export const storage = new DatabaseStorage();

export async function seedCommunities() {
  const existing = await db.select().from(communities);
  if (existing.length > 0) return;

  const seedData: Array<{ id: string; name: string; type: "nationality" | "language" | "identity" | "life_stage"; color: string; icon: string }> = [
    { id: "1", name: "Somali", type: "nationality", color: "#3B82F6", icon: "globe" },
    { id: "2", name: "Ethiopian", type: "nationality", color: "#3B82F6", icon: "globe" },
    { id: "3", name: "Nigerian", type: "nationality", color: "#3B82F6", icon: "globe" },
    { id: "4", name: "Haitian", type: "nationality", color: "#3B82F6", icon: "globe" },
    { id: "5", name: "French-speaking", type: "language", color: "#22C55E", icon: "message-circle" },
    { id: "6", name: "Arabic-speaking", type: "language", color: "#22C55E", icon: "message-circle" },
    { id: "7", name: "Swahili", type: "language", color: "#22C55E", icon: "message-circle" },
    { id: "8", name: "Spanish-speaking", type: "language", color: "#22C55E", icon: "message-circle" },
    { id: "9", name: "LGBTQ+", type: "identity", color: "#8B5CF6", icon: "heart" },
    { id: "10", name: "Muslim", type: "identity", color: "#8B5CF6", icon: "heart" },
    { id: "11", name: "Christian", type: "identity", color: "#8B5CF6", icon: "heart" },
    { id: "12", name: "Newcomer", type: "life_stage", color: "#F97316", icon: "compass" },
    { id: "13", name: "Established", type: "life_stage", color: "#F97316", icon: "compass" },
    { id: "14", name: "Elder", type: "life_stage", color: "#F97316", icon: "compass" },
  ];

  await db.insert(communities).values(seedData);
  console.log("Communities seeded successfully");
}
