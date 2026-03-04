import type { Express } from "express";
import { createServer, type Server } from "node:http";
import express from "express";
import path from "path";
import { storage, seedCommunities } from "./storage";
import { hashPassword, verifyPassword, generateToken, verifyToken, authMiddleware, type AuthRequest } from "./auth";
import { upload } from "./upload";
import { insertUserSchema, loginSchema } from "@shared/schema";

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
        q, communities: comms, service, lat, lng, radius,
        sort, hasVideo, newcomerFriendly, page, limit,
      } = req.query;

      let requesterId: string | undefined;
      const authHeader = req.headers.authorization;
      if (authHeader?.startsWith("Bearer ")) {
        const payload = verifyToken(authHeader.slice(7));
        if (payload) requesterId = payload.userId;
      }

      const communityIds = comms ? (comms as string).split(",").filter(Boolean) : undefined;

      const result = await storage.searchVendors({
        q: q as string,
        communityIds,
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

  const httpServer = createServer(app);
  return httpServer;
}
