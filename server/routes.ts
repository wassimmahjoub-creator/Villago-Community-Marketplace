import type { Express } from "express";
import { createServer, type Server } from "node:http";
import express from "express";
import path from "path";
import { storage, seedCommunities } from "./storage";
import { hashPassword, verifyPassword, generateToken, verifyToken, authMiddleware, type AuthRequest } from "./auth";
import { upload, audioUpload } from "./upload";
import { insertUserSchema, loginSchema } from "@shared/schema";
import { createCheckoutSession, createPromotionCheckout, createCustomerPortalSession, constructWebhookEvent, handleWebhookEvent, createEventTicketCheckout, getCheckoutSession, TIER_PRICES, PROMOTION_PRICES } from "./stripe";
import { streamAIChat } from "./ai-chat";
import { sendTicketConfirmationEmail } from "./email";
import { db } from "./db";
import { conversations, messages, savedVendors, users, vendorAnnouncements, vendorProfiles, eventAttendees } from "@shared/schema";
import { eq, desc, and, isNull, or, gte, sql } from "drizzle-orm";
import { vendorReviews, reviewResponses, questionFollowers, vendorLeads, bookingReviews, communityReplies } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  await seedCommunities();

  app.use("/uploads", express.static(path.resolve(process.cwd(), "uploads")));

  app.post("/api/auth/register", async (req, res) => {
    try {
      const parsed = insertUserSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.errors[0].message });
      }

      const { email, name, password } = parsed.data;

      const existing = await storage.getUserByEmail(email);
      if (existing) {
        return res.status(409).json({ message: "An account with this email already exists" });
      }

      const passwordHash = await hashPassword(password);
      const user = await storage.createUser(email, name, passwordHash);
      const token = generateToken(user.id);

      return res.status(201).json({
        token,
        user: { id: user.id, email: user.email, name: user.name, type: user.type, isOnboarded: user.isOnboarded },
      });
    } catch (err) {
      console.error("Register error:", err);
      return res.status(500).json({ message: "Registration failed" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.errors[0].message });
      }

      const { email, password } = parsed.data;
      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      const valid = await verifyPassword(password, user.passwordHash);
      if (!valid) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      const token = generateToken(user.id);
      const userCommunities = await storage.getUserCommunities(user.id);

      return res.json({
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          type: user.type,
          avatarUrl: user.avatarUrl,
          isOnboarded: user.isOnboarded,
          countryOfOrigin: user.countryOfOrigin,
          cityOfOrigin: user.cityOfOrigin,
          languages: user.languages,
          dialects: user.dialects,
          interests: user.interests,
          locationAddress: user.locationAddress,
          communities: userCommunities,
        },
      });
    } catch (err) {
      console.error("Login error:", err);
      return res.status(500).json({ message: "Login failed" });
    }
  });

  app.get("/api/auth/me", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const user = await storage.getUser(req.userId!);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const userCommunities = await storage.getUserCommunities(user.id);
      const vendorProfile = user.type === "vendor" ? await storage.getVendorProfile(user.id) : null;

      return res.json({
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          type: user.type,
          avatarUrl: user.avatarUrl,
          isOnboarded: user.isOnboarded,
          countryOfOrigin: user.countryOfOrigin,
          cityOfOrigin: user.cityOfOrigin,
          languages: user.languages,
          dialects: user.dialects,
          interests: user.interests,
          locationAddress: user.locationAddress,
          communities: userCommunities,
          vendorProfile,
        },
      });
    } catch (err) {
      console.error("Me error:", err);
      return res.status(500).json({ message: "Failed to fetch profile" });
    }
  });

  app.get("/api/communities", async (_req, res) => {
    try {
      const list = await storage.getCommunities();
      return res.json({ communities: list });
    } catch (err) {
      console.error("Communities error:", err);
      return res.status(500).json({ message: "Failed to fetch communities" });
    }
  });

  app.get("/api/user/communities", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const communities = await storage.getUserCommunities(req.userId!);
      return res.json({ communities });
    } catch (err) {
      console.error("Get user communities error:", err);
      return res.status(500).json({ message: "Failed to fetch user communities" });
    }
  });

  app.post("/api/user/communities", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const { communityIds, primaryId, visibilityMap } = req.body;
      if (!Array.isArray(communityIds) || communityIds.length > 50) {
        return res.status(400).json({ message: "Select up to 50 communities" });
      }

      await storage.setUserCommunities(req.userId!, communityIds, primaryId || null, visibilityMap || undefined);
      const updated = await storage.getUserCommunities(req.userId!);

      return res.json({ communities: updated });
    } catch (err) {
      console.error("Set communities error:", err);
      return res.status(500).json({ message: "Failed to save communities" });
    }
  });

  app.put("/api/user/type", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const { type } = req.body;
      if (type !== "seeker" && type !== "vendor") {
        return res.status(400).json({ message: "Type must be 'seeker' or 'vendor'" });
      }

      const user = await storage.updateUser(req.userId!, { type, isOnboarded: true });
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      if (type === "vendor") {
        const existing = await storage.getVendorProfile(req.userId!);
        if (!existing) {
          await storage.createVendorProfile(req.userId!, {});
        }
      }

      return res.json({
        user: { id: user.id, email: user.email, name: user.name, type: user.type, isOnboarded: user.isOnboarded },
      });
    } catch (err) {
      console.error("Set type error:", err);
      return res.status(500).json({ message: "Failed to update user type" });
    }
  });

  app.delete("/api/user/account", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const deleted = await storage.deleteUser(req.userId!);
      if (!deleted) {
        return res.status(404).json({ message: "User not found" });
      }
      return res.json({ message: "Account deleted successfully" });
    } catch (err) {
      console.error("Delete account error:", err);
      return res.status(500).json({ message: "Failed to delete account" });
    }
  });

  app.put("/api/user/profile", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const { countryOfOrigin, cityOfOrigin, languages, dialects, interests, locationAddress, name } = req.body;
      const updates: Record<string, any> = {};
      if (countryOfOrigin !== undefined) updates.countryOfOrigin = countryOfOrigin;
      if (cityOfOrigin !== undefined) updates.cityOfOrigin = cityOfOrigin;
      if (languages !== undefined) updates.languages = languages;
      if (dialects !== undefined) updates.dialects = dialects;
      if (interests !== undefined) updates.interests = interests;
      if (locationAddress !== undefined) updates.locationAddress = locationAddress;
      if (name !== undefined) updates.name = name;

      const user = await storage.updateUser(req.userId!, updates);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      return res.json({
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          type: user.type,
          avatarUrl: user.avatarUrl,
          isOnboarded: user.isOnboarded,
          countryOfOrigin: user.countryOfOrigin,
          cityOfOrigin: user.cityOfOrigin,
          languages: user.languages,
          dialects: user.dialects,
          interests: user.interests,
          locationAddress: user.locationAddress,
        },
      });
    } catch (err) {
      console.error("Update profile error:", err);
      return res.status(500).json({ message: "Failed to update profile" });
    }
  });

  app.get("/api/user/profile", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const user = await storage.getUser(req.userId!);
      if (!user) return res.status(404).json({ message: "User not found" });

      const userCommunities = await storage.getUserCommunities(user.id);
      const vendorProfile = user.type === "vendor" ? await storage.getVendorProfile(user.id) : null;

      return res.json({
        id: user.id,
        email: user.email,
        name: user.name,
        type: user.type,
        avatarUrl: user.avatarUrl,
        isOnboarded: user.isOnboarded,
        countryOfOrigin: user.countryOfOrigin,
        languages: user.languages,
        interests: user.interests,
        locationAddress: user.locationAddress,
        communities: userCommunities,
        vendorProfile,
      });
    } catch (err) {
      console.error("Profile error:", err);
      return res.status(500).json({ message: "Failed to fetch profile" });
    }
  });

  app.post("/api/vendor/profile", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const allowedFields = [
        'businessName', 'services', 'languages', 'dialects',
        'countryOfOrigin', 'cityOfOrigin', 'locationAddress',
        'locationLat', 'locationLng', 'hideFullAddress',
        'phone', 'whatsapp', 'photoUrl', 'videoUrl', 'description',
        'newcomerFriendly', 'licenseType', 'professionalOrder', 'licenseNumber',
      ];
      const sanitized: Record<string, any> = {};
      for (const key of allowedFields) {
        if (key in req.body) sanitized[key] = req.body[key];
      }
      if (typeof sanitized.description === 'string') {
        sanitized.description = sanitized.description.slice(0, 500).trim();
      }

      const existing = await storage.getVendorProfile(req.userId!);
      if (existing) {
        const updated = await storage.updateVendorProfile(req.userId!, sanitized);
        return res.json({ profile: updated });
      }

      const profile = await storage.createVendorProfile(req.userId!, sanitized);
      return res.status(201).json({ profile });
    } catch (err) {
      console.error("Vendor profile error:", err);
      return res.status(500).json({ message: "Failed to save vendor profile" });
    }
  });

  app.put("/api/vendor/profile", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const allowedFields = [
        'businessName', 'services', 'languages', 'dialects',
        'countryOfOrigin', 'cityOfOrigin', 'locationAddress',
        'locationLat', 'locationLng', 'hideFullAddress',
        'phone', 'whatsapp', 'photoUrl', 'videoUrl', 'description',
        'newcomerFriendly', 'licenseType', 'professionalOrder', 'licenseNumber',
      ];
      const sanitized: Record<string, any> = {};
      for (const key of allowedFields) {
        if (key in req.body) sanitized[key] = req.body[key];
      }
      if (typeof sanitized.description === 'string') {
        sanitized.description = sanitized.description.slice(0, 500).trim();
      }

      const profile = await storage.updateVendorProfile(req.userId!, sanitized);
      if (!profile) return res.status(404).json({ message: "Vendor profile not found" });
      return res.json({ profile });
    } catch (err) {
      console.error("Update vendor profile error:", err);
      return res.status(500).json({ message: "Failed to update vendor profile" });
    }
  });

  app.get("/api/vendor/profile", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const profile = await storage.getVendorProfile(req.userId!);
      if (!profile) return res.status(404).json({ message: "Vendor profile not found" });
      return res.json({ profile });
    } catch (err) {
      console.error("Get vendor profile error:", err);
      return res.status(500).json({ message: "Failed to fetch vendor profile" });
    }
  });

  app.get("/api/search", async (req, res) => {
    try {
      const {
        q, communities: comms, countries: ctrs, service, lat, lng, radius,
        sort, hasVideo, newcomerFriendly, page, limit,
      } = req.query;

      let requesterId: string | undefined;
      const authHeader = req.headers.authorization;
      if (authHeader?.startsWith("Bearer ")) {
        const payload = verifyToken(authHeader.slice(7));
        if (payload) requesterId = payload.userId;
      }

      const communityIds = comms ? (comms as string).split(",").filter(Boolean) : undefined;
      const countryList = ctrs ? (ctrs as string).split(",").filter(Boolean) : undefined;

      const result = await storage.searchVendors({
        q: q as string,
        communityIds,
        countries: countryList,
        service: service as string,
        lat: lat ? parseFloat(lat as string) : undefined,
        lng: lng ? parseFloat(lng as string) : undefined,
        radius: radius ? parseFloat(radius as string) : undefined,
        sort: sort as string,
        hasVideo: hasVideo === "true",
        newcomerFriendly: newcomerFriendly === "true",
        page: page ? parseInt(page as string) : 1,
        limit: limit ? parseInt(limit as string) : 20,
        requesterId,
      });

      return res.json(result);
    } catch (err) {
      console.error("Search error:", err);
      return res.status(500).json({ message: "Search failed" });
    }
  });

  app.post("/api/confirm-community", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const { vendorId, communityId } = req.body;
      if (!vendorId || !communityId) {
        return res.status(400).json({ message: "vendorId and communityId are required" });
      }

      const result = await storage.confirmCommunity(vendorId, communityId, req.userId!);
      return res.json(result);
    } catch (err: any) {
      if (err.message?.includes("must belong")) {
        return res.status(403).json({ message: err.message });
      }
      console.error("Confirm community error:", err);
      return res.status(500).json({ message: "Failed to confirm community" });
    }
  });

  // Events
  app.get("/api/events", async (req, res) => {
    try {
      let communityIds: string[] | undefined;
      const authHeader = req.headers["authorization"];
      if (authHeader?.startsWith("Bearer ")) {
        const payload = verifyToken(authHeader.slice(7));
        if (payload) {
          const userComms = await storage.getUserCommunities(payload.userId);
          if (userComms.length > 0) communityIds = userComms.map(c => c.id);
        }
      }
      const eventList = await storage.getUpcomingEvents(20, communityIds);
      return res.json({ events: eventList });
    } catch (err) {
      console.error("Events error:", err);
      return res.status(500).json({ message: "Failed to fetch events" });
    }
  });

  app.post("/api/events", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const sub = await storage.getSubscription(req.userId!);
      const hasPaidSub = sub && sub.status === "active" && (sub.tier === "pro" || sub.tier === "premium");
      if (!hasPaidSub) {
        return res.status(403).json({ message: "A Pro or Premium subscription is required to post events." });
      }
      const { title, description, communityId, date, endDate, location, address, organizerName,
              price, category, maxCapacity, refundDeadlineHours, tags, contactEmail, contactPhone } = req.body;
      if (!title || !date) return res.status(400).json({ message: "title and date are required" });
      const user = await storage.getUser(req.userId!);
      const event = await storage.createEvent({
        title,
        description,
        communityId: communityId || undefined,
        creatorUserId: req.userId!,
        date: new Date(date),
        endDate: endDate ? new Date(endDate) : undefined,
        location,
        address,
        organizerName: organizerName || user?.name || undefined,
        price: price ? parseFloat(price) : 0,
        maxCapacity: maxCapacity ? parseInt(maxCapacity) : undefined,
        refundDeadlineHours: refundDeadlineHours ? parseInt(refundDeadlineHours) : 48,
        category,
        tags,
        contactEmail: contactEmail || user?.email || undefined,
        contactPhone,
      } as any);
      return res.status(201).json({ event });
    } catch (err) {
      console.error("Create event error:", err);
      return res.status(500).json({ message: "Failed to create event" });
    }
  });

  app.get("/api/events/my-tickets", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const tickets = await storage.getMyTickets(req.userId!);
      return res.json({ tickets });
    } catch (err) {
      console.error("My tickets error:", err);
      return res.status(500).json({ message: "Failed to fetch tickets" });
    }
  });

  app.get("/api/events/mine", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const myEvents = await storage.getEventsByCreator(req.userId!);
      const enriched = [];
      for (const event of myEvents) {
        const attendeeCount = await storage.getAttendeeCount(event.id);
        enriched.push({ ...event, attendeeCount });
      }
      return res.json({ events: enriched });
    } catch (err) {
      console.error("My events error:", err);
      return res.status(500).json({ message: "Failed to fetch your events" });
    }
  });

  app.get("/api/events/:id", async (req, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const event = await storage.getEventById(eventId);
      if (!event) return res.status(404).json({ message: "Event not found" });
      const attendeeCount = await storage.getAttendeeCount(eventId);
      let myAttendee = null;
      const authHeader = req.headers["authorization"];
      if (authHeader?.startsWith("Bearer ")) {
        const payload = verifyToken(authHeader.slice(7));
        if (payload) {
          myAttendee = await storage.getEventAttendee(eventId, payload.userId);
        }
      }
      let attendeePreview: Array<{ name: string; avatar: string | null }> = [];
      try {
        const attendeesRes = await db.select({
          name: users.name,
          avatar: users.avatarUrl,
        }).from(eventAttendees)
          .innerJoin(users, eq(eventAttendees.userId, users.id))
          .where(and(eq(eventAttendees.eventId, eventId), eq(eventAttendees.status, 'going')))
          .limit(6);
        attendeePreview = attendeesRes;
      } catch {}
      res.set("Cache-Control", "no-store, no-cache, must-revalidate");
      res.set("Pragma", "no-cache");
      return res.json({ event, attendeeCount, myAttendee, attendeePreview });
    } catch (err) {
      console.error("Get event error:", err);
      return res.status(500).json({ message: "Failed to fetch event" });
    }
  });

  app.patch("/api/events/:id", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const event = await storage.getEventById(eventId);
      if (!event) return res.status(404).json({ message: "Event not found" });
      if (event.creatorUserId !== req.userId) return res.status(403).json({ message: "Not your event" });
      const { title, description, date, endDate, location, address, price, maxCapacity,
              refundDeadlineHours, category, tags, contactEmail, contactPhone, status } = req.body;
      const updates: any = {};
      if (title !== undefined) updates.title = title;
      if (description !== undefined) updates.description = description;
      if (date !== undefined) updates.date = new Date(date);
      if (endDate !== undefined) updates.endDate = new Date(endDate);
      if (location !== undefined) updates.location = location;
      if (address !== undefined) updates.address = address;
      if (price !== undefined) updates.price = parseFloat(price);
      if (maxCapacity !== undefined) updates.maxCapacity = maxCapacity ? parseInt(maxCapacity) : null;
      if (refundDeadlineHours !== undefined) updates.refundDeadlineHours = parseInt(refundDeadlineHours);
      if (category !== undefined) updates.category = category;
      if (tags !== undefined) updates.tags = tags;
      if (contactEmail !== undefined) updates.contactEmail = contactEmail;
      if (contactPhone !== undefined) updates.contactPhone = contactPhone;
      if (status !== undefined) updates.status = status;
      const updated = await storage.updateEvent(eventId, updates);
      return res.json({ event: updated });
    } catch (err) {
      console.error("Update event error:", err);
      return res.status(500).json({ message: "Failed to update event" });
    }
  });

  app.delete("/api/events/:id", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const event = await storage.getEventById(eventId);
      if (!event) return res.status(404).json({ message: "Event not found" });
      if (event.creatorUserId !== req.userId) return res.status(403).json({ message: "Not your event" });
      await storage.deleteEvent(eventId);
      return res.json({ message: "Event deleted" });
    } catch (err) {
      console.error("Delete event error:", err);
      return res.status(500).json({ message: "Failed to delete event" });
    }
  });

  app.post("/api/events/:id/rsvp", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const event = await storage.getEventById(eventId);
      if (!event) return res.status(404).json({ message: "Event not found" });
      if (event.status === "canceled") return res.status(400).json({ message: "Event is canceled" });
      const existing = await storage.getEventAttendee(eventId, req.userId!);
      if (existing && existing.status === "going") return res.status(400).json({ message: "Already RSVP'd" });
      const evCount = await storage.getAttendeeCount(eventId);
      const newStatus = event.maxCapacity && evCount >= event.maxCapacity ? "waitlisted" : "going";
      if (existing) {
        const updated = await storage.updateEventAttendee(existing.id, { status: newStatus as any });
        if (newStatus === "going") {
          await storage.updateEvent(eventId, { ticketsSold: (event.ticketsSold || 0) + 1 } as any);
        }
        return res.json({ attendee: updated });
      }
      const ticketCode = `VGO-${eventId}-${Date.now().toString(36).toUpperCase()}`;
      const attendee = await storage.createEventAttendee({
        eventId,
        userId: req.userId!,
        ticketCode,
        status: newStatus,
        paymentStatus: "none",
      });
      if (newStatus === "going") {
        await storage.updateEvent(eventId, { ticketsSold: (event.ticketsSold || 0) + 1 } as any);
      }
      const user = await storage.getUser(req.userId!);
      if (user && newStatus === "going") {
        sendTicketConfirmationEmail({
          to: user.email,
          userName: user.name,
          eventTitle: event.title,
          eventDate: event.date,
          eventLocation: event.location,
          ticketCode: attendee.ticketCode,
          paidAmount: 0,
          platformFee: 0,
          isRsvp: true,
        }).catch(err => console.error("Email error:", err));
      }
      return res.status(201).json({ attendee, status: newStatus });
    } catch (err) {
      console.error("RSVP error:", err);
      return res.status(500).json({ message: "Failed to RSVP" });
    }
  });

  app.post("/api/events/:id/purchase", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const event = await storage.getEventById(eventId);
      if (!event) return res.status(404).json({ message: "Event not found" });
      if (!event.price || event.price <= 0) return res.status(400).json({ message: "This is a free event, use RSVP" });
      if (event.status === "canceled") return res.status(400).json({ message: "Event is canceled" });
      const existing = await storage.getEventAttendee(eventId, req.userId!);
      if (existing && existing.status === "going") return res.status(400).json({ message: "Already have a ticket" });
      const purchaseCount = await storage.getAttendeeCount(eventId);
      if (event.maxCapacity && purchaseCount >= event.maxCapacity) {
        return res.status(400).json({ message: "Event is full" });
      }
      const feePercent = event.platformFeePercent || 8;
      const platformFee = Math.round(event.price * feePercent) / 100;
      const organizerPayout = Math.round((event.price - platformFee) * 100) / 100;
      let attendee;
      if (existing) {
        attendee = await storage.updateEventAttendee(existing.id, {
          status: "going" as any,
          paidAmount: event.price,
          platformFee,
          organizerPayout,
          paymentStatus: "completed" as any,
        });
      } else {
        const ticketCode = `VGO-${eventId}-${Date.now().toString(36).toUpperCase()}`;
        attendee = await storage.createEventAttendee({
          eventId,
          userId: req.userId!,
          ticketCode,
          status: "going",
          paidAmount: event.price,
          platformFee,
          organizerPayout,
          paymentStatus: "completed",
        });
      }
      await storage.updateEvent(eventId, {
        ticketsSold: (event.ticketsSold || 0) + 1,
        totalRevenue: (event.totalRevenue || 0) + event.price,
      } as any);
      return res.status(201).json({ attendee, ticketCode: attendee.ticketCode, paidAmount: event.price, platformFee, organizerPayout });
    } catch (err) {
      console.error("Purchase error:", err);
      return res.status(500).json({ message: "Failed to purchase ticket" });
    }
  });

  app.post("/api/events/:id/create-checkout", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const event = await storage.getEventById(eventId);
      if (!event) return res.status(404).json({ message: "Event not found" });
      if (!event.price || event.price <= 0) return res.status(400).json({ message: "This is a free event" });
      if (event.status === "canceled") return res.status(400).json({ message: "Event is canceled" });
      const existing = await storage.getEventAttendee(eventId, req.userId!);
      if (existing && existing.status === "going") return res.status(400).json({ message: "Already have a ticket" });
      const checkCount = await storage.getAttendeeCount(eventId);
      if (event.maxCapacity && checkCount >= event.maxCapacity) {
        return res.status(400).json({ message: "Event is full" });
      }
      const user = await storage.getUser(req.userId!);
      if (!user) return res.status(401).json({ message: "User not found" });
      const feePercent = event.platformFeePercent || 8;
      const checkoutUrl = await createEventTicketCheckout(
        req.userId!,
        user.email,
        eventId,
        event.title,
        event.price,
        feePercent
      );
      return res.json({ checkoutUrl });
    } catch (err) {
      console.error("Create checkout error:", err);
      return res.status(500).json({ message: "Failed to create checkout session" });
    }
  });

  app.post("/api/events/:id/confirm-payment", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const { sessionId } = req.body;
      const event = await storage.getEventById(eventId);
      if (!event) return res.status(404).json({ message: "Event not found" });

      let paymentVerified = false;
      if (sessionId) {
        try {
          const session = await getCheckoutSession(sessionId);
          paymentVerified = session.payment_status === "paid" &&
            session.metadata?.eventId === eventId.toString() &&
            session.metadata?.userId === req.userId;
        } catch {
          paymentVerified = false;
        }
      }

      if (!paymentVerified) {
        return res.status(400).json({ message: "Payment not verified" });
      }

      const feePercent = event.platformFeePercent || 8;
      const platformFee = Math.round((event.price || 0) * feePercent) / 100;
      const organizerPayout = Math.round(((event.price || 0) - platformFee) * 100) / 100;

      const existing = await storage.getEventAttendee(eventId, req.userId!);
      let attendee;
      if (existing) {
        attendee = await storage.updateEventAttendee(existing.id, {
          status: "going" as any,
          paidAmount: event.price || 0,
          platformFee,
          organizerPayout,
          paymentStatus: "completed" as any,
          paymentIntentId: sessionId,
        });
      } else {
        const ticketCode = `VGO-${eventId}-${Date.now().toString(36).toUpperCase()}`;
        attendee = await storage.createEventAttendee({
          eventId,
          userId: req.userId!,
          ticketCode,
          status: "going",
          paidAmount: event.price || 0,
          platformFee,
          organizerPayout,
          paymentStatus: "completed",
          paymentIntentId: sessionId,
        });
      }
      await storage.updateEvent(eventId, {
        ticketsSold: (event.ticketsSold || 0) + 1,
        totalRevenue: (event.totalRevenue || 0) + (event.price || 0),
      } as any);

      const user = await storage.getUser(req.userId!);
      if (user) {
        sendTicketConfirmationEmail({
          to: user.email,
          userName: user.name,
          eventTitle: event.title,
          eventDate: event.date,
          eventLocation: event.location,
          ticketCode: attendee.ticketCode,
          paidAmount: event.price || 0,
          platformFee,
          isRsvp: false,
        }).catch(err => console.error("Email error:", err));
      }

      return res.json({ attendee, event: { title: event.title, date: event.date, location: event.location } });
    } catch (err) {
      console.error("Confirm payment error:", err);
      return res.status(500).json({ message: "Failed to confirm payment" });
    }
  });

  app.get("/api/events/:id/attendees", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const event = await storage.getEventById(eventId);
      if (!event) return res.status(404).json({ message: "Event not found" });
      if (event.creatorUserId !== req.userId) return res.status(403).json({ message: "Not your event" });
      const attendees = await storage.getEventAttendees(eventId);
      return res.json({ attendees });
    } catch (err) {
      console.error("Attendees error:", err);
      return res.status(500).json({ message: "Failed to fetch attendees" });
    }
  });

  app.post("/api/events/:id/checkin", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const event = await storage.getEventById(eventId);
      if (!event) return res.status(404).json({ message: "Event not found" });
      if (event.creatorUserId !== req.userId) return res.status(403).json({ message: "Not your event" });
      const { attendeeId } = req.body;
      const attendees = await storage.getEventAttendees(eventId);
      const target = attendees.find(a => a.id === attendeeId);
      if (!target) return res.status(404).json({ message: "Attendee not found for this event" });
      const updated = await storage.updateEventAttendee(attendeeId, { checkedIn: true, checkedInAt: new Date() } as any);
      return res.json({ attendee: updated });
    } catch (err) {
      console.error("Check-in error:", err);
      return res.status(500).json({ message: "Failed to check in" });
    }
  });

  app.post("/api/events/:id/cancel-rsvp", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const event = await storage.getEventById(eventId);
      if (!event) return res.status(404).json({ message: "Event not found" });
      const attendee = await storage.getEventAttendee(eventId, req.userId!);
      if (!attendee) return res.status(404).json({ message: "No RSVP found" });
      let refundEligible = false;
      if (attendee.paymentStatus === "completed" && event.refundDeadlineHours) {
        const deadline = new Date(event.date.getTime() - event.refundDeadlineHours * 60 * 60 * 1000);
        refundEligible = new Date() < deadline;
      }
      await storage.updateEventAttendee(attendee.id, {
        status: "canceled" as any,
        ...(refundEligible ? { paymentStatus: "refunded" as any, refundRequestedAt: new Date() } : {}),
      } as any);
      await storage.updateEvent(eventId, { ticketsSold: Math.max(0, (event.ticketsSold || 1) - 1) } as any);
      return res.json({ message: "Canceled", refundEligible });
    } catch (err) {
      console.error("Cancel RSVP error:", err);
      return res.status(500).json({ message: "Failed to cancel" });
    }
  });

  // Saved Vendors
  app.get("/api/saved-vendors", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const rows = await db.select().from(savedVendors).where(eq(savedVendors.userId, req.userId!)).orderBy(desc(savedVendors.createdAt));
      return res.json({ vendorIds: rows.map(r => r.vendorId) });
    } catch (err) {
      console.error("Get saved vendors error:", err);
      return res.status(500).json({ message: "Failed to fetch saved vendors" });
    }
  });

  app.post("/api/saved-vendors/:vendorId", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const { vendorId } = req.params;
      const existing = await db.select().from(savedVendors).where(and(eq(savedVendors.userId, req.userId!), eq(savedVendors.vendorId, vendorId)));
      if (existing.length > 0) {
        await db.delete(savedVendors).where(and(eq(savedVendors.userId, req.userId!), eq(savedVendors.vendorId, vendorId)));
        return res.json({ saved: false });
      } else {
        await db.insert(savedVendors).values({ userId: req.userId!, vendorId });
        return res.json({ saved: true });
      }
    } catch (err) {
      console.error("Toggle saved vendor error:", err);
      return res.status(500).json({ message: "Failed to toggle saved vendor" });
    }
  });

  // Direct Messaging
  app.get("/api/dm/conversations", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const convs = await storage.getDirectConversations(req.userId!);
      return res.json({ conversations: convs });
    } catch (err) {
      console.error("DM conversations error:", err);
      return res.status(500).json({ message: "Failed to fetch conversations" });
    }
  });

  app.post("/api/dm/conversations", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const { vendorId } = req.body;
      if (!vendorId) return res.status(400).json({ message: "vendorId required" });
      const user = await storage.getUser(req.userId!);
      if (!user) return res.status(404).json({ message: "User not found" });
      const seekerId = req.userId!;
      const conv = await storage.getOrCreateDirectConversation(seekerId, vendorId);
      try {
        await db.insert(vendorLeads).values({
          vendorId,
          seekerId,
          source: 'message',
          seekerName: user.name || 'Anonymous',
          status: 'new',
        }).onConflictDoNothing();
      } catch {}
      return res.json({ conversation: conv });
    } catch (err) {
      console.error("Create DM conversation error:", err);
      return res.status(500).json({ message: "Failed to create conversation" });
    }
  });

  app.get("/api/dm/conversations/:id/messages", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const msgs = await storage.getDirectMessages(parseInt(req.params.id));
      await storage.markMessagesRead(parseInt(req.params.id), req.userId!);
      return res.json({ messages: msgs });
    } catch (err) {
      console.error("Get DM messages error:", err);
      return res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  app.post("/api/dm/conversations/:id/messages", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const { content } = req.body;
      if (!content?.trim()) return res.status(400).json({ message: "Message content required" });
      const msg = await storage.createDirectMessage(parseInt(req.params.id), req.userId!, content.trim());
      return res.status(201).json({ message: msg });
    } catch (err) {
      console.error("Send DM error:", err);
      return res.status(500).json({ message: "Failed to send message" });
    }
  });

  // Referrals
  app.get("/api/user/referral", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const code = await storage.getUserReferralCode(req.userId!);
      const referred = await storage.getUserReferrals(req.userId!);
      const totalEarned = referred.filter(r => r.status === 'completed').length * 10;
      return res.json({ code, referrals: referred, totalEarned });
    } catch (err) {
      console.error("Referral error:", err);
      return res.status(500).json({ message: "Failed to fetch referral data" });
    }
  });

  app.get("/api/vendors/:id", async (req, res) => {
    try {
      let requesterId: string | undefined;
      const authHeader = req.headers.authorization;
      if (authHeader?.startsWith("Bearer ")) {
        const payload = verifyToken(authHeader.slice(7));
        if (payload) requesterId = payload.userId;
      }

      const vendor = await storage.getVendorWithDetails(req.params.id, requesterId);
      if (!vendor) {
        return res.status(404).json({ message: "Vendor not found" });
      }

      storage.recordProfileView(req.params.id, requesterId || null, "profile").catch(() => {});

      return res.json({ vendor });
    } catch (err) {
      console.error("Get vendor error:", err);
      return res.status(500).json({ message: "Failed to fetch vendor" });
    }
  });

  app.post("/api/upload", authMiddleware, upload.single("file"), async (req: AuthRequest, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const fileUrl = `/uploads/${req.file.filename}`;
      return res.json({ url: fileUrl });
    } catch (err) {
      console.error("Upload error:", err);
      return res.status(500).json({ message: "Upload failed" });
    }
  });

  app.post("/api/stripe/checkout", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const { tier } = req.body;
      if (!tier || !TIER_PRICES[tier]) {
        return res.status(400).json({ message: "Invalid tier. Must be 'pro' or 'premium'" });
      }

      const user = await storage.getUser(req.userId!);
      if (!user) return res.status(404).json({ message: "User not found" });
      if (user.type !== "vendor") return res.status(403).json({ message: "Only vendors can subscribe" });

      const url = await createCheckoutSession(req.userId!, user.email, tier);
      return res.json({ url });
    } catch (err) {
      console.error("Stripe checkout error:", err);
      return res.status(500).json({ message: "Failed to create checkout session" });
    }
  });

  app.post("/api/stripe/promotion", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const { type } = req.body;
      if (!type || !PROMOTION_PRICES[type]) {
        return res.status(400).json({ message: "Invalid promotion type" });
      }

      const user = await storage.getUser(req.userId!);
      if (!user) return res.status(404).json({ message: "User not found" });

      const url = await createPromotionCheckout(req.userId!, user.email, type);
      return res.json({ url });
    } catch (err) {
      console.error("Stripe promotion error:", err);
      return res.status(500).json({ message: "Failed to create promotion checkout" });
    }
  });

  app.get("/api/subscription", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const sub = await storage.getSubscription(req.userId!);
      return res.json({ subscription: sub || null });
    } catch (err) {
      console.error("Subscription fetch error:", err);
      return res.status(500).json({ message: "Failed to fetch subscription" });
    }
  });

  app.post("/api/stripe/portal", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const user = await storage.getUser(req.userId!);
      if (!user) return res.status(404).json({ message: "User not found" });

      const url = await createCustomerPortalSession(req.userId!, user.email);
      return res.json({ url });
    } catch (err) {
      console.error("Stripe portal error:", err);
      return res.status(500).json({ message: "Failed to create portal session" });
    }
  });

  app.post("/api/stripe/webhook", async (req, res) => {
    try {
      const signature = req.headers["stripe-signature"] as string;
      const rawBody = (req as any).rawBody as Buffer;

      if (!rawBody) {
        return res.status(400).json({ message: "No raw body" });
      }

      const event = constructWebhookEvent(rawBody, signature);
      await handleWebhookEvent(event);
      return res.json({ received: true });
    } catch (err: any) {
      console.error("Webhook error:", err.message);
      return res.status(400).json({ message: `Webhook error: ${err.message}` });
    }
  });

  app.get("/api/vendor/announcements", async (_req, res) => {
    try {
      const now = new Date();
      const announcements = await db
        .select({
          id: vendorAnnouncements.id,
          vendorId: vendorAnnouncements.vendorId,
          title: vendorAnnouncements.title,
          body: vendorAnnouncements.body,
          type: vendorAnnouncements.type,
          imageUrl: vendorAnnouncements.imageUrl,
          linkUrl: vendorAnnouncements.linkUrl,
          ctaType: vendorAnnouncements.ctaType,
          impressions: vendorAnnouncements.impressions,
          clicks: vendorAnnouncements.clicks,
          createdAt: vendorAnnouncements.createdAt,
          businessName: vendorProfiles.businessName,
          photoUrl: vendorProfiles.photoUrl,
        })
        .from(vendorAnnouncements)
        .leftJoin(vendorProfiles, eq(vendorAnnouncements.vendorId, vendorProfiles.userId))
        .where(
          and(
            eq(vendorAnnouncements.isActive, true),
            or(isNull(vendorAnnouncements.expiresAt), gte(vendorAnnouncements.expiresAt, now))
          )
        )
        .orderBy(desc(vendorAnnouncements.createdAt))
        .limit(10);
      return res.json(announcements);
    } catch (err) {
      console.error("Get announcements error:", err);
      return res.status(500).json({ message: "Failed to fetch announcements" });
    }
  });

  app.get("/api/vendor/announcements/mine", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const announcements = await db
        .select()
        .from(vendorAnnouncements)
        .where(eq(vendorAnnouncements.vendorId, req.userId!))
        .orderBy(desc(vendorAnnouncements.createdAt));
      return res.json(announcements);
    } catch (err) {
      console.error("Get my announcements error:", err);
      return res.status(500).json({ message: "Failed to fetch announcements" });
    }
  });

  app.post("/api/vendor/announcements", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const { title, body, type, expiresAt, ctaType, imageUrl } = req.body;
      if (!title || !body) {
        return res.status(400).json({ message: "Title and body are required" });
      }
      if (typeof title !== 'string' || title.length > 80) {
        return res.status(400).json({ message: "Title must be 80 characters or fewer" });
      }
      if (typeof body !== 'string' || body.length > 280) {
        return res.status(400).json({ message: "Body must be 280 characters or fewer" });
      }
      const allowedTypes = ['update', 'promotion', 'offer'];
      if (type && !allowedTypes.includes(type)) {
        return res.status(400).json({ message: "Invalid announcement type" });
      }
      const profile = await storage.getVendorProfile(req.userId!);
      if (!profile) {
        return res.status(403).json({ message: "Vendor profile required" });
      }
      const user = await storage.getUser(req.userId!);
      if (!user || user.type !== 'vendor') {
        return res.status(403).json({ message: "Only vendors can post announcements" });
      }
      const [announcement] = await db
        .insert(vendorAnnouncements)
        .values({
          vendorId: req.userId!,
          title: title.trim(),
          body: body.trim(),
          type: type || "update",
          expiresAt: expiresAt ? new Date(expiresAt) : null,
          ...(ctaType ? { ctaType } : {}),
          ...(imageUrl ? { imageUrl } : {}),
        })
        .returning();
      return res.json(announcement);
    } catch (err) {
      console.error("Create announcement error:", err);
      return res.status(500).json({ message: "Failed to create announcement" });
    }
  });

  app.delete("/api/vendor/announcements/:id", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      await db
        .delete(vendorAnnouncements)
        .where(and(eq(vendorAnnouncements.id, id), eq(vendorAnnouncements.vendorId, req.userId!)));
      return res.json({ success: true });
    } catch (err) {
      console.error("Delete announcement error:", err);
      return res.status(500).json({ message: "Failed to delete announcement" });
    }
  });

  app.get("/api/vendor/dashboard", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const subscription = await storage.getSubscription(req.userId!);
      const analytics = await storage.getVendorAnalytics(req.userId!);
      const activePromotions = await storage.getActivePromotions(req.userId!);
      const recentInvoices = await storage.getInvoices(req.userId!);
      const profile = await storage.getVendorProfile(req.userId!);

      const tier = subscription?.tier || "basic";
      const tierCost = tier === "premium" ? 99 : tier === "pro" ? 49 : 0;
      const estimatedRevenue = Math.round(analytics.views30d * 2.5);
      const roi = estimatedRevenue - tierCost;

      const visibilityScore = Math.min(100, Math.round(
        (analytics.views30d * 0.3) +
        (analytics.confirmations * 5) +
        ((profile?.rating || 0) * 8) +
        ((profile?.reviewCount || 0) * 2) +
        (profile?.videoUrl ? 10 : 0) +
        (profile?.photoUrl ? 5 : 0)
      ));

      const quickWins: Array<{ tip: string; action: string; impact: string }> = [];
      if (!profile?.videoUrl) {
        quickWins.push({ tip: "Add a video intro", action: "add_video", impact: "+15% more contacts" });
      }
      if ((profile?.reviewCount || 0) < 5) {
        quickWins.push({ tip: "Run a review campaign", action: "review_campaign", impact: "+8 reviews this week" });
      }
      const userComms = await storage.getUserCommunities(req.userId!);
      if (userComms.length < 3 && tier !== "basic") {
        quickWins.push({ tip: "Target more communities", action: "update_communities", impact: "20 new leads available" });
      }

      return res.json({
        subscription: {
          tier,
          status: subscription?.status || "active",
          currentPeriodEnd: subscription?.currentPeriodEnd,
        },
        analytics,
        activePromotions,
        recentInvoices: recentInvoices.slice(0, 10),
        roi,
        visibilityScore,
        quickWins,
        tierCost,
      });
    } catch (err) {
      console.error("Dashboard error:", err);
      return res.status(500).json({ message: "Failed to load dashboard" });
    }
  });

  app.get("/api/vendor/analytics", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const analytics = await storage.getVendorAnalytics(req.userId!);
      return res.json(analytics);
    } catch (err) {
      console.error("Analytics error:", err);
      return res.status(500).json({ message: "Failed to load analytics" });
    }
  });

  app.post("/api/ai/chat", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const { messages: chatMessages, conversationId } = req.body;

      if (!chatMessages || !Array.isArray(chatMessages) || chatMessages.length === 0) {
        return res.status(400).json({ message: "messages array is required" });
      }

      const userComms = await storage.getUserCommunities(req.userId!);
      const communityNames = userComms.map(c => c.name);

      let convId = conversationId;
      if (!convId) {
        const firstMsg = chatMessages[chatMessages.length - 1]?.content || "New Chat";
        const title = firstMsg.length > 50 ? firstMsg.substring(0, 50) + "..." : firstMsg;
        const [conv] = await db.insert(conversations).values({
          userId: req.userId!,
          title,
        }).returning();
        convId = conv.id;
      }

      const lastUserMsg = chatMessages[chatMessages.length - 1];
      if (lastUserMsg?.role === "user") {
        await db.insert(messages).values({
          conversationId: convId,
          role: "user",
          content: lastUserMsg.content,
        });
      }

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("X-Accel-Buffering", "no");
      res.flushHeaders();

      res.write(`data: ${JSON.stringify({ conversationId: convId })}\n\n`);

      await streamAIChat(chatMessages, communityNames, {
        onContent: (text) => {
          res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
        },
        onVendors: (vendors) => {
          res.write(`data: ${JSON.stringify({ vendors })}\n\n`);
        },
        onDone: async (fullContent, vendors) => {
          if (fullContent) {
            const [saved] = await db.insert(messages).values({
              conversationId: convId,
              role: "assistant",
              content: fullContent,
              vendorResults: vendors.length > 0 ? JSON.stringify(vendors) : null,
            }).returning();
            if (saved) {
              res.write(`data: ${JSON.stringify({ messageId: saved.id })}\n\n`);
            }
          }
          res.write(`data: [DONE]\n\n`);
          res.end();
        },
        onError: (error) => {
          res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
          res.write(`data: [DONE]\n\n`);
          res.end();
        },
      });
    } catch (err) {
      console.error("AI chat error:", err);
      if (!res.headersSent) {
        return res.status(500).json({ message: "AI chat failed" });
      }
      res.end();
    }
  });

  app.post("/api/ai/feedback", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const { messageId, feedback } = req.body;
      if (!messageId || !["up", "down"].includes(feedback)) {
        return res.status(400).json({ message: "messageId and feedback (up/down) required" });
      }

      const [msg] = await db.select({ convId: messages.conversationId })
        .from(messages)
        .where(eq(messages.id, messageId));

      if (!msg) return res.status(404).json({ message: "Message not found" });

      const [conv] = await db.select({ userId: conversations.userId })
        .from(conversations)
        .where(eq(conversations.id, msg.convId));

      if (!conv || conv.userId !== req.userId) {
        return res.status(403).json({ message: "Not authorized" });
      }

      await db.update(messages)
        .set({ feedback })
        .where(eq(messages.id, messageId));

      return res.json({ success: true });
    } catch (err) {
      console.error("Feedback error:", err);
      return res.status(500).json({ message: "Failed to save feedback" });
    }
  });

  app.post("/api/ai/transcribe", authMiddleware, audioUpload.single("audio"), async (req: AuthRequest, res) => {
    const filePath = req.file?.path;
    try {
      if (!req.file || !filePath) {
        return res.status(400).json({ message: "No audio file provided" });
      }

      const OpenAI = (await import("openai")).default;
      const fs = await import("fs");

      const openai = new OpenAI({
        apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
        baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
      });

      const transcription = await openai.audio.transcriptions.create({
        file: fs.createReadStream(filePath),
        model: "whisper-1",
      });

      return res.json({ text: transcription.text });
    } catch (err) {
      console.error("Transcription error:", err);
      return res.status(500).json({ message: "Failed to transcribe audio" });
    } finally {
      if (filePath) {
        try { (await import("fs")).unlinkSync(filePath); } catch {}
      }
    }
  });

  app.post("/api/ai/community-answer", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const { title, description, category } = req.body;
      if (!title || !description) {
        return res.status(400).json({ message: "title and description are required" });
      }

      const OpenAI = (await import("openai")).default;
      const openai = new OpenAI({
        apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
        baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
      });

      const userComms = await storage.getUserCommunities(req.userId!);
      const communityNames = userComms.map(c => c.name).join(", ");

      const completion = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: `You are VillaGo AI, a helpful assistant for diaspora communities. A community member has a question in the "${category || 'general'}" category. Their communities: ${communityNames || 'not specified'}.

Provide a concise, helpful answer (under 200 words). Be culturally aware and practical. If you mention finding a professional, suggest they use VillaGo's search to find one. If the question requires professional advice (legal, medical, financial), include a brief disclaimer that they should consult a qualified professional.`,
          },
          {
            role: "user",
            content: `Question: ${title}\n\nDetails: ${description}`,
          },
        ],
        max_tokens: 400,
        temperature: 0.7,
      });

      const answer = completion.choices[0]?.message?.content || "I couldn't generate an answer right now. Please try again.";
      return res.json({ answer });
    } catch (err) {
      console.error("AI community answer error:", err);
      return res.status(500).json({ message: "Failed to generate AI answer" });
    }
  });

  app.get("/api/community/reputation", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const [user] = await db.select({
        reputationScore: users.reputationScore,
        bestAnswerCount: users.bestAnswerCount,
      }).from(users).where(eq(users.id, req.userId!));
      return res.json({ reputationScore: user?.reputationScore || 0, bestAnswerCount: user?.bestAnswerCount || 0 });
    } catch (err) {
      console.error("Get reputation error:", err);
      return res.status(500).json({ message: "Failed to fetch reputation" });
    }
  });

  app.get("/api/community/questions/personalized", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const feed = await storage.getPersonalizedFeed(req.userId!);
      return res.json(feed);
    } catch (err) {
      console.error("Personalized feed error:", err);
      return res.status(500).json({ message: "Failed to fetch personalized feed" });
    }
  });

  app.get("/api/community/questions", async (req, res) => {
    try {
      const { category, communityId, sort } = req.query;
      let userId: string | undefined;
      const authHeader = req.headers.authorization;
      if (authHeader?.startsWith('Bearer ')) {
        const decoded = verifyToken(authHeader.split(' ')[1]);
        if (decoded) userId = decoded.userId;
      }
      const questions = await storage.getQuestions({
        category: category as string,
        communityId: communityId as string,
        sort: sort as string,
        userId,
      });
      return res.json(questions);
    } catch (err) {
      console.error("Get questions error:", err);
      return res.status(500).json({ message: "Failed to fetch questions" });
    }
  });

  app.get("/api/community/questions/bookmarked", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const questions = await storage.getBookmarkedQuestions(req.userId!);
      return res.json(questions);
    } catch (err) {
      console.error("Get bookmarked questions error:", err);
      return res.status(500).json({ message: "Failed to fetch bookmarked questions" });
    }
  });

  app.get("/api/community/questions/:id", async (req, res) => {
    try {
      let userId: string | undefined;
      const authHeader = req.headers.authorization;
      if (authHeader?.startsWith('Bearer ')) {
        const decoded = verifyToken(authHeader.split(' ')[1]);
        if (decoded) userId = decoded.userId;
      }
      const question = await storage.getQuestionById(parseInt(req.params.id), userId);
      if (!question) return res.status(404).json({ message: "Question not found" });
      return res.json(question);
    } catch (err) {
      console.error("Get question error:", err);
      return res.status(500).json({ message: "Failed to fetch question" });
    }
  });

  app.post("/api/community/questions", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const { title, description, communityId, category, isAnonymous, imageUrl } = req.body;
      if (!title?.trim() || !description?.trim()) {
        return res.status(400).json({ message: "Title and description are required" });
      }
      let validImageUrl: string | undefined;
      if (imageUrl && typeof imageUrl === 'string' && imageUrl.startsWith('/uploads/')) {
        validImageUrl = imageUrl;
      }
      const question = await storage.createQuestion({
        userId: req.userId!,
        title: title.trim(),
        description: description.trim(),
        communityId,
        category,
        isAnonymous,
        imageUrl: validImageUrl,
      });
      return res.status(201).json(question);
    } catch (err) {
      console.error("Create question error:", err);
      return res.status(500).json({ message: "Failed to create question" });
    }
  });

  app.get("/api/community/questions/:id/replies", async (req, res) => {
    try {
      let userId: string | undefined;
      const authHeader = req.headers.authorization;
      if (authHeader?.startsWith('Bearer ')) {
        const decoded = verifyToken(authHeader.split(' ')[1]);
        if (decoded) userId = decoded.userId;
      }
      const replies = await storage.getReplies(parseInt(req.params.id), userId);
      return res.json(replies);
    } catch (err) {
      console.error("Get replies error:", err);
      return res.status(500).json({ message: "Failed to fetch replies" });
    }
  });

  app.post("/api/community/questions/:id/replies", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const { content, isAnonymous } = req.body;
      if (!content?.trim()) return res.status(400).json({ message: "Reply content is required" });
      const reply = await storage.createReply({
        questionId: parseInt(req.params.id),
        userId: req.userId!,
        content: content.trim(),
        isAnonymous,
      });
      return res.status(201).json(reply);
    } catch (err) {
      console.error("Create reply error:", err);
      return res.status(500).json({ message: "Failed to create reply" });
    }
  });

  app.post("/api/community/questions/:id/upvote", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const upvoted = await storage.toggleQuestionUpvote(parseInt(req.params.id), req.userId!);
      return res.json({ upvoted });
    } catch (err) {
      console.error("Toggle upvote error:", err);
      return res.status(500).json({ message: "Failed to toggle upvote" });
    }
  });

  app.post("/api/community/replies/:id/upvote", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const upvoted = await storage.toggleReplyUpvote(parseInt(req.params.id), req.userId!);
      return res.json({ upvoted });
    } catch (err) {
      console.error("Toggle reply upvote error:", err);
      return res.status(500).json({ message: "Failed to toggle upvote" });
    }
  });

  app.post("/api/community/questions/:id/bookmark", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const bookmarked = await storage.toggleBookmark(parseInt(req.params.id), req.userId!);
      return res.json({ bookmarked });
    } catch (err) {
      console.error("Toggle bookmark error:", err);
      return res.status(500).json({ message: "Failed to toggle bookmark" });
    }
  });

  app.put("/api/community/questions/:questionId/best-answer/:replyId", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const success = await storage.markBestAnswer(
        parseInt(req.params.questionId),
        parseInt(req.params.replyId),
        req.userId!,
      );
      if (!success) return res.status(403).json({ message: "Only the question author can mark the best answer" });
      return res.json({ success: true });
    } catch (err) {
      console.error("Mark best answer error:", err);
      return res.status(500).json({ message: "Failed to mark best answer" });
    }
  });

  app.post("/api/community/report", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const { questionId, replyId, reason } = req.body;
      await storage.reportContent({ questionId, replyId, reporterId: req.userId!, reason });
      return res.json({ success: true });
    } catch (err) {
      console.error("Report error:", err);
      return res.status(500).json({ message: "Failed to submit report" });
    }
  });

  app.get("/api/vendor/:vendorId/reviews", async (req, res) => {
    try {
      const { vendorId } = req.params;
      const reviews = await db.select({
        id: vendorReviews.id,
        vendorId: vendorReviews.vendorId,
        reviewerId: vendorReviews.reviewerId,
        rating: vendorReviews.rating,
        content: vendorReviews.content,
        culturalTags: vendorReviews.culturalTags,
        createdAt: vendorReviews.createdAt,
        reviewerName: users.name,
        reviewerAvatar: users.avatarUrl,
      }).from(vendorReviews)
        .leftJoin(users, eq(vendorReviews.reviewerId, users.id))
        .where(eq(vendorReviews.vendorId, vendorId))
        .orderBy(desc(vendorReviews.createdAt));

      const reviewIds = reviews.map(r => r.id);
      let responses: any[] = [];
      if (reviewIds.length > 0) {
        responses = await db.select().from(reviewResponses)
          .where(sql`${reviewResponses.reviewId} = ANY(${reviewIds})`);
      }

      const result = reviews.map(r => ({
        ...r,
        vendorResponse: responses.find(resp => resp.reviewId === r.id) || null,
      }));
      return res.json(result);
    } catch (err) {
      console.error("Fetch reviews error:", err);
      return res.status(500).json({ message: "Failed to fetch reviews" });
    }
  });

  app.post("/api/vendor/:vendorId/reviews", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const { vendorId } = req.params;
      const { rating, content, culturalTags } = req.body;
      if (!rating || rating < 1 || rating > 5) return res.status(400).json({ message: "Rating 1-5 required" });

      const [review] = await db.insert(vendorReviews).values({
        vendorId,
        reviewerId: req.userId!,
        rating,
        content: content || null,
        culturalTags: culturalTags || null,
      }).onConflictDoUpdate({
        target: [vendorReviews.vendorId, vendorReviews.reviewerId],
        set: { rating, content: content || null, culturalTags: culturalTags || null },
      }).returning();

      const allReviews = await db.select({ rating: vendorReviews.rating }).from(vendorReviews).where(eq(vendorReviews.vendorId, vendorId));
      const avgRating = allReviews.reduce((s, r) => s + r.rating, 0) / allReviews.length;
      await db.update(vendorProfiles).set({ rating: Math.round(avgRating * 10) / 10, reviewCount: allReviews.length }).where(eq(vendorProfiles.userId, vendorId));

      await db.insert(vendorLeads).values({
        vendorId,
        seekerId: req.userId!,
        source: "booking",
        status: "converted",
        seekerName: null,
      }).catch(() => {});

      return res.json(review);
    } catch (err: any) {
      console.error("Post review error:", err);
      return res.status(500).json({ message: "Failed to post review" });
    }
  });

  app.post("/api/vendor/reviews/:reviewId/respond", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const reviewId = parseInt(req.params.reviewId);
      const { content } = req.body;
      if (!content?.trim()) return res.status(400).json({ message: "Response content required" });

      const [review] = await db.select().from(vendorReviews).where(eq(vendorReviews.id, reviewId));
      if (!review) return res.status(404).json({ message: "Review not found" });
      if (review.vendorId !== req.userId) return res.status(403).json({ message: "Only the vendor can respond" });

      const existing = await db.select().from(reviewResponses).where(eq(reviewResponses.reviewId, reviewId));
      if (existing.length > 0) {
        await db.update(reviewResponses).set({ content: content.trim() }).where(eq(reviewResponses.reviewId, reviewId));
      } else {
        await db.insert(reviewResponses).values({ reviewId, vendorId: req.userId!, content: content.trim() });
      }
      return res.json({ success: true });
    } catch (err) {
      console.error("Review response error:", err);
      return res.status(500).json({ message: "Failed to respond to review" });
    }
  });

  app.post("/api/community/questions/:id/follow", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const questionId = parseInt(req.params.id);
      const existing = await db.select().from(questionFollowers)
        .where(and(eq(questionFollowers.questionId, questionId), eq(questionFollowers.userId, req.userId!)));
      if (existing.length > 0) {
        await db.delete(questionFollowers)
          .where(and(eq(questionFollowers.questionId, questionId), eq(questionFollowers.userId, req.userId!)));
        return res.json({ following: false });
      } else {
        await db.insert(questionFollowers).values({ questionId, userId: req.userId! });
        return res.json({ following: true });
      }
    } catch (err) {
      console.error("Follow question error:", err);
      return res.status(500).json({ message: "Failed to follow question" });
    }
  });

  app.get("/api/community/questions/:id/follow-status", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const questionId = parseInt(req.params.id);
      const existing = await db.select().from(questionFollowers)
        .where(and(eq(questionFollowers.questionId, questionId), eq(questionFollowers.userId, req.userId!)));
      return res.json({ following: existing.length > 0 });
    } catch (err) {
      return res.status(500).json({ message: "Failed to check follow status" });
    }
  });

  app.get("/api/community/questions/:id/followers", async (req, res) => {
    try {
      const questionId = parseInt(req.params.id);
      const followers = await db.select().from(questionFollowers).where(eq(questionFollowers.questionId, questionId));
      return res.json({ count: followers.length, followers });
    } catch (err) {
      return res.status(500).json({ message: "Failed to fetch followers" });
    }
  });

  app.get("/api/vendor/leads", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const leads = await db.select({
        id: vendorLeads.id,
        vendorId: vendorLeads.vendorId,
        seekerId: vendorLeads.seekerId,
        source: vendorLeads.source,
        status: vendorLeads.status,
        seekerName: vendorLeads.seekerName,
        notes: vendorLeads.notes,
        createdAt: vendorLeads.createdAt,
        userName: users.name,
      }).from(vendorLeads)
        .leftJoin(users, eq(vendorLeads.seekerId, users.id))
        .where(eq(vendorLeads.vendorId, req.userId!))
        .orderBy(desc(vendorLeads.createdAt))
        .limit(50);
      return res.json(leads);
    } catch (err) {
      console.error("Fetch leads error:", err);
      return res.status(500).json({ message: "Failed to fetch leads" });
    }
  });

  app.patch("/api/vendor/leads/:id", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const leadId = parseInt(req.params.id);
      const { status, notes } = req.body;
      await db.update(vendorLeads)
        .set({ ...(status && { status }), ...(notes !== undefined && { notes }) })
        .where(and(eq(vendorLeads.id, leadId), eq(vendorLeads.vendorId, req.userId!)));
      return res.json({ success: true });
    } catch (err) {
      return res.status(500).json({ message: "Failed to update lead" });
    }
  });

  app.post("/api/booking/review-prompt", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const { vendorId, bookingDate } = req.body;
      await db.insert(bookingReviews).values({
        vendorId,
        userId: req.userId!,
        bookingDate: bookingDate ? new Date(bookingDate) : new Date(),
        promptSentAt: new Date(),
      });
      return res.json({ success: true });
    } catch (err) {
      return res.status(500).json({ message: "Failed to create review prompt" });
    }
  });

  app.get("/api/booking/pending-reviews", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const pending = await db.select().from(bookingReviews)
        .where(and(eq(bookingReviews.userId, req.userId!), eq(bookingReviews.isCompleted, false)));
      return res.json(pending);
    } catch (err) {
      return res.status(500).json({ message: "Failed to fetch pending reviews" });
    }
  });

  app.get("/api/events/:id/attendees-preview", async (req, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const attendees = await db.execute(sql`
        SELECT u.name, u.avatar_url, ea.status
        FROM event_attendees ea
        JOIN users u ON ea.user_id = u.id
        WHERE ea.event_id = ${eventId} AND ea.status = 'going'
        ORDER BY ea.created_at DESC
        LIMIT 10
      `);
      const totalCount = await db.execute(sql`
        SELECT COUNT(*) as count FROM event_attendees WHERE event_id = ${eventId} AND status = 'going'
      `);
      return res.json({
        attendees: attendees.rows,
        totalCount: parseInt(totalCount.rows[0]?.count as string) || 0,
      });
    } catch (err) {
      return res.status(500).json({ message: "Failed to fetch attendees" });
    }
  });

  app.get("/api/feed/pulse", async (req, res) => {
    try {
      const token = req.headers.authorization?.split(" ")[1];
      let userId: string | null = null;
      if (token) {
        try {
          const decoded = verifyToken(token);
          userId = decoded.userId;
        } catch {}
      }

      const now = new Date();
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

      const [eventsResult, questionsResult, announcementsResult] = await Promise.all([
        db.execute(sql`
          SELECT id, title, description, date, location, organizer_name, price, category, image_url, 'event' as feed_type, created_at
          FROM events WHERE status = 'published' AND date >= ${now}
          ORDER BY date ASC LIMIT 5
        `),
        db.execute(sql`
          SELECT cq.id, cq.title, cq.description, cq.category, cq.upvote_count, cq.reply_count, cq.is_solved, cq.created_at,
            u.name as author_name, u.avatar_url as author_avatar, 'question' as feed_type
          FROM community_questions cq
          LEFT JOIN users u ON cq.user_id = u.id
          ORDER BY cq.created_at DESC LIMIT 5
        `),
        db.execute(sql`
          SELECT va.id, va.title, va.body, va.type, va.image_url, va.link_url, va.cta_type, va.created_at,
            vp.business_name as vendor_name, u.avatar_url as vendor_avatar, 'announcement' as feed_type
          FROM vendor_announcements va
          LEFT JOIN vendor_profiles vp ON va.vendor_id = vp.user_id
          LEFT JOIN users u ON va.vendor_id = u.id
          WHERE va.is_active = true
          ORDER BY va.created_at DESC LIMIT 5
        `),
      ]);

      const items = [
        ...eventsResult.rows.map((e: any) => ({ ...e, feed_type: 'event', sort_time: e.created_at })),
        ...questionsResult.rows.map((q: any) => ({ ...q, feed_type: 'question', sort_time: q.created_at })),
        ...announcementsResult.rows.map((a: any) => ({ ...a, feed_type: 'announcement', sort_time: a.created_at })),
      ].sort((a: any, b: any) => new Date(b.sort_time).getTime() - new Date(a.sort_time).getTime());

      return res.json(items);
    } catch (err) {
      console.error("Feed pulse error:", err);
      return res.status(500).json({ message: "Failed to fetch pulse feed" });
    }
  });

  // ─── AI: Personalized Feed Insights ───
  app.get("/api/ai/feed-insights", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const OpenAI = (await import("openai")).default;
      const openai = new OpenAI({
        apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
        baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
      });

      const userComms = await storage.getUserCommunities(req.userId!);
      const communityNames = userComms.map(c => c.name).join(", ");
      const [userRow] = await db.select().from(users).where(eq(users.id, req.userId!));
      const userType = userRow?.type || "seeker";

      const vendorResult = await storage.searchVendors({ q: "", page: 1, limit: 10, hasVideo: false, newcomerFriendly: false });
      const eventRows = await db.execute(sql`SELECT id, title, category, date, location FROM events WHERE status='published' AND date >= NOW() ORDER BY date ASC LIMIT 10`);
      const questionRows = await db.execute(sql`SELECT id, title, category FROM community_questions ORDER BY created_at DESC LIMIT 10`);

      const vendorSummary = vendorResult.vendors.slice(0, 8).map((v: any) => `${v.businessName || v.name}: ${(v.services || []).join(", ")} (${(v.languages || []).join(", ")}), rating ${v.rating}, ${v.reviewCount} reviews`).join("\n");
      const eventSummary = (eventRows.rows || []).map((e: any) => `${e.title} (${e.category || "general"}) on ${e.date} at ${e.location || "TBD"}`).join("\n");
      const questionSummary = (questionRows.rows || []).map((q: any) => `"${q.title}" [${q.category || "general"}]`).join("\n");

      const completion = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: `You are VillaGo's personalization engine for diaspora communities. Generate 4 personalized recommendations for this user.

User info:
- Type: ${userType}
- Communities: ${communityNames || "not specified"}

Available vendors:\n${vendorSummary || "None"}

Upcoming events:\n${eventSummary || "None"}

Recent community questions:\n${questionSummary || "None"}

Return a JSON array of exactly 4 objects with fields: { "type": "vendor"|"event"|"question"|"tip", "title": string (short, engaging), "reason": string (personalized 10-15 word reason why this matters to them), "icon": "star"|"calendar"|"users"|"zap"|"heart"|"trending-up"|"compass"|"award" }.

Focus on cultural relevance, community connection, and practical value. Make reasons feel personal, not generic.`,
          },
        ],
        max_tokens: 500,
        temperature: 0.8,
        response_format: { type: "json_object" },
      });

      const content = completion.choices[0]?.message?.content || "{}";
      try {
        const parsed = JSON.parse(content);
        const insights = parsed.recommendations || parsed.insights || parsed.items || (Array.isArray(parsed) ? parsed : []);
        return res.json({ insights: insights.slice(0, 4) });
      } catch {
        return res.json({ insights: [] });
      }
    } catch (err) {
      console.error("AI feed insights error:", err);
      return res.status(500).json({ message: "Failed to generate insights" });
    }
  });

  // ─── AI: Vendor Copilot ───
  app.post("/api/ai/vendor-copilot", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const [callerUser] = await db.select({ type: users.type }).from(users).where(eq(users.id, req.userId!));
      if (!callerUser || callerUser.type !== 'vendor') {
        return res.status(403).json({ message: "Only vendors can use the AI copilot" });
      }

      const { action, context } = req.body;
      if (!action) return res.status(400).json({ message: "action is required" });

      const OpenAI = (await import("openai")).default;
      const openai = new OpenAI({
        apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
        baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
      });

      const vendorProfile = await storage.getVendorProfile(req.userId!);
      const profileContext = vendorProfile
        ? `Business: ${vendorProfile.businessName}, Services: ${(vendorProfile.services || []).join(", ")}, Languages: ${(vendorProfile.languages || []).join(", ")}, Rating: ${vendorProfile.rating}, Reviews: ${vendorProfile.reviewCount}`
        : "No profile set up yet";

      let systemPrompt = "";
      let userPrompt = "";

      switch (action) {
        case "draft_announcement":
          systemPrompt = `You are VillaGo's AI copilot for vendors. Draft a compelling announcement for this vendor's business. Keep it under 60 words, warm and community-focused. Return JSON: { "title": string (max 80 chars), "body": string (max 280 chars), "type": "update"|"promotion"|"offer" }`;
          userPrompt = `Business context: ${profileContext}\nUser request: ${context || "Write an engaging announcement to attract community members"}`;
          break;
        case "draft_review_response":
          systemPrompt = `You are VillaGo's AI copilot. Draft a professional, warm response to a customer review. Keep it under 80 words. Be grateful and personal. Return JSON: { "response": string }`;
          userPrompt = `Business: ${profileContext}\nReview to respond to: ${context || "Great service, very professional"}`;
          break;
        case "profile_tips":
          systemPrompt = `You are VillaGo's AI copilot. Analyze this vendor profile and give 3 specific, actionable tips to improve their visibility and attract more clients. Return JSON: { "tips": [{ "title": string, "description": string, "priority": "high"|"medium"|"low" }] }`;
          userPrompt = `Profile: ${profileContext}`;
          break;
        case "improve_description":
          systemPrompt = `You are VillaGo's AI copilot. Write a compelling business description for this vendor. Focus heavily on their professional categories/specialties to highlight their specific expertise. Make it culturally aware, professional, and community-focused. Mention their specialties naturally. Under 100 words. Return JSON: { "description": string }`;
          userPrompt = `Saved profile: ${profileContext}\nForm details provided by vendor:\n${context || "None provided"}`;
          break;
        default:
          return res.status(400).json({ message: "Unknown action" });
      }

      const completion = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        max_tokens: 400,
        temperature: 0.7,
        response_format: { type: "json_object" },
      });

      const content = completion.choices[0]?.message?.content || "{}";
      try {
        const parsed = JSON.parse(content);
        return res.json({ result: parsed });
      } catch {
        return res.json({ result: { error: "Failed to parse AI response" } });
      }
    } catch (err) {
      console.error("AI vendor copilot error:", err);
      return res.status(500).json({ message: "Failed to generate content" });
    }
  });

  // ─── AI: Smart Recommendations ───
  app.post("/api/ai/recommendations", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const { context, contextType } = req.body;
      if (!context || !contextType) return res.status(400).json({ message: "context and contextType required" });

      const OpenAI = (await import("openai")).default;
      const openai = new OpenAI({
        apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
        baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
      });

      const userComms = await storage.getUserCommunities(req.userId!);
      const communityNames = userComms.map(c => c.name).join(", ");
      const vendorResult = await storage.searchVendors({ q: "", page: 1, limit: 15, hasVideo: false, newcomerFriendly: false });
      const vendorList = vendorResult.vendors.map((v: any) => ({
        id: v.userId || v.id,
        name: v.businessName || v.name,
        services: v.services || [],
        languages: v.languages || [],
        rating: v.rating || 0,
        photoUrl: v.photoUrl,
      }));

      const completion = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: `You are VillaGo's recommendation engine. Based on the user's recent activity, suggest 3 relevant vendors from the available list. User communities: ${communityNames}.

Available vendors: ${JSON.stringify(vendorList.slice(0, 10))}

Return JSON: { "recommendations": [{ "vendorId": string, "vendorName": string, "reason": string (15 words max, personal and specific) }] }. Only recommend vendors from the provided list using their exact IDs.`,
          },
          {
            role: "user",
            content: `Context type: ${contextType}\nDetails: ${JSON.stringify(context)}`,
          },
        ],
        max_tokens: 300,
        temperature: 0.7,
        response_format: { type: "json_object" },
      });

      const content = completion.choices[0]?.message?.content || "{}";
      try {
        const parsed = JSON.parse(content);
        const validIds = new Set(vendorList.map((v: any) => String(v.id)));
        const recs = (parsed.recommendations || [])
          .filter((r: any) => r.vendorId && validIds.has(String(r.vendorId)))
          .map((r: any) => {
            const vendor = vendorList.find((v: any) => String(v.id) === String(r.vendorId));
            return { ...r, photoUrl: vendor?.photoUrl || null, services: vendor?.services || [] };
          });
        return res.json({ recommendations: recs.slice(0, 3) });
      } catch {
        return res.json({ recommendations: [] });
      }
    } catch (err) {
      console.error("AI recommendations error:", err);
      return res.status(500).json({ message: "Failed to generate recommendations" });
    }
  });

  // ─── AI: Thread Summary ───
  app.get("/api/ai/thread-summary/:questionId", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const { questionId } = req.params;
      const qId = parseInt(questionId);
      if (isNaN(qId)) return res.status(400).json({ message: "Invalid question ID" });

      const questionRows = await db.execute(sql`SELECT title, description, category FROM community_questions WHERE id = ${qId}`);
      const question = (questionRows.rows || [])[0] as any;
      if (!question) return res.status(404).json({ message: "Question not found" });

      const replyRows = await db.execute(sql`SELECT cr.content, u.name FROM community_replies cr JOIN users u ON cr.user_id = u.id WHERE cr.question_id = ${qId} ORDER BY cr.upvote_count DESC LIMIT 8`);
      const replies = (replyRows.rows || []) as any[];
      if (replies.length < 2) return res.json({ summary: null });

      const OpenAI = (await import("openai")).default;
      const openai = new OpenAI({
        apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
        baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
      });

      const replySummary = replies.map((r: any) => `${r.name}: "${r.content}"`).join("\n");

      const completion = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: `Summarize this community discussion in 2-3 sentences. Be concise and capture the key takeaways and any consensus. Category: ${question.category || "general"}.`,
          },
          {
            role: "user",
            content: `Question: "${question.title}"\n${question.description}\n\nResponses:\n${replySummary}`,
          },
        ],
        max_tokens: 150,
        temperature: 0.5,
      });

      const summary = completion.choices[0]?.message?.content || null;
      return res.json({ summary });
    } catch (err) {
      console.error("AI thread summary error:", err);
      return res.status(500).json({ message: "Failed to generate summary" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
