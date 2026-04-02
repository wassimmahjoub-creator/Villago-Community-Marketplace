import { eq, and, sql, ilike, or, count, inArray, desc, asc, gte, lt, isNull } from "drizzle-orm";
import { db } from "./db";
import {
  users,
  communities,
  userCommunities,
  vendorProfiles,
  communityConfirmations,
  events,
  eventAttendees,
  directConversations,
  directMessages,
  referrals,
  subscriptions,
  promotionCampaigns,
  invoices,
  profileViews,
  communityQuestions,
  communityReplies,
  questionUpvotes,
  replyUpvotes,
  questionBookmarks,
  questionReports,
  type User,
  type Community,
  type VendorProfile,
  type CommunityConfirmation,
  type Event,
  type EventAttendee,
  type DirectConversation,
  type DirectMessage,
  type Referral,
  type Subscription,
  type PromotionCampaign,
  type Invoice,
  type ProfileView,
  type CommunityQuestion,
  type CommunityReply,
  type QuestionUpvote,
  type QuestionBookmark,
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

  async updateUser(id: string, data: Partial<Pick<User, "name" | "type" | "avatarUrl" | "isOnboarded" | "countryOfOrigin" | "cityOfOrigin" | "languages" | "dialects" | "interests" | "locationAddress">>): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set(data)
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async deleteUser(id: string): Promise<boolean> {
    const result = await db.delete(users).where(eq(users.id, id)).returning();
    return result.length > 0;
  }

  async getCommunities(): Promise<Community[]> {
    return db.select().from(communities);
  }

  async setUserCommunities(
    userId: string,
    communityIds: string[],
    primaryId: string | null,
    visibilityMap?: Record<string, "visible" | "matching" | "hidden">
  ): Promise<void> {
    await db.delete(userCommunities).where(eq(userCommunities.userId, userId));

    if (communityIds.length > 0) {
      await db.insert(userCommunities).values(
        communityIds.map(cId => ({
          userId,
          communityId: cId,
          isPrimary: cId === primaryId,
          visibility: visibilityMap?.[cId] || "visible",
        }))
      );
    }
  }

  async getUserCommunities(userId: string): Promise<Array<Community & { isPrimary: boolean; visibility: string }>> {
    const rows = await db
      .select({
        id: communities.id,
        name: communities.name,
        type: communities.type,
        color: communities.color,
        icon: communities.icon,
        parentId: communities.parentId,
        isPrimary: userCommunities.isPrimary,
        visibility: userCommunities.visibility,
      })
      .from(userCommunities)
      .innerJoin(communities, eq(userCommunities.communityId, communities.id))
      .where(eq(userCommunities.userId, userId));

    return rows.map(r => ({ ...r, isPrimary: r.isPrimary ?? false, visibility: r.visibility ?? "visible" }));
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

  async searchVendors(params: {
    q?: string;
    communityIds?: string[];
    countries?: string[];
    service?: string;
    lat?: number;
    lng?: number;
    radius?: number;
    sort?: string;
    hasVideo?: boolean;
    newcomerFriendly?: boolean;
    page?: number;
    limit?: number;
    requesterId?: string;
  }) {
    const {
      q, communityIds, countries, service, lat, lng,
      radius = 50, sort = "best_match",
      hasVideo, newcomerFriendly,
      page = 1, limit = 20, requesterId
    } = params;

    const offset = (page - 1) * limit;

    let distanceExpr = sql`0`;
    if (lat != null && lng != null) {
      distanceExpr = sql`(6371 * acos(
        cos(radians(${lat})) * cos(radians(${vendorProfiles.locationLat}))
        * cos(radians(${vendorProfiles.locationLng}) - radians(${lng}))
        + sin(radians(${lat})) * sin(radians(${vendorProfiles.locationLat}))
      ))`;
    }

    const conditions = [eq(vendorProfiles.isActive, true)];

    if (q && q.trim()) {
      const searchTerm = `%${q.trim()}%`;
      conditions.push(
        or(
          ilike(vendorProfiles.businessName, searchTerm),
          sql`EXISTS (SELECT 1 FROM unnest(${vendorProfiles.services}) AS s WHERE s ILIKE ${searchTerm})`,
          ilike(users.name, searchTerm),
        )!
      );
    }

    if (service && service.trim()) {
      const categorySpecialties: Record<string, string[]> = {
        'Legal': ['Immigration Lawyer','Immigration Consultant','Notary','Business Lawyer','Family Mediator','Criminal Defense','Civil Rights Attorney','Tax Attorney'],
        'Healthcare': ['Family Doctor','Dentist','Psychologist/Therapist','Pharmacist','Midwife','Nurse Practitioner','Nutritionist','Physical Therapist','Psychiatrist'],
        'Finance': ['Accountant/CPA','Financial Advisor','Mortgage Broker','Tax Planner','Bookkeeper','Insurance Agent','Investment Advisor'],
        'Real Estate': ['Real Estate Agent','Property Manager','Home Inspector','Appraiser','Relocation Specialist'],
        'Education': ['Academic Tutor','Career Coach','University Consultant','Language Teacher','Test Prep Instructor','Special Education'],
        'Trades & Services': ['Electrician','Plumber','General Contractor','Renovation','Mover','Handyman','HVAC Technician','Painter','Landscaper'],
        'Beauty & Wellness': ['Hair Stylist (Afro/Ethnic)','Barber','Esthetician','Personal Trainer','Massage Therapist','Nail Technician','Makeup Artist'],
        'Food & Catering': ['Restaurant','Caterer','Private Chef','Ethnic Grocery','Bakery','Food Truck','Meal Prep Service'],
        'Transportation': ['Private Driver','Medical Transport','International Moving','Courier/Delivery','Airport Shuttle'],
        'Tech & Consulting': ['Web/Mobile Developer','Digital Marketing','Business Consultant','Translator/Interpreter','IT Support','Graphic Designer','Social Media Manager'],
        'Immigration Services': ['Settlement Worker','Cultural Mediator','Document Translation','Credential Evaluation','Employment Counselor','Housing Navigator'],
        'Childcare & Family': ['Daycare Provider','Nanny','After-School Care','Tutoring','Family Counselor','Elder Care'],
      };
      const specialties = categorySpecialties[service.trim()];
      if (specialties && specialties.length > 0) {
        const terms = specialties.map(s => sql`s ILIKE ${`%${s}%`}`);
        conditions.push(
          sql`EXISTS (SELECT 1 FROM unnest(${vendorProfiles.services}) AS s WHERE ${sql.join(terms, sql` OR `)})`
        );
      } else {
        const svcTerm = `%${service.trim()}%`;
        conditions.push(
          sql`EXISTS (SELECT 1 FROM unnest(${vendorProfiles.services}) AS s WHERE s ILIKE ${svcTerm})`
        );
      }
    }

    if (hasVideo) {
      conditions.push(sql`${vendorProfiles.videoUrl} IS NOT NULL AND ${vendorProfiles.videoUrl} != ''`);
    }

    if (newcomerFriendly) {
      conditions.push(eq(vendorProfiles.newcomerFriendly, true));
    }

    if (lat != null && lng != null) {
      conditions.push(sql`${vendorProfiles.locationLat} IS NOT NULL`);
      conditions.push(sql`${distanceExpr} <= ${radius}`);
    }

    if (communityIds && communityIds.length > 0) {
      conditions.push(
        sql`EXISTS (
          SELECT 1 FROM ${userCommunities}
          WHERE ${userCommunities.userId} = ${vendorProfiles.userId}
          AND ${userCommunities.communityId} IN (${sql.join(communityIds.map(id => sql`${id}`), sql`, `)})
        )`
      );
    }

    if (countries && countries.length > 0) {
      conditions.push(
        sql`${vendorProfiles.countryOfOrigin} IN (${sql.join(countries.map(c => sql`${c}`), sql`, `)})`
      );
    }

    const countResult = await db
      .select({ total: sql<number>`count(*)` })
      .from(vendorProfiles)
      .innerJoin(users, eq(vendorProfiles.userId, users.id))
      .where(and(...conditions));

    const total = Number(countResult[0]?.total || 0);

    let orderBy;
    switch (sort) {
      case "highest_rated":
        orderBy = desc(vendorProfiles.rating);
        break;
      case "closest":
        orderBy = lat != null && lng != null
          ? asc(sql`${distanceExpr}`)
          : desc(vendorProfiles.rating);
        break;
      case "most_reviewed":
        orderBy = desc(vendorProfiles.reviewCount);
        break;
      case "best_match":
      default: {
        const tierScore = sql`CASE ${vendorProfiles.subscriptionTier}
          WHEN 'premium' THEN 30 WHEN 'pro' THEN 20 ELSE 10 END`;
        const ratingScore = sql`COALESCE(${vendorProfiles.rating}, 0) * 5`;
        const videoScore = sql`CASE WHEN ${vendorProfiles.videoUrl} IS NOT NULL AND ${vendorProfiles.videoUrl} != '' THEN 5 ELSE 0 END`;
        const distScore = lat != null && lng != null
          ? sql`GREATEST(0, 20 - ${distanceExpr})`
          : sql`0`;

        orderBy = desc(sql`${tierScore} + ${ratingScore} + ${videoScore} + ${distScore}`);
        break;
      }
    }

    const rows = await db
      .select({
        userId: vendorProfiles.userId,
        businessName: vendorProfiles.businessName,
        services: vendorProfiles.services,
        languages: vendorProfiles.languages,
        dialects: vendorProfiles.dialects,
        countryOfOrigin: vendorProfiles.countryOfOrigin,
        locationAddress: vendorProfiles.locationAddress,
        hideFullAddress: vendorProfiles.hideFullAddress,
        locationLat: vendorProfiles.locationLat,
        locationLng: vendorProfiles.locationLng,
        phone: vendorProfiles.phone,
        whatsapp: vendorProfiles.whatsapp,
        photoUrl: vendorProfiles.photoUrl,
        videoUrl: vendorProfiles.videoUrl,
        subscriptionTier: vendorProfiles.subscriptionTier,
        newcomerFriendly: vendorProfiles.newcomerFriendly,
        isVerified: vendorProfiles.isVerified,
        rating: vendorProfiles.rating,
        reviewCount: vendorProfiles.reviewCount,
        userName: users.name,
        userAvatar: users.avatarUrl,
        distance: lat != null && lng != null
          ? sql<number>`${distanceExpr}`.as("distance")
          : sql<number>`0`.as("distance"),
      })
      .from(vendorProfiles)
      .innerJoin(users, eq(vendorProfiles.userId, users.id))
      .where(and(...conditions))
      .orderBy(orderBy)
      .limit(limit)
      .offset(offset);

    const vendorIds = rows.map(r => r.userId);
    let confirmationsByVendor: Record<string, Array<{ communityId: string; communityName: string; count: number }>> = {};
    let vendorCommunities: Record<string, Array<{ id: string; name: string; color: string }>> = {};

    if (vendorIds.length > 0) {
      const confirmations = await db
        .select({
          vendorId: communityConfirmations.vendorId,
          communityId: communityConfirmations.communityId,
          communityName: communities.name,
          confirmCount: sql<number>`count(*)`,
        })
        .from(communityConfirmations)
        .innerJoin(communities, eq(communityConfirmations.communityId, communities.id))
        .where(inArray(communityConfirmations.vendorId, vendorIds))
        .groupBy(communityConfirmations.vendorId, communityConfirmations.communityId, communities.name);

      for (const c of confirmations) {
        if (!confirmationsByVendor[c.vendorId]) confirmationsByVendor[c.vendorId] = [];
        confirmationsByVendor[c.vendorId].push({
          communityId: c.communityId,
          communityName: c.communityName,
          count: Number(c.confirmCount),
        });
      }

      const vcRows = await db
        .select({
          userId: userCommunities.userId,
          communityId: communities.id,
          communityName: communities.name,
          communityColor: communities.color,
        })
        .from(userCommunities)
        .innerJoin(communities, eq(userCommunities.communityId, communities.id))
        .where(inArray(userCommunities.userId, vendorIds));

      for (const vc of vcRows) {
        if (!vendorCommunities[vc.userId]) vendorCommunities[vc.userId] = [];
        vendorCommunities[vc.userId].push({
          id: vc.communityId,
          name: vc.communityName,
          color: vc.communityColor,
        });
      }
    }

    const vendors = rows.map(r => {
      let maskedAddress = r.locationAddress;
      if (r.hideFullAddress && r.locationAddress) {
        const parts = r.locationAddress.split(',').map(p => p.trim());
        maskedAddress = parts.length > 1 ? parts.slice(-2).join(', ') : parts[parts.length - 1];
      }
      return {
        ...r,
        locationAddress: maskedAddress,
        communities: vendorCommunities[r.userId] || [],
        confirmations: confirmationsByVendor[r.userId] || [],
      };
    });

    return { vendors, total, page, hasMore: offset + limit < total };
  }

  async confirmCommunity(vendorId: string, communityId: string, userId: string): Promise<{ count: number }> {
    const userInCommunity = await db
      .select()
      .from(userCommunities)
      .where(and(
        eq(userCommunities.userId, userId),
        eq(userCommunities.communityId, communityId),
      ));

    if (userInCommunity.length === 0) {
      throw new Error("You must belong to this community to confirm");
    }

    await db
      .insert(communityConfirmations)
      .values({ vendorId, communityId, confirmedByUserId: userId })
      .onConflictDoNothing();

    const [result] = await db
      .select({ count: sql<number>`count(*)` })
      .from(communityConfirmations)
      .where(and(
        eq(communityConfirmations.vendorId, vendorId),
        eq(communityConfirmations.communityId, communityId),
      ));

    return { count: Number(result.count) };
  }

  async getConfirmationCounts(vendorId: string) {
    const rows = await db
      .select({
        communityId: communityConfirmations.communityId,
        communityName: communities.name,
        communityColor: communities.color,
        count: sql<number>`count(*)`,
      })
      .from(communityConfirmations)
      .innerJoin(communities, eq(communityConfirmations.communityId, communities.id))
      .where(eq(communityConfirmations.vendorId, vendorId))
      .groupBy(communityConfirmations.communityId, communities.name, communities.color);

    return rows.map(r => ({ ...r, count: Number(r.count) }));
  }

  async hasUserConfirmed(vendorId: string, communityId: string, userId: string): Promise<boolean> {
    const [result] = await db
      .select()
      .from(communityConfirmations)
      .where(and(
        eq(communityConfirmations.vendorId, vendorId),
        eq(communityConfirmations.communityId, communityId),
        eq(communityConfirmations.confirmedByUserId, userId),
      ));
    return !!result;
  }

  async getVendorWithDetails(vendorId: string, requesterId?: string) {
    const [row] = await db
      .select({
        userId: vendorProfiles.userId,
        businessName: vendorProfiles.businessName,
        services: vendorProfiles.services,
        languages: vendorProfiles.languages,
        dialects: vendorProfiles.dialects,
        countryOfOrigin: vendorProfiles.countryOfOrigin,
        locationAddress: vendorProfiles.locationAddress,
        hideFullAddress: vendorProfiles.hideFullAddress,
        locationLat: vendorProfiles.locationLat,
        locationLng: vendorProfiles.locationLng,
        phone: vendorProfiles.phone,
        whatsapp: vendorProfiles.whatsapp,
        photoUrl: vendorProfiles.photoUrl,
        videoUrl: vendorProfiles.videoUrl,
        description: vendorProfiles.description,
        subscriptionTier: vendorProfiles.subscriptionTier,
        newcomerFriendly: vendorProfiles.newcomerFriendly,
        rating: vendorProfiles.rating,
        reviewCount: vendorProfiles.reviewCount,
        userName: users.name,
        userAvatar: users.avatarUrl,
      })
      .from(vendorProfiles)
      .innerJoin(users, eq(vendorProfiles.userId, users.id))
      .where(eq(vendorProfiles.userId, vendorId));

    if (!row) return null;

    const vendorComms = await db
      .select({
        id: communities.id,
        name: communities.name,
        color: communities.color,
        type: communities.type,
      })
      .from(userCommunities)
      .innerJoin(communities, eq(userCommunities.communityId, communities.id))
      .where(eq(userCommunities.userId, vendorId));

    const confirmations = await this.getConfirmationCounts(vendorId);

    let userConfirmations: Record<string, boolean> = {};
    if (requesterId) {
      const userConfs = await db
        .select({ communityId: communityConfirmations.communityId })
        .from(communityConfirmations)
        .where(and(
          eq(communityConfirmations.vendorId, vendorId),
          eq(communityConfirmations.confirmedByUserId, requesterId),
        ));
      for (const uc of userConfs) {
        userConfirmations[uc.communityId] = true;
      }
    }

    let maskedAddress = row.locationAddress;
    if (row.hideFullAddress && row.locationAddress) {
      const parts = row.locationAddress.split(',').map(p => p.trim());
      maskedAddress = parts.length > 1 ? parts.slice(-2).join(', ') : parts[parts.length - 1];
    }

    return {
      ...row,
      locationAddress: maskedAddress,
      communities: vendorComms,
      confirmations,
      userConfirmations,
    };
  }
  async getSubscription(userId: string): Promise<Subscription | undefined> {
    const [sub] = await db.select().from(subscriptions).where(eq(subscriptions.userId, userId));
    return sub;
  }

  async getSubscriptionByStripeId(stripeSubId: string): Promise<Subscription | undefined> {
    const [sub] = await db.select().from(subscriptions).where(eq(subscriptions.stripeSubscriptionId, stripeSubId));
    return sub;
  }

  async getSubscriptionByCustomerId(customerId: string): Promise<Subscription | undefined> {
    const [sub] = await db.select().from(subscriptions).where(eq(subscriptions.stripeCustomerId, customerId));
    return sub;
  }

  async createSubscription(data: Partial<Subscription> & { userId: string }): Promise<Subscription> {
    const [sub] = await db.insert(subscriptions).values(data as any).returning();
    return sub;
  }

  async updateSubscription(userId: string, data: Partial<Subscription>): Promise<Subscription | undefined> {
    const [sub] = await db.update(subscriptions).set(data as any).where(eq(subscriptions.userId, userId)).returning();
    return sub;
  }

  async updateSubscriptionByStripeId(stripeSubId: string, data: Partial<Subscription>): Promise<Subscription | undefined> {
    const [sub] = await db.update(subscriptions).set(data as any).where(eq(subscriptions.stripeSubscriptionId, stripeSubId)).returning();
    return sub;
  }

  async createPromotion(data: Partial<PromotionCampaign> & { vendorId: string; type: any; amount: number }): Promise<PromotionCampaign> {
    const [promo] = await db.insert(promotionCampaigns).values(data as any).returning();
    return promo;
  }

  async getActivePromotions(vendorId: string): Promise<PromotionCampaign[]> {
    return db.select().from(promotionCampaigns).where(
      and(
        eq(promotionCampaigns.vendorId, vendorId),
        eq(promotionCampaigns.status, "active"),
      )
    );
  }

  async updatePromotion(id: number, data: Partial<PromotionCampaign>): Promise<PromotionCampaign | undefined> {
    const [promo] = await db.update(promotionCampaigns).set(data as any).where(eq(promotionCampaigns.id, id)).returning();
    return promo;
  }

  async createInvoice(data: Partial<Invoice> & { userId: string; amount: number }): Promise<Invoice> {
    const [inv] = await db.insert(invoices).values(data as any).returning();
    return inv;
  }

  async getInvoices(userId: string): Promise<Invoice[]> {
    return db.select().from(invoices).where(eq(invoices.userId, userId)).orderBy(desc(invoices.createdAt));
  }

  async recordProfileView(vendorId: string, viewerUserId: string | null, source: string): Promise<void> {
    await db.insert(profileViews).values({
      vendorId,
      viewerUserId,
      source: source as any,
    });
  }

  async getProfileViews(vendorId: string, days: number): Promise<number> {
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const [result] = await db
      .select({ count: sql<number>`count(*)` })
      .from(profileViews)
      .where(and(eq(profileViews.vendorId, vendorId), gte(profileViews.viewDate, since)));
    return Number(result?.count || 0);
  }

  async getProfileViewsByDay(vendorId: string, days: number): Promise<Array<{ date: string; count: number }>> {
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const rows = await db
      .select({
        date: sql<string>`to_char(${profileViews.viewDate}, 'YYYY-MM-DD')`,
        count: sql<number>`count(*)`,
      })
      .from(profileViews)
      .where(and(eq(profileViews.vendorId, vendorId), gte(profileViews.viewDate, since)))
      .groupBy(sql`to_char(${profileViews.viewDate}, 'YYYY-MM-DD')`)
      .orderBy(sql`to_char(${profileViews.viewDate}, 'YYYY-MM-DD')`);
    return rows.map(r => ({ date: r.date, count: Number(r.count) }));
  }

  async getCommunityTraffic(vendorId: string, days: number): Promise<Array<{ communityName: string; color: string; count: number }>> {
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const rows = await db
      .select({
        communityName: communities.name,
        color: communities.color,
        count: sql<number>`count(*)`,
      })
      .from(profileViews)
      .innerJoin(userCommunities, and(
        eq(profileViews.viewerUserId, userCommunities.userId),
        eq(userCommunities.isPrimary, true),
      ))
      .innerJoin(communities, eq(userCommunities.communityId, communities.id))
      .where(and(eq(profileViews.vendorId, vendorId), gte(profileViews.viewDate, since)))
      .groupBy(communities.name, communities.color);
    return rows.map(r => ({ ...r, count: Number(r.count) }));
  }

  async getVendorAnalytics(vendorId: string) {
    const views30d = await this.getProfileViews(vendorId, 30);
    const views7d = await this.getProfileViews(vendorId, 7);
    const viewsByDay = await this.getProfileViewsByDay(vendorId, 30);
    const communityTraffic = await this.getCommunityTraffic(vendorId, 30);

    const [confirmResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(communityConfirmations)
      .where(eq(communityConfirmations.vendorId, vendorId));

    const profile = await this.getVendorProfile(vendorId);

    return {
      views30d,
      views7d,
      viewsByDay,
      communityTraffic,
      confirmations: Number(confirmResult?.count || 0),
      rating: profile?.rating || 0,
      reviewCount: profile?.reviewCount || 0,
    };
  }
  // Events
  async getUpcomingEvents(limit = 10, communityIds?: string[]): Promise<Event[]> {
    const now = new Date();
    const conditions = [gte(events.date, now)];
    if (communityIds && communityIds.length > 0) {
      conditions.push(
        or(
          inArray(events.communityId, communityIds),
          isNull(events.communityId)
        ) as any
      );
    }
    return db.select().from(events)
      .where(and(...conditions))
      .orderBy(asc(events.date))
      .limit(limit);
  }

  async createEvent(data: Partial<Event> & { title: string; creatorUserId: string; date: Date }): Promise<Event> {
    const [created] = await db.insert(events).values({
      title: data.title,
      description: data.description || null,
      communityId: data.communityId || null,
      creatorUserId: data.creatorUserId,
      date: data.date,
      endDate: data.endDate || null,
      location: data.location || null,
      address: data.address || null,
      organizerName: data.organizerName || null,
      price: data.price ?? 0,
      maxCapacity: data.maxCapacity || null,
      refundDeadlineHours: data.refundDeadlineHours ?? 48,
      requiresApproval: data.requiresApproval ?? false,
      status: data.status || "published",
      category: data.category || null,
      tags: data.tags || null,
      contactEmail: data.contactEmail || null,
      contactPhone: data.contactPhone || null,
      platformFeePercent: data.platformFeePercent ?? 8,
    } as any).returning();
    return created;
  }

  async getEventById(eventId: number): Promise<Event | undefined> {
    const [event] = await db.select().from(events).where(eq(events.id, eventId));
    return event;
  }

  async updateEvent(eventId: number, data: Partial<Event>): Promise<Event> {
    const [updated] = await db.update(events).set(data as any).where(eq(events.id, eventId)).returning();
    return updated;
  }

  async deleteEvent(eventId: number): Promise<void> {
    await db.delete(events).where(eq(events.id, eventId));
  }

  async getEventsByCreator(userId: string): Promise<Event[]> {
    return db.select().from(events)
      .where(eq(events.creatorUserId, userId))
      .orderBy(desc(events.date));
  }

  async createEventAttendee(data: {
    eventId: number;
    userId: string;
    ticketCode: string;
    status?: string;
    paidAmount?: number;
    platformFee?: number;
    organizerPayout?: number;
    paymentIntentId?: string;
    paymentStatus?: string;
  }): Promise<EventAttendee> {
    const [created] = await db.insert(eventAttendees).values({
      eventId: data.eventId,
      userId: data.userId,
      ticketCode: data.ticketCode,
      status: (data.status || "going") as any,
      paidAmount: data.paidAmount ?? 0,
      platformFee: data.platformFee ?? 0,
      organizerPayout: data.organizerPayout ?? 0,
      paymentIntentId: data.paymentIntentId || null,
      paymentStatus: (data.paymentStatus || "none") as any,
    } as any).returning();
    return created;
  }

  async getEventAttendees(eventId: number): Promise<Array<EventAttendee & { userName: string; userAvatar: string | null }>> {
    const rows = await db.select().from(eventAttendees)
      .where(eq(eventAttendees.eventId, eventId))
      .orderBy(asc(eventAttendees.createdAt));
    const result = [];
    for (const row of rows) {
      const user = await this.getUser(row.userId);
      result.push({
        ...row,
        userName: user?.name || "Unknown",
        userAvatar: user?.avatarUrl || null,
      });
    }
    return result;
  }

  async getAttendeeCount(eventId: number): Promise<number> {
    const [row] = await db.select({ count: count() }).from(eventAttendees)
      .where(and(eq(eventAttendees.eventId, eventId), eq(eventAttendees.status, "going")));
    return row?.count || 0;
  }

  async getEventAttendee(eventId: number, userId: string): Promise<EventAttendee | undefined> {
    const [row] = await db.select().from(eventAttendees)
      .where(and(eq(eventAttendees.eventId, eventId), eq(eventAttendees.userId, userId)));
    return row;
  }

  async updateEventAttendee(id: number, data: Partial<EventAttendee>): Promise<EventAttendee> {
    const [updated] = await db.update(eventAttendees).set(data as any).where(eq(eventAttendees.id, id)).returning();
    return updated;
  }

  async getMyTickets(userId: string): Promise<Array<EventAttendee & { eventTitle: string; eventDate: Date; eventLocation: string | null }>> {
    const rows = await db.select().from(eventAttendees)
      .where(eq(eventAttendees.userId, userId))
      .orderBy(desc(eventAttendees.createdAt));
    const result = [];
    for (const row of rows) {
      const event = await this.getEventById(row.eventId);
      result.push({
        ...row,
        eventTitle: event?.title || "Unknown Event",
        eventDate: event?.date || new Date(),
        eventLocation: event?.location || null,
      });
    }
    return result;
  }

  // Direct Messaging
  async getOrCreateDirectConversation(seekerId: string, vendorId: string): Promise<DirectConversation> {
    const [existing] = await db.select().from(directConversations)
      .where(and(eq(directConversations.seekerId, seekerId), eq(directConversations.vendorId, vendorId)));
    if (existing) return existing;
    const [created] = await db.insert(directConversations).values({ seekerId, vendorId }).returning();
    return created;
  }

  async getDirectConversations(userId: string): Promise<Array<DirectConversation & {
    otherUserName: string; otherUserAvatar: string | null; lastMessage: string | null; unreadCount: number;
  }>> {
    const rows = await db.select().from(directConversations)
      .where(or(eq(directConversations.seekerId, userId), eq(directConversations.vendorId, userId)))
      .orderBy(desc(directConversations.lastMessageAt));

    const result = [];
    for (const conv of rows) {
      const otherUserId = conv.seekerId === userId ? conv.vendorId : conv.seekerId;
      const [otherUser] = await db.select().from(users).where(eq(users.id, otherUserId));
      const [lastMsg] = await db.select().from(directMessages)
        .where(eq(directMessages.conversationId, conv.id))
        .orderBy(desc(directMessages.createdAt)).limit(1);
      const [unreadResult] = await db.select({ count: sql<number>`count(*)` }).from(directMessages)
        .where(and(eq(directMessages.conversationId, conv.id), eq(directMessages.isRead, false),
          sql`${directMessages.senderId} != ${userId}`));
      result.push({
        ...conv,
        otherUserName: otherUser?.name || 'Unknown',
        otherUserAvatar: otherUser?.avatarUrl || null,
        lastMessage: lastMsg?.content || null,
        unreadCount: Number(unreadResult?.count || 0),
      });
    }
    return result;
  }

  async getDirectMessages(conversationId: number): Promise<DirectMessage[]> {
    return db.select().from(directMessages)
      .where(eq(directMessages.conversationId, conversationId))
      .orderBy(asc(directMessages.createdAt));
  }

  async createDirectMessage(conversationId: number, senderId: string, content: string): Promise<DirectMessage> {
    const [msg] = await db.insert(directMessages).values({ conversationId, senderId, content }).returning();
    await db.update(directConversations).set({ lastMessageAt: new Date() })
      .where(eq(directConversations.id, conversationId));
    return msg;
  }

  async markMessagesRead(conversationId: number, userId: string): Promise<void> {
    await db.update(directMessages)
      .set({ isRead: true })
      .where(and(eq(directMessages.conversationId, conversationId),
        sql`${directMessages.senderId} != ${userId}`, eq(directMessages.isRead, false)));
  }

  // Referrals
  async getUserReferralCode(userId: string): Promise<string> {
    const [user] = await db.select({ referralCode: users.referralCode }).from(users).where(eq(users.id, userId));
    if (user?.referralCode) return user.referralCode;
    const code = 'LNK' + userId.slice(0, 6).toUpperCase();
    await db.update(users).set({ referralCode: code }).where(eq(users.id, userId));
    return code;
  }

  async getUserReferrals(userId: string): Promise<Array<Referral & { referredName: string }>> {
    const rows = await db.select().from(referrals).where(eq(referrals.referrerId, userId))
      .orderBy(desc(referrals.createdAt));
    const result = [];
    for (const r of rows) {
      const [ref] = await db.select().from(users).where(eq(users.id, r.referredUserId));
      result.push({ ...r, referredName: ref?.name || 'Unknown' });
    }
    return result;
  }

  async createReferralFromCode(code: string, newUserId: string): Promise<void> {
    const [referrer] = await db.select().from(users).where(eq(users.referralCode, code));
    if (!referrer || referrer.id === newUserId) return;
    await db.insert(referrals).values({ referrerId: referrer.id, referredUserId: newUserId, status: 'completed', reward: 10 })
      .onConflictDoNothing();
    await db.update(users).set({ referredBy: referrer.id } as any).where(eq(users.id, newUserId));
  }

  async getQuestions(params: { category?: string; communityId?: string; sort?: string; userId?: string }): Promise<any[]> {
    const conditions: any[] = [];
    if (params.category && params.category !== 'all') {
      conditions.push(eq(communityQuestions.category, params.category));
    }
    if (params.communityId) {
      conditions.push(eq(communityQuestions.communityId, params.communityId));
    }

    let orderBy: any;
    switch (params.sort) {
      case 'popular': orderBy = desc(communityQuestions.upvoteCount); break;
      case 'unanswered': conditions.push(eq(communityQuestions.replyCount, 0)); orderBy = desc(communityQuestions.createdAt); break;
      default: orderBy = desc(communityQuestions.createdAt);
    }

    const where = conditions.length > 0 ? and(...conditions) : undefined;
    const questions = await db.select().from(communityQuestions).where(where).orderBy(orderBy).limit(50);

    const enriched = [];
    for (const q of questions) {
      const [author] = await db.select({ name: users.name, reputationScore: users.reputationScore, bestAnswerCount: users.bestAnswerCount }).from(users).where(eq(users.id, q.userId));
      const [community] = q.communityId
        ? await db.select({ name: communities.name }).from(communities).where(eq(communities.id, q.communityId))
        : [null];
      let hasUpvoted = false;
      let hasBookmarked = false;
      if (params.userId) {
        const [uv] = await db.select().from(questionUpvotes)
          .where(and(eq(questionUpvotes.questionId, q.id), eq(questionUpvotes.userId, params.userId)));
        hasUpvoted = !!uv;
        const [bk] = await db.select().from(questionBookmarks)
          .where(and(eq(questionBookmarks.questionId, q.id), eq(questionBookmarks.userId, params.userId)));
        hasBookmarked = !!bk;
      }
      enriched.push({
        ...q,
        authorName: q.isAnonymous ? 'Anonymous' : (author?.name || 'Unknown'),
        authorReputation: q.isAnonymous ? 0 : (author?.reputationScore || 0),
        authorBestAnswers: q.isAnonymous ? 0 : (author?.bestAnswerCount || 0),
        communityName: community?.name || null,
        hasUpvoted,
        hasBookmarked,
      });
    }
    return enriched;
  }

  async getPersonalizedFeed(userId: string): Promise<any[]> {
    const userComms = await db.select({ communityId: userCommunities.communityId })
      .from(userCommunities).where(eq(userCommunities.userId, userId));
    const userCommunityIds = userComms.map(c => c.communityId);

    const upvotedQuestionIds = await db.select({ questionId: questionUpvotes.questionId })
      .from(questionUpvotes).where(eq(questionUpvotes.userId, userId));
    const repliedQuestionIds = await db.select({ questionId: communityReplies.questionId })
      .from(communityReplies).where(eq(communityReplies.userId, userId));

    const interactedIds = [...upvotedQuestionIds.map(u => u.questionId), ...repliedQuestionIds.map(r => r.questionId)];
    const uniqueInteractedIds = [...new Set(interactedIds)];

    const categoryCounts: Record<string, number> = {};
    if (uniqueInteractedIds.length > 0) {
      const interactedQuestions = await db.select({ category: communityQuestions.category })
        .from(communityQuestions).where(inArray(communityQuestions.id, uniqueInteractedIds));
      for (const q of interactedQuestions) {
        if (q.category) categoryCounts[q.category] = (categoryCounts[q.category] || 0) + 1;
      }
    }
    const preferredCategories = Object.entries(categoryCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([cat]) => cat);

    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const allQuestions = await db.select().from(communityQuestions)
      .orderBy(desc(communityQuestions.createdAt)).limit(50);

    const enriched = [];
    for (const q of allQuestions) {
      const [author] = await db.select({ name: users.name, reputationScore: users.reputationScore, bestAnswerCount: users.bestAnswerCount })
        .from(users).where(eq(users.id, q.userId));
      const [community] = q.communityId
        ? await db.select({ name: communities.name }).from(communities).where(eq(communities.id, q.communityId))
        : [null];

      const [uv] = await db.select().from(questionUpvotes)
        .where(and(eq(questionUpvotes.questionId, q.id), eq(questionUpvotes.userId, userId)));
      const [bk] = await db.select().from(questionBookmarks)
        .where(and(eq(questionBookmarks.questionId, q.id), eq(questionBookmarks.userId, userId)));

      const isFromMyCommunity = q.communityId ? userCommunityIds.includes(q.communityId) : false;
      const isPreferredCategory = q.category ? preferredCategories.includes(q.category) : false;
      const isTrending = (q.upvoteCount || 0) >= 3 || (q.replyCount || 0) >= 2;
      const isUnanswered = (q.replyCount || 0) === 0;
      const isRecent = q.createdAt && new Date(q.createdAt) > oneDayAgo;

      let score = 0;
      if (isFromMyCommunity) score += 50;
      if (isPreferredCategory) score += 30;
      if (isTrending) score += 20;
      if (isUnanswered && isFromMyCommunity) score += 15;
      if (isRecent) score += 10;

      let feedReason: string | null = null;
      if (isFromMyCommunity) feedReason = 'From your community';
      else if (isPreferredCategory) feedReason = 'Based on your interests';
      else if (isTrending) feedReason = 'Trending';
      else if (isUnanswered) feedReason = 'Needs your help';

      enriched.push({
        ...q,
        authorName: q.isAnonymous ? 'Anonymous' : (author?.name || 'Unknown'),
        authorReputation: q.isAnonymous ? 0 : (author?.reputationScore || 0),
        authorBestAnswers: q.isAnonymous ? 0 : (author?.bestAnswerCount || 0),
        communityName: community?.name || null,
        hasUpvoted: !!uv,
        hasBookmarked: !!bk,
        score,
        feedReason,
      });
    }

    enriched.sort((a, b) => b.score - a.score || new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
    return enriched.slice(0, 20);
  }

  async getQuestionById(id: number, userId?: string): Promise<any | null> {
    const [q] = await db.select().from(communityQuestions).where(eq(communityQuestions.id, id));
    if (!q) return null;
    const [author] = await db.select({ name: users.name, reputationScore: users.reputationScore, bestAnswerCount: users.bestAnswerCount }).from(users).where(eq(users.id, q.userId));
    const [community] = q.communityId
      ? await db.select({ name: communities.name }).from(communities).where(eq(communities.id, q.communityId))
      : [null];
    let hasUpvoted = false;
    let hasBookmarked = false;
    if (userId) {
      const [uv] = await db.select().from(questionUpvotes)
        .where(and(eq(questionUpvotes.questionId, q.id), eq(questionUpvotes.userId, userId)));
      hasUpvoted = !!uv;
      const [bk] = await db.select().from(questionBookmarks)
        .where(and(eq(questionBookmarks.questionId, q.id), eq(questionBookmarks.userId, userId)));
      hasBookmarked = !!bk;
    }
    return {
      ...q,
      authorName: q.isAnonymous ? 'Anonymous' : (author?.name || 'Unknown'),
      authorReputation: q.isAnonymous ? 0 : (author?.reputationScore || 0),
      authorBestAnswers: q.isAnonymous ? 0 : (author?.bestAnswerCount || 0),
      communityName: community?.name || null,
      hasUpvoted,
      hasBookmarked,
    };
  }

  async createQuestion(data: { userId: string; title: string; description: string; communityId?: string; category?: string; isAnonymous?: boolean; imageUrl?: string }): Promise<CommunityQuestion> {
    const [q] = await db.insert(communityQuestions).values({
      userId: data.userId,
      title: data.title,
      description: data.description,
      communityId: data.communityId || null,
      category: (data.category as any) || 'other',
      isAnonymous: data.isAnonymous || false,
      imageUrl: data.imageUrl || null,
    }).returning();
    return q;
  }

  async getReplies(questionId: number, userId?: string): Promise<any[]> {
    const replies = await db.select().from(communityReplies)
      .where(eq(communityReplies.questionId, questionId))
      .orderBy(desc(communityReplies.isBestAnswer), asc(communityReplies.createdAt));

    const enriched = [];
    for (const r of replies) {
      const [author] = await db.select({ name: users.name, reputationScore: users.reputationScore, bestAnswerCount: users.bestAnswerCount }).from(users).where(eq(users.id, r.userId));
      let hasUpvoted = false;
      if (userId) {
        const [uv] = await db.select().from(replyUpvotes)
          .where(and(eq(replyUpvotes.replyId, r.id), eq(replyUpvotes.userId, userId)));
        hasUpvoted = !!uv;
      }
      enriched.push({
        ...r,
        authorName: r.isAnonymous ? 'Anonymous' : (author?.name || 'Unknown'),
        authorReputation: r.isAnonymous ? 0 : (author?.reputationScore || 0),
        authorBestAnswers: r.isAnonymous ? 0 : (author?.bestAnswerCount || 0),
        hasUpvoted,
      });
    }
    return enriched;
  }

  async createReply(data: { questionId: number; userId: string; content: string; isAnonymous?: boolean }): Promise<CommunityReply> {
    const [reply] = await db.insert(communityReplies).values({
      questionId: data.questionId,
      userId: data.userId,
      content: data.content,
      isAnonymous: data.isAnonymous || false,
    }).returning();
    await db.update(communityQuestions)
      .set({ replyCount: sql`${communityQuestions.replyCount} + 1` })
      .where(eq(communityQuestions.id, data.questionId));
    return reply;
  }

  async toggleQuestionUpvote(questionId: number, userId: string): Promise<boolean> {
    const [existing] = await db.select().from(questionUpvotes)
      .where(and(eq(questionUpvotes.questionId, questionId), eq(questionUpvotes.userId, userId)));
    const [question] = await db.select({ userId: communityQuestions.userId }).from(communityQuestions).where(eq(communityQuestions.id, questionId));
    if (existing) {
      await db.delete(questionUpvotes).where(eq(questionUpvotes.id, existing.id));
      await db.update(communityQuestions)
        .set({ upvoteCount: sql`GREATEST(${communityQuestions.upvoteCount} - 1, 0)` })
        .where(eq(communityQuestions.id, questionId));
      if (question && question.userId !== userId) {
        await db.update(users).set({ reputationScore: sql`GREATEST(${users.reputationScore} - 1, 0)` }).where(eq(users.id, question.userId));
      }
      return false;
    }
    await db.insert(questionUpvotes).values({ questionId, userId });
    await db.update(communityQuestions)
      .set({ upvoteCount: sql`${communityQuestions.upvoteCount} + 1` })
      .where(eq(communityQuestions.id, questionId));
    if (question && question.userId !== userId) {
      await db.update(users).set({ reputationScore: sql`${users.reputationScore} + 1` }).where(eq(users.id, question.userId));
    }
    return true;
  }

  async toggleReplyUpvote(replyId: number, userId: string): Promise<boolean> {
    const [existing] = await db.select().from(replyUpvotes)
      .where(and(eq(replyUpvotes.replyId, replyId), eq(replyUpvotes.userId, userId)));
    const [reply] = await db.select({ userId: communityReplies.userId }).from(communityReplies).where(eq(communityReplies.id, replyId));
    if (existing) {
      await db.delete(replyUpvotes).where(eq(replyUpvotes.id, existing.id));
      await db.update(communityReplies)
        .set({ upvoteCount: sql`GREATEST(${communityReplies.upvoteCount} - 1, 0)` })
        .where(eq(communityReplies.id, replyId));
      if (reply && reply.userId !== userId) {
        await db.update(users).set({ reputationScore: sql`GREATEST(${users.reputationScore} - 1, 0)` }).where(eq(users.id, reply.userId));
      }
      return false;
    }
    await db.insert(replyUpvotes).values({ replyId, userId });
    await db.update(communityReplies)
      .set({ upvoteCount: sql`${communityReplies.upvoteCount} + 1` })
      .where(eq(communityReplies.id, replyId));
    if (reply && reply.userId !== userId) {
      await db.update(users).set({ reputationScore: sql`${users.reputationScore} + 1` }).where(eq(users.id, reply.userId));
    }
    return true;
  }

  async toggleBookmark(questionId: number, userId: string): Promise<boolean> {
    const [existing] = await db.select().from(questionBookmarks)
      .where(and(eq(questionBookmarks.questionId, questionId), eq(questionBookmarks.userId, userId)));
    if (existing) {
      await db.delete(questionBookmarks).where(eq(questionBookmarks.id, existing.id));
      return false;
    }
    await db.insert(questionBookmarks).values({ questionId, userId });
    return true;
  }

  async markBestAnswer(questionId: number, replyId: number, userId: string): Promise<boolean> {
    const [q] = await db.select().from(communityQuestions).where(eq(communityQuestions.id, questionId));
    if (!q || q.userId !== userId) return false;
    const [reply] = await db.select().from(communityReplies)
      .where(and(eq(communityReplies.id, replyId), eq(communityReplies.questionId, questionId)));
    if (!reply) return false;
    const [prevBest] = await db.select().from(communityReplies)
      .where(and(eq(communityReplies.questionId, questionId), eq(communityReplies.isBestAnswer, true)));
    if (prevBest && prevBest.id !== replyId) {
      await db.update(users).set({
        reputationScore: sql`GREATEST(${users.reputationScore} - 5, 0)`,
        bestAnswerCount: sql`GREATEST(${users.bestAnswerCount} - 1, 0)`,
      }).where(eq(users.id, prevBest.userId));
    }
    await db.update(communityReplies)
      .set({ isBestAnswer: false })
      .where(eq(communityReplies.questionId, questionId));
    await db.update(communityReplies)
      .set({ isBestAnswer: true })
      .where(eq(communityReplies.id, replyId));
    await db.update(communityQuestions)
      .set({ isSolved: true, solvedReplyId: replyId })
      .where(eq(communityQuestions.id, questionId));
    if (!prevBest || prevBest.id !== replyId) {
      await db.update(users).set({
        reputationScore: sql`${users.reputationScore} + 5`,
        bestAnswerCount: sql`${users.bestAnswerCount} + 1`,
      }).where(eq(users.id, reply.userId));
    }
    return true;
  }

  async reportContent(data: { questionId?: number; replyId?: number; reporterId: string; reason?: string }): Promise<void> {
    await db.insert(questionReports).values({
      questionId: data.questionId || null,
      replyId: data.replyId || null,
      reporterId: data.reporterId,
      reason: data.reason || null,
    });
  }

  async getBookmarkedQuestions(userId: string): Promise<any[]> {
    const bookmarks = await db.select().from(questionBookmarks)
      .where(eq(questionBookmarks.userId, userId))
      .orderBy(desc(questionBookmarks.createdAt));
    const result = [];
    for (const bk of bookmarks) {
      const q = await this.getQuestionById(bk.questionId, userId);
      if (q) result.push(q);
    }
    return result;
  }
}

export const storage = new DatabaseStorage();

export async function seedCommunities() {
  type CT = "cultural" | "language" | "faith" | "life_stage" | "migration" | "accessibility" | "identity" | "intent";
  const C = (id: string, name: string, type: CT, color: string, icon: string, parentId?: string) =>
    ({ id, name, type, color, icon, parentId: parentId || null });

  const seedData = [
    C("cul_north_african", "North African", "cultural", "#F59E0B", "globe"),
    C("cul_amazigh", "Amazigh / Berber", "cultural", "#F59E0B", "globe", "cul_north_african"),
    C("cul_arab", "Arab Diaspora", "cultural", "#F59E0B", "globe"),
    C("cul_lebanese", "Lebanese", "cultural", "#F59E0B", "globe", "cul_arab"),
    C("cul_syrian", "Syrian", "cultural", "#F59E0B", "globe", "cul_arab"),
    C("cul_palestinian", "Palestinian", "cultural", "#F59E0B", "globe", "cul_arab"),
    C("cul_jordanian", "Jordanian", "cultural", "#F59E0B", "globe", "cul_arab"),
    C("cul_iraqi", "Iraqi", "cultural", "#F59E0B", "globe", "cul_arab"),
    C("cul_egyptian", "Egyptian", "cultural", "#F59E0B", "globe", "cul_arab"),
    C("cul_yemeni", "Yemeni", "cultural", "#F59E0B", "globe", "cul_arab"),
    C("cul_gulf_arab", "Gulf Arab", "cultural", "#F59E0B", "globe", "cul_arab"),
    C("cul_persian", "Persian / Iranian", "cultural", "#F59E0B", "globe"),
    C("cul_turkish", "Turkish", "cultural", "#F59E0B", "globe"),
    C("cul_kurdish", "Kurdish", "cultural", "#F59E0B", "globe"),
    C("cul_armenian", "Armenian", "cultural", "#F59E0B", "globe"),
    C("cul_assyrian", "Assyrian / Chaldean", "cultural", "#F59E0B", "globe"),
    C("cul_west_african", "West African", "cultural", "#F59E0B", "globe"),
    C("cul_east_african", "East African", "cultural", "#F59E0B", "globe"),
    C("cul_central_african", "Central African", "cultural", "#F59E0B", "globe"),
    C("cul_southern_african", "Southern African", "cultural", "#F59E0B", "globe"),
    C("cul_ethiopian", "Ethiopian", "cultural", "#F59E0B", "globe", "cul_east_african"),
    C("cul_eritrean", "Eritrean", "cultural", "#F59E0B", "globe", "cul_east_african"),
    C("cul_somali", "Somali", "cultural", "#F59E0B", "globe", "cul_east_african"),
    C("cul_sudanese", "Sudanese / South Sudanese", "cultural", "#F59E0B", "globe", "cul_east_african"),
    C("cul_nigerian", "Nigerian", "cultural", "#F59E0B", "globe", "cul_west_african"),
    C("cul_ghanaian", "Ghanaian", "cultural", "#F59E0B", "globe", "cul_west_african"),
    C("cul_senegalese", "Senegalese", "cultural", "#F59E0B", "globe", "cul_west_african"),
    C("cul_ivorian", "Ivorian", "cultural", "#F59E0B", "globe", "cul_west_african"),
    C("cul_congolese", "Congolese", "cultural", "#F59E0B", "globe", "cul_central_african"),
    C("cul_rwandan", "Rwandan", "cultural", "#F59E0B", "globe", "cul_central_african"),
    C("cul_burundian", "Burundian", "cultural", "#F59E0B", "globe", "cul_central_african"),
    C("cul_cameroonian", "Cameroonian", "cultural", "#F59E0B", "globe", "cul_central_african"),
    C("cul_kenyan", "Kenyan", "cultural", "#F59E0B", "globe", "cul_east_african"),
    C("cul_ugandan", "Ugandan", "cultural", "#F59E0B", "globe", "cul_east_african"),
    C("cul_tanzanian", "Tanzanian", "cultural", "#F59E0B", "globe", "cul_east_african"),
    C("cul_zimbabwean", "Zimbabwean", "cultural", "#F59E0B", "globe", "cul_southern_african"),
    C("cul_south_african", "South African", "cultural", "#F59E0B", "globe", "cul_southern_african"),
    C("cul_black", "Black Community", "cultural", "#F59E0B", "users"),
    C("cul_afrocarib", "Afro-Caribbean", "cultural", "#F59E0B", "globe"),
    C("cul_haitian", "Haitian", "cultural", "#F59E0B", "globe", "cul_afrocarib"),
    C("cul_jamaican", "Jamaican", "cultural", "#F59E0B", "globe", "cul_afrocarib"),
    C("cul_trinidadian", "Trinidadian", "cultural", "#F59E0B", "globe", "cul_afrocarib"),
    C("cul_latinx", "Latinx / Latino", "cultural", "#F59E0B", "globe"),
    C("cul_mexican", "Mexican", "cultural", "#F59E0B", "globe", "cul_latinx"),
    C("cul_colombian", "Colombian", "cultural", "#F59E0B", "globe", "cul_latinx"),
    C("cul_brazilian", "Brazilian", "cultural", "#F59E0B", "globe", "cul_latinx"),
    C("cul_south_asian", "South Asian", "cultural", "#F59E0B", "globe"),
    C("cul_indian", "Indian", "cultural", "#F59E0B", "globe", "cul_south_asian"),
    C("cul_pakistani", "Pakistani", "cultural", "#F59E0B", "globe", "cul_south_asian"),
    C("cul_bangladeshi", "Bangladeshi", "cultural", "#F59E0B", "globe", "cul_south_asian"),
    C("cul_sri_lankan", "Sri Lankan", "cultural", "#F59E0B", "globe", "cul_south_asian"),
    C("cul_east_asian", "East Asian", "cultural", "#F59E0B", "globe"),
    C("cul_chinese", "Chinese", "cultural", "#F59E0B", "globe", "cul_east_asian"),
    C("cul_korean", "Korean", "cultural", "#F59E0B", "globe", "cul_east_asian"),
    C("cul_japanese", "Japanese", "cultural", "#F59E0B", "globe", "cul_east_asian"),
    C("cul_vietnamese", "Vietnamese", "cultural", "#F59E0B", "globe", "cul_east_asian"),
    C("cul_filipino", "Filipino", "cultural", "#F59E0B", "globe", "cul_east_asian"),
    C("cul_indigenous", "Indigenous Communities", "cultural", "#F59E0B", "feather"),
    C("cul_first_nations", "First Nations", "cultural", "#F59E0B", "feather", "cul_indigenous"),
    C("cul_metis", "Metis", "cultural", "#F59E0B", "feather", "cul_indigenous"),
    C("cul_inuit", "Inuit", "cultural", "#F59E0B", "feather", "cul_indigenous"),
    C("cul_2g", "2nd Generation", "cultural", "#F59E0B", "trending-up"),
    C("cul_mixed", "Mixed Heritage", "cultural", "#F59E0B", "globe"),
    C("cul_polish", "Polish Diaspora", "cultural", "#F59E0B", "globe"),
    C("cul_romanian", "Romanian Diaspora", "cultural", "#F59E0B", "globe"),
    C("cul_ukrainian", "Ukrainian Diaspora", "cultural", "#F59E0B", "globe"),
    C("cul_italian", "Italian Diaspora", "cultural", "#F59E0B", "globe"),
    C("cul_greek", "Greek Diaspora", "cultural", "#F59E0B", "globe"),
    C("cul_lusophone", "Lusophone (Portuguese)", "cultural", "#F59E0B", "globe"),
    C("cul_roma", "Roma Community", "cultural", "#F59E0B", "globe"),

    C("lang_english", "English", "language", "#3B82F6", "message-circle"),
    C("lang_french", "French", "language", "#3B82F6", "message-circle"),
    C("lang_arabic", "Arabic", "language", "#3B82F6", "message-circle"),
    C("lang_spanish", "Spanish", "language", "#3B82F6", "message-circle"),
    C("lang_portuguese", "Portuguese", "language", "#3B82F6", "message-circle"),
    C("lang_mandarin", "Mandarin", "language", "#3B82F6", "message-circle"),
    C("lang_cantonese", "Cantonese", "language", "#3B82F6", "message-circle"),
    C("lang_hindi", "Hindi", "language", "#3B82F6", "message-circle"),
    C("lang_urdu", "Urdu", "language", "#3B82F6", "message-circle"),
    C("lang_punjabi", "Punjabi", "language", "#3B82F6", "message-circle"),
    C("lang_bengali", "Bengali", "language", "#3B82F6", "message-circle"),
    C("lang_tamil", "Tamil", "language", "#3B82F6", "message-circle"),
    C("lang_tagalog", "Tagalog / Filipino", "language", "#3B82F6", "message-circle"),
    C("lang_vietnamese", "Vietnamese", "language", "#3B82F6", "message-circle"),
    C("lang_korean", "Korean", "language", "#3B82F6", "message-circle"),
    C("lang_japanese", "Japanese", "language", "#3B82F6", "message-circle"),
    C("lang_turkish", "Turkish", "language", "#3B82F6", "message-circle"),
    C("lang_persian", "Persian / Farsi", "language", "#3B82F6", "message-circle"),
    C("lang_kurdish", "Kurdish", "language", "#3B82F6", "message-circle"),
    C("lang_russian", "Russian", "language", "#3B82F6", "message-circle"),
    C("lang_ukrainian", "Ukrainian", "language", "#3B82F6", "message-circle"),
    C("lang_polish", "Polish", "language", "#3B82F6", "message-circle"),
    C("lang_romanian", "Romanian", "language", "#3B82F6", "message-circle"),
    C("lang_greek", "Greek", "language", "#3B82F6", "message-circle"),
    C("lang_italian", "Italian", "language", "#3B82F6", "message-circle"),
    C("lang_german", "German", "language", "#3B82F6", "message-circle"),
    C("lang_haitian_creole", "Haitian Creole", "language", "#3B82F6", "message-circle"),
    C("lang_somali", "Somali", "language", "#3B82F6", "message-circle"),
    C("lang_amharic", "Amharic", "language", "#3B82F6", "message-circle"),
    C("lang_tigrinya", "Tigrinya", "language", "#3B82F6", "message-circle"),
    C("lang_swahili", "Swahili", "language", "#3B82F6", "message-circle"),
    C("lang_yoruba", "Yoruba", "language", "#3B82F6", "message-circle"),
    C("lang_igbo", "Igbo", "language", "#3B82F6", "message-circle"),
    C("lang_hausa", "Hausa", "language", "#3B82F6", "message-circle"),
    C("lang_zulu", "Zulu", "language", "#3B82F6", "message-circle"),
    C("lang_xhosa", "Xhosa", "language", "#3B82F6", "message-circle"),
    C("lang_nepali", "Nepali", "language", "#3B82F6", "message-circle"),
    C("lang_burmese", "Burmese", "language", "#3B82F6", "message-circle"),
    C("lang_thai", "Thai", "language", "#3B82F6", "message-circle"),
    C("lang_indonesian", "Indonesian", "language", "#3B82F6", "message-circle"),
    C("lang_malay", "Malay", "language", "#3B82F6", "message-circle"),
    C("lang_dutch", "Dutch", "language", "#3B82F6", "message-circle"),

    C("dial_egyptian_arabic", "Egyptian Arabic", "language", "#3B82F6", "message-circle", "lang_arabic"),
    C("dial_lebanese_arabic", "Lebanese Arabic", "language", "#3B82F6", "message-circle", "lang_arabic"),
    C("dial_moroccan_arabic", "Darija (Moroccan Arabic)", "language", "#3B82F6", "message-circle", "lang_arabic"),
    C("dial_iraqi_arabic", "Iraqi Arabic", "language", "#3B82F6", "message-circle", "lang_arabic"),
    C("dial_syrian_arabic", "Syrian Arabic", "language", "#3B82F6", "message-circle", "lang_arabic"),
    C("dial_palestinian_arabic", "Palestinian Arabic", "language", "#3B82F6", "message-circle", "lang_arabic"),
    C("dial_algerian_arabic", "Algerian Arabic (Darja)", "language", "#3B82F6", "message-circle", "lang_arabic"),
    C("dial_tunisian_arabic", "Tunisian Arabic (Derja)", "language", "#3B82F6", "message-circle", "lang_arabic"),
    C("dial_sudanese_arabic", "Sudanese Arabic", "language", "#3B82F6", "message-circle", "lang_arabic"),
    C("dial_gulf_arabic", "Gulf Arabic", "language", "#3B82F6", "message-circle", "lang_arabic"),
    C("dial_jordanian_arabic", "Jordanian Arabic", "language", "#3B82F6", "message-circle", "lang_arabic"),
    C("dial_libyan_arabic", "Libyan Arabic", "language", "#3B82F6", "message-circle", "lang_arabic"),
    C("dial_yemeni_arabic", "Yemeni Arabic", "language", "#3B82F6", "message-circle", "lang_arabic"),
    C("dial_hassaniya_arabic", "Hassaniya Arabic", "language", "#3B82F6", "message-circle", "lang_arabic"),

    C("dial_mexican_spanish", "Mexican Spanish", "language", "#3B82F6", "message-circle", "lang_spanish"),
    C("dial_cuban_spanish", "Cuban Spanish", "language", "#3B82F6", "message-circle", "lang_spanish"),
    C("dial_dominican_spanish", "Dominican Spanish", "language", "#3B82F6", "message-circle", "lang_spanish"),
    C("dial_salvadoran_spanish", "Salvadoran Spanish", "language", "#3B82F6", "message-circle", "lang_spanish"),
    C("dial_colombian_spanish", "Colombian Spanish", "language", "#3B82F6", "message-circle", "lang_spanish"),
    C("dial_venezuelan_spanish", "Venezuelan Spanish", "language", "#3B82F6", "message-circle", "lang_spanish"),
    C("dial_peruvian_spanish", "Peruvian Spanish", "language", "#3B82F6", "message-circle", "lang_spanish"),
    C("dial_guatemalan_spanish", "Guatemalan Spanish", "language", "#3B82F6", "message-circle", "lang_spanish"),
    C("dial_honduran_spanish", "Honduran Spanish", "language", "#3B82F6", "message-circle", "lang_spanish"),
    C("dial_andalusian_spanish", "Andalusian Spanish", "language", "#3B82F6", "message-circle", "lang_spanish"),

    C("dial_quebecois_french", "Québécois French", "language", "#3B82F6", "message-circle", "lang_french"),
    C("dial_metropolitan_french", "Metropolitan French", "language", "#3B82F6", "message-circle", "lang_french"),
    C("dial_swiss_french", "Swiss French", "language", "#3B82F6", "message-circle", "lang_french"),
    C("dial_acadian_french", "Acadian French", "language", "#3B82F6", "message-circle", "lang_french"),

    C("dial_brazilian_portuguese", "Brazilian Portuguese", "language", "#3B82F6", "message-circle", "lang_portuguese"),
    C("dial_european_portuguese", "European Portuguese", "language", "#3B82F6", "message-circle", "lang_portuguese"),

    C("dial_bhojpuri", "Bhojpuri", "language", "#3B82F6", "message-circle", "lang_hindi"),
    C("dial_awadhi", "Awadhi", "language", "#3B82F6", "message-circle", "lang_hindi"),
    C("dial_rajasthani", "Rajasthani", "language", "#3B82F6", "message-circle", "lang_hindi"),
    C("dial_maithili", "Maithili", "language", "#3B82F6", "message-circle", "lang_hindi"),

    C("dial_maay_somali", "Maay Somali", "language", "#3B82F6", "message-circle", "lang_somali"),
    C("dial_maxaa_somali", "Maxaa Somali", "language", "#3B82F6", "message-circle", "lang_somali"),

    C("dial_addis_amharic", "Addis Ababa Amharic", "language", "#3B82F6", "message-circle", "lang_amharic"),
    C("dial_wollo_amharic", "Wollo Amharic", "language", "#3B82F6", "message-circle", "lang_amharic"),

    C("dial_zanzibari_swahili", "Zanzibari Swahili", "language", "#3B82F6", "message-circle", "lang_swahili"),

    C("dial_hokkien", "Hokkien", "language", "#3B82F6", "message-circle", "lang_mandarin"),
    C("dial_shanghainese", "Shanghainese", "language", "#3B82F6", "message-circle", "lang_mandarin"),
    C("dial_hakka", "Hakka", "language", "#3B82F6", "message-circle", "lang_mandarin"),

    C("dial_northern_vietnamese", "Northern Vietnamese", "language", "#3B82F6", "message-circle", "lang_vietnamese"),
    C("dial_southern_vietnamese", "Southern Vietnamese", "language", "#3B82F6", "message-circle", "lang_vietnamese"),

    C("dial_sorani_kurdish", "Sorani Kurdish", "language", "#3B82F6", "message-circle", "lang_kurdish"),
    C("dial_kurmanji_kurdish", "Kurmanji Kurdish", "language", "#3B82F6", "message-circle", "lang_kurdish"),

    C("dial_pidgin_english", "Nigerian Pidgin English", "language", "#3B82F6", "message-circle", "lang_english"),
    C("dial_jamaican_patois", "Jamaican Patois", "language", "#3B82F6", "message-circle", "lang_english"),
    C("dial_aave", "African American Vernacular English", "language", "#3B82F6", "message-circle", "lang_english"),

    C("dial_swiss_german", "Swiss German", "language", "#3B82F6", "message-circle", "lang_german"),
    C("dial_bavarian", "Bavarian", "language", "#3B82F6", "message-circle", "lang_german"),

    C("dial_jaffna_tamil", "Jaffna Tamil", "language", "#3B82F6", "message-circle", "lang_tamil"),

    C("dial_saraiki", "Saraiki", "language", "#3B82F6", "message-circle", "lang_urdu"),
    C("dial_hindko", "Hindko", "language", "#3B82F6", "message-circle", "lang_urdu"),

    C("faith_muslim", "Muslim Community", "faith", "#8B5CF6", "star"),
    C("faith_christian", "Christian Community", "faith", "#8B5CF6", "star"),
    C("faith_catholic", "Catholic Community", "faith", "#8B5CF6", "star", "faith_christian"),
    C("faith_orthodox", "Orthodox Christian Community", "faith", "#8B5CF6", "star", "faith_christian"),
    C("faith_protestant", "Protestant / Evangelical Community", "faith", "#8B5CF6", "star", "faith_christian"),
    C("faith_jewish", "Jewish Community", "faith", "#8B5CF6", "star"),
    C("faith_hindu", "Hindu Community", "faith", "#8B5CF6", "star"),
    C("faith_sikh", "Sikh Community", "faith", "#8B5CF6", "star"),
    C("faith_buddhist", "Buddhist Community", "faith", "#8B5CF6", "star"),
    C("faith_spiritual", "Spiritual / Non-denominational", "faith", "#8B5CF6", "star"),
    C("faith_interfaith", "Interfaith Household", "faith", "#8B5CF6", "star"),

    C("ls_single", "Single", "life_stage", "#F97316", "user"),
    C("ls_couples", "Couples", "life_stage", "#F97316", "users"),
    C("ls_newly_married", "Newly Married", "life_stage", "#F97316", "heart"),
    C("ls_young_children", "Families with Young Children", "life_stage", "#F97316", "users"),
    C("ls_teens", "Families with Teens", "life_stage", "#F97316", "users"),
    C("ls_single_parent", "Single Parents", "life_stage", "#F97316", "user"),
    C("ls_multigenerational", "Multigenerational Households", "life_stage", "#F97316", "home"),
    C("ls_caregivers", "Caregivers", "life_stage", "#F97316", "heart"),
    C("ls_elderly", "Elderly Adults", "life_stage", "#F97316", "user"),
    C("ls_seniors_alone", "Seniors Aging Alone", "life_stage", "#F97316", "user"),
    C("ls_new_parents", "New Parents", "life_stage", "#F97316", "users"),
    C("ls_expecting", "Expecting Parents", "life_stage", "#F97316", "heart"),
    C("ls_blended", "Blended Families", "life_stage", "#F97316", "users"),
    C("ls_teen", "Teens", "life_stage", "#F97316", "user"),
    C("ls_young_adults", "Young Adults", "life_stage", "#F97316", "user"),
    C("ls_students", "Students", "life_stage", "#F97316", "book-open"),
    C("ls_intl_students", "International Students", "life_stage", "#F97316", "book-open"),
    C("ls_early_career", "Early Career Professionals", "life_stage", "#F97316", "briefcase"),
    C("ls_mid_career", "Mid-Career Professionals", "life_stage", "#F97316", "briefcase"),
    C("ls_retirees", "Retirees", "life_stage", "#F97316", "sun"),

    C("mig_newcomers", "Newcomers", "migration", "#0EA5E9", "compass"),
    C("mig_recent", "Recent Immigrants", "migration", "#0EA5E9", "compass"),
    C("mig_long_settled", "Long-settled Immigrants", "migration", "#0EA5E9", "home"),
    C("mig_refugees", "Refugees", "migration", "#0EA5E9", "shield"),
    C("mig_asylum", "Asylum Seekers", "migration", "#0EA5E9", "shield"),
    C("mig_temp_workers", "Temporary Workers", "migration", "#0EA5E9", "clock"),
    C("mig_intl_students", "International Students", "migration", "#0EA5E9", "book-open"),
    C("mig_permanent", "Permanent Residents", "migration", "#0EA5E9", "check-circle"),
    C("mig_sponsored", "Sponsored Families", "migration", "#0EA5E9", "users"),
    C("mig_undocumented", "Undocumented", "migration", "#0EA5E9", "shield"),
    C("mig_waiting", "Waiting on Status", "migration", "#0EA5E9", "clock"),
    C("mig_cross_border", "Cross-border Families", "migration", "#0EA5E9", "map"),
    C("mig_new_city", "New to the City", "migration", "#0EA5E9", "map-pin"),
    C("mig_new_canada", "New to Canada", "migration", "#0EA5E9", "flag"),
    C("mig_relocating", "Relocating Families", "migration", "#0EA5E9", "truck"),
    C("mig_returning", "Returning Diaspora", "migration", "#0EA5E9", "corner-down-left"),
    C("mig_first_winter", "First Winter in Canada", "migration", "#0EA5E9", "cloud-snow"),
    C("mig_building_credit", "Building Credit", "migration", "#0EA5E9", "credit-card"),
    C("mig_first_renters", "First-Time Renters", "migration", "#0EA5E9", "home"),
    C("mig_first_buyers", "First-Time Homebuyers", "migration", "#0EA5E9", "home"),

    C("acc_disabilities", "People with Disabilities", "accessibility", "#EC4899", "heart"),
    C("acc_mobility", "Mobility Support Needs", "accessibility", "#EC4899", "heart"),
    C("acc_wheelchair", "Wheelchair Users", "accessibility", "#EC4899", "heart", "acc_mobility"),
    C("acc_blind", "Blind / Low Vision", "accessibility", "#EC4899", "eye-off"),
    C("acc_deaf", "Deaf & Hard of Hearing", "accessibility", "#EC4899", "volume-x"),
    C("acc_neurodivergent", "Neurodivergent", "accessibility", "#EC4899", "zap"),
    C("acc_autism", "Autism Community", "accessibility", "#EC4899", "zap", "acc_neurodivergent"),
    C("acc_adhd", "ADHD Community", "accessibility", "#EC4899", "zap", "acc_neurodivergent"),
    C("acc_learning", "Learning Differences", "accessibility", "#EC4899", "book-open"),
    C("acc_chronic", "Chronic Illness", "accessibility", "#EC4899", "heart"),
    C("acc_mental_health", "Mental Health Support", "accessibility", "#EC4899", "heart"),
    C("acc_care_disabled", "Caregivers of Persons with Disabilities", "accessibility", "#EC4899", "users"),
    C("acc_care_aging", "Caring for Aging Parents", "accessibility", "#EC4899", "users"),
    C("acc_care_child", "Caring for a Child with Special Needs", "accessibility", "#EC4899", "users"),
    C("acc_health_nav", "Health Navigation Support Needed", "accessibility", "#EC4899", "navigation"),

    C("id_women", "Women", "identity", "#A855F7", "user"),
    C("id_men", "Men", "identity", "#A855F7", "user"),
    C("id_nonbinary", "Non-binary", "identity", "#A855F7", "user"),
    C("id_trans", "Trans Community", "identity", "#A855F7", "heart"),
    C("id_lgbtq", "LGBTQ+", "identity", "#A855F7", "heart"),
    C("id_lgbtq_poc", "LGBTQ+ People of Color", "identity", "#A855F7", "heart", "id_lgbtq"),
    C("id_queer", "Queer Community", "identity", "#A855F7", "heart"),
    C("id_mixed_heritage", "Mixed Heritage", "identity", "#A855F7", "globe"),
    C("id_racialized", "Racialized Communities", "identity", "#A855F7", "users"),
    C("id_underrep_pro", "Underrepresented Professionals", "identity", "#A855F7", "briefcase"),
    C("id_organizers", "Community Organizers", "identity", "#A855F7", "users"),
    C("id_minority_lang", "Minority-language Speakers", "identity", "#A855F7", "message-circle"),

    C("int_trusted_pros", "Trusted Professionals", "intent", "#22C55E", "check-circle"),
    C("int_community_advice", "Community Advice", "intent", "#22C55E", "message-circle"),
    C("int_similar_exp", "People with Similar Experience", "intent", "#22C55E", "users"),
    C("int_local_recs", "Local Recommendations", "intent", "#22C55E", "map-pin"),
    C("int_cultural_svc", "Culturally Familiar Services", "intent", "#22C55E", "globe"),
    C("int_faith_svc", "Faith-aligned Services", "intent", "#22C55E", "star"),
    C("int_lang_svc", "Language-matched Services", "intent", "#22C55E", "message-circle"),
    C("int_newcomer", "Newcomer Support", "intent", "#22C55E", "compass"),
    C("int_parenting", "Parenting Support", "intent", "#22C55E", "users"),
    C("int_housing", "Housing Help", "intent", "#22C55E", "home"),
    C("int_legal", "Legal Help", "intent", "#22C55E", "shield"),
    C("int_immigration", "Immigration Support", "intent", "#22C55E", "flag"),
    C("int_financial", "Financial Guidance", "intent", "#22C55E", "dollar-sign"),
    C("int_healthcare", "Healthcare Navigation", "intent", "#22C55E", "heart"),
    C("int_mental_health", "Mental Health Support", "intent", "#22C55E", "heart"),
    C("int_career", "Career Support", "intent", "#22C55E", "briefcase"),
    C("int_business", "Business Support", "intent", "#22C55E", "trending-up"),
    C("int_elder_care", "Elder Care Support", "intent", "#22C55E", "user"),
    C("int_accessibility", "Accessibility-friendly Services", "intent", "#22C55E", "shield"),
  ];

  const existing = await db.select().from(communities);
  const existingIds = new Set(existing.map(c => c.id));
  const newOnes = seedData.filter(c => !existingIds.has(c.id));
  if (newOnes.length > 0) {
    await db.insert(communities).values(newOnes).onConflictDoNothing();
    console.log(`Seeded ${newOnes.length} new communities (total: ${existing.length + newOnes.length})`);
  } else if (existing.length === 0) {
    await db.insert(communities).values(seedData);
    console.log("Communities seeded successfully (" + seedData.length + " communities)");
  }
}
