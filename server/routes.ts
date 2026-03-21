import type { Express } from "express";
import { createServer, type Server } from "node:http";
import express from "express";
import path from "path";
import { storage, seedCommunities } from "./storage";
import { hashPassword, verifyPassword, generateToken, verifyToken, authMiddleware, type AuthRequest } from "./auth";
import { upload, audioUpload } from "./upload";
import { insertUserSchema, loginSchema } from "@shared/schema";
import { createCheckoutSession, createPromotionCheckout, createCustomerPortalSession, constructWebhookEvent, handleWebhookEvent, TIER_PRICES, PROMOTION_PRICES } from "./stripe";
import { streamAIChat } from "./ai-chat";
import { db } from "./db";
import { conversations, messages } from "@shared/schema";
import { eq, desc } from "drizzle-orm";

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
          isOnboarded: user.isOnboarded,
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

  app.post("/api/user/communities", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const { communityIds, primaryId } = req.body;
      if (!Array.isArray(communityIds) || communityIds.length === 0 || communityIds.length > 5) {
        return res.status(400).json({ message: "Select 1 to 5 communities" });
      }

      await storage.setUserCommunities(req.userId!, communityIds, primaryId || null);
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
        communities: userCommunities,
        vendorProfile,
      });
    } catch (err) {
      console.error("Profile error:", err);
      return res.status(500).json({ message: "Failed to fetch profile" });
    }
  });

  app.put("/api/user/profile", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const { name, avatarUrl } = req.body;
      const updates: Record<string, unknown> = {};
      if (name) updates.name = name;
      if (avatarUrl !== undefined) updates.avatarUrl = avatarUrl;

      const user = await storage.updateUser(req.userId!, updates as any);
      if (!user) return res.status(404).json({ message: "User not found" });

      return res.json({
        id: user.id,
        email: user.email,
        name: user.name,
        type: user.type,
        avatarUrl: user.avatarUrl,
      });
    } catch (err) {
      console.error("Update profile error:", err);
      return res.status(500).json({ message: "Failed to update profile" });
    }
  });

  app.post("/api/vendor/profile", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const existing = await storage.getVendorProfile(req.userId!);
      if (existing) {
        const updated = await storage.updateVendorProfile(req.userId!, req.body);
        return res.json({ profile: updated });
      }

      const profile = await storage.createVendorProfile(req.userId!, req.body);
      return res.status(201).json({ profile });
    } catch (err) {
      console.error("Vendor profile error:", err);
      return res.status(500).json({ message: "Failed to save vendor profile" });
    }
  });

  app.put("/api/vendor/profile", authMiddleware, async (req: AuthRequest, res) => {
    try {
      const profile = await storage.updateVendorProfile(req.userId!, req.body);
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
        try {
          const jwt = await import("jsonwebtoken");
          const secret = process.env.SESSION_SECRET || "secret";
          const payload = jwt.verify(authHeader.slice(7), secret) as { userId: string };
          const userComms = await storage.getUserCommunities(payload.userId);
          if (userComms.length > 0) communityIds = userComms.map(c => c.id);
        } catch {}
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
      const { title, description, communityId, date, location, organizerName, price, category } = req.body;
      if (!title || !date) return res.status(400).json({ message: "title and date are required" });
      const user = await storage.getUser(req.userId!);
      const event = await storage.createEvent({
        title,
        description,
        communityId: communityId || undefined,
        creatorUserId: req.userId!,
        date: new Date(date),
        location,
        organizerName: organizerName || user?.name || undefined,
        price: price ? parseFloat(price) : 0,
        category,
      });
      return res.status(201).json({ event });
    } catch (err) {
      console.error("Create event error:", err);
      return res.status(500).json({ message: "Failed to create event" });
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

  const httpServer = createServer(app);
  return httpServer;
}
