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
  const existing = await db.select().from(communities);

  type CommunityType = "identity" | "indigenous" | "migration" | "diaspora" | "religion" | "life_stage" | "accessibility" | "nationality" | "language";
  const seedData: Array<{ id: string; name: string; type: CommunityType; color: string; icon: string }> = [
    { id: "id_lgbtq", name: "LGBTQ+", type: "identity", color: "#A855F7", icon: "heart" },
    { id: "id_lgbtq_poc", name: "LGBTQ+ People of Color", type: "identity", color: "#A855F7", icon: "heart" },
    { id: "id_trans", name: "Trans & Non-binary", type: "identity", color: "#A855F7", icon: "heart" },
    { id: "id_mixed", name: "Mixed Heritage", type: "identity", color: "#A855F7", icon: "globe" },

    { id: "ind_first_nations", name: "First Nations", type: "indigenous", color: "#65A30D", icon: "feather" },
    { id: "ind_metis", name: "Metis", type: "indigenous", color: "#65A30D", icon: "feather" },
    { id: "ind_inuit", name: "Inuit", type: "indigenous", color: "#65A30D", icon: "feather" },
    { id: "ind_intl", name: "Indigenous (International)", type: "indigenous", color: "#65A30D", icon: "feather" },

    { id: "mig_refugee", name: "Refugees", type: "migration", color: "#0EA5E9", icon: "shield" },
    { id: "mig_asylum", name: "Asylum Seekers", type: "migration", color: "#0EA5E9", icon: "home" },
    { id: "mig_undoc", name: "Undocumented", type: "migration", color: "#0EA5E9", icon: "unlock" },
    { id: "mig_temp_worker", name: "Temporary Workers", type: "migration", color: "#0EA5E9", icon: "clock" },
    { id: "mig_student", name: "International Students", type: "migration", color: "#0EA5E9", icon: "book-open" },

    { id: "dia_black", name: "Black Community", type: "diaspora", color: "#F59E0B", icon: "users" },
    { id: "dia_afrocarib", name: "Afro-Caribbean", type: "diaspora", color: "#F59E0B", icon: "sun" },
    { id: "dia_latinx", name: "Latinx / Latino", type: "diaspora", color: "#F59E0B", icon: "sun" },
    { id: "dia_south_asian", name: "South Asian", type: "diaspora", color: "#F59E0B", icon: "globe" },
    { id: "dia_east_asian", name: "East Asian", type: "diaspora", color: "#F59E0B", icon: "globe" },
    { id: "dia_arab", name: "Arab Diaspora", type: "diaspora", color: "#F59E0B", icon: "moon" },
    { id: "dia_2g", name: "2nd Generation", type: "diaspora", color: "#F59E0B", icon: "trending-up" },
    { id: "dia_polish", name: "Polish Diaspora", type: "diaspora", color: "#F59E0B", icon: "globe" },
    { id: "dia_lusophone", name: "Lusophone (Portuguese)", type: "diaspora", color: "#F59E0B", icon: "globe" },
    { id: "dia_italian", name: "Italian Diaspora", type: "diaspora", color: "#F59E0B", icon: "globe" },
    { id: "dia_greek", name: "Greek Diaspora", type: "diaspora", color: "#F59E0B", icon: "globe" },
    { id: "dia_romanian", name: "Romanian Diaspora", type: "diaspora", color: "#F59E0B", icon: "globe" },
    { id: "dia_ukrainian", name: "Ukrainian Diaspora", type: "diaspora", color: "#F59E0B", icon: "globe" },
    { id: "dia_roma", name: "Roma Community", type: "diaspora", color: "#F59E0B", icon: "globe" },

    { id: "rel_jewish", name: "Jewish Community", type: "religion", color: "#8B5CF6", icon: "star" },
    { id: "rel_muslim", name: "Muslim Community", type: "religion", color: "#8B5CF6", icon: "moon" },
    { id: "rel_christian", name: "Christian Diaspora", type: "religion", color: "#8B5CF6", icon: "heart" },
    { id: "rel_hindu", name: "Hindu Community", type: "religion", color: "#8B5CF6", icon: "sun" },
    { id: "rel_sikh", name: "Sikh Community", type: "religion", color: "#8B5CF6", icon: "circle" },

    { id: "ls_elderly", name: "Elderly Immigrants", type: "life_stage", color: "#F97316", icon: "user" },
    { id: "ls_single_parent", name: "Single Parents", type: "life_stage", color: "#F97316", icon: "users" },
    { id: "ls_newcomer", name: "Newcomers", type: "life_stage", color: "#F97316", icon: "compass" },

    { id: "acc_disability", name: "People with Disabilities", type: "accessibility", color: "#EC4899", icon: "shield" },
    { id: "acc_deaf", name: "Deaf & Hard of Hearing", type: "accessibility", color: "#EC4899", icon: "volume-x" },
    { id: "acc_mental", name: "Mental Health & Immigrants", type: "accessibility", color: "#EC4899", icon: "heart" },
  ];

  if (existing.length > 0) {
    const existingIds = new Set(existing.map(c => c.id));
    const newOnes = seedData.filter(c => !existingIds.has(c.id));
    if (newOnes.length > 0) {
      await db.insert(communities).values(newOnes).onConflictDoNothing();
      console.log(`Seeded ${newOnes.length} new communities`);
    }
    return;
  }

  await db.insert(communities).values(seedData);
  console.log("Communities seeded successfully (" + seedData.length + " communities)");
}
