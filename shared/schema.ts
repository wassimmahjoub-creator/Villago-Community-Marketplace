import { sql } from "drizzle-orm";
import { pgTable, text, varchar, boolean, timestamp, real, primaryKey, serial, integer, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  type: text("type").$type<"seeker" | "vendor">().default("seeker"),
  avatarUrl: text("avatar_url"),
  isOnboarded: boolean("is_onboarded").default(false),
  countryOfOrigin: text("country_of_origin"),
  cityOfOrigin: text("city_of_origin"),
  languages: text("languages").array(),
  dialects: text("dialects").array(),
  interests: text("interests").array(),
  locationAddress: text("location_address"),
  reputationScore: integer("reputation_score").default(0),
  bestAnswerCount: integer("best_answer_count").default(0),
  referralCode: text("referral_code").unique(),
  referredBy: varchar("referred_by"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const communities = pgTable("communities", {
  id: varchar("id").primaryKey(),
  name: text("name").notNull(),
  type: text("type").$type<"cultural" | "language" | "faith" | "life_stage" | "migration" | "accessibility" | "identity" | "intent" | "indigenous" | "diaspora" | "religion" | "nationality">().notNull(),
  color: text("color").notNull(),
  icon: text("icon").notNull(),
  parentId: varchar("parent_id"),
});

export const userCommunities = pgTable("user_communities", {
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  communityId: varchar("community_id").notNull().references(() => communities.id, { onDelete: "cascade" }),
  isPrimary: boolean("is_primary").default(false),
  visibility: text("visibility").$type<"visible" | "matching" | "hidden">().default("visible"),
}, (table) => [
  primaryKey({ columns: [table.userId, table.communityId] }),
]);

export const vendorProfiles = pgTable("vendor_profiles", {
  userId: varchar("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  businessName: text("business_name"),
  services: text("services").array(),
  languages: text("languages").array(),
  dialects: text("dialects").array(),
  countryOfOrigin: text("country_of_origin"),
  cityOfOrigin: text("city_of_origin"),
  locationAddress: text("location_address"),
  locationLat: real("location_lat"),
  locationLng: real("location_lng"),
  hideFullAddress: boolean("hide_full_address").default(false),
  phone: text("phone"),
  whatsapp: text("whatsapp"),
  photoUrl: text("photo_url"),
  videoUrl: text("video_url"),
  description: text("description"),
  isActive: boolean("is_active").default(false),
  isVerified: boolean("is_verified").default(false),
  licenseType: text("license_type"),
  subscriptionTier: text("subscription_tier").$type<"basic" | "pro" | "premium">().default("basic"),
  newcomerFriendly: boolean("newcomer_friendly").default(false),
  rating: real("rating").default(0),
  reviewCount: integer("review_count").default(0),
  professionalOrder: text("professional_order"),
  licenseNumber: text("license_number"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const communityConfirmations = pgTable("community_confirmations", {
  id: serial("id").primaryKey(),
  vendorId: varchar("vendor_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  communityId: varchar("community_id").notNull().references(() => communities.id, { onDelete: "cascade" }),
  confirmedByUserId: varchar("confirmed_by_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  unique().on(table.vendorId, table.communityId, table.confirmedByUserId),
]);

export const events = pgTable("events", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  communityId: varchar("community_id").references(() => communities.id),
  creatorUserId: varchar("creator_user_id").references(() => users.id, { onDelete: "set null" }),
  date: timestamp("date").notNull(),
  endDate: timestamp("end_date"),
  location: text("location"),
  address: text("address"),
  imageUrl: text("image_url"),
  organizerName: text("organizer_name"),
  price: real("price").default(0),
  maxCapacity: integer("max_capacity"),
  refundDeadlineHours: integer("refund_deadline_hours").default(48),
  requiresApproval: boolean("requires_approval").default(false),
  status: text("status").$type<"draft" | "published" | "canceled" | "completed">().default("published"),
  category: text("category"),
  tags: text("tags"),
  contactEmail: text("contact_email"),
  contactPhone: text("contact_phone"),
  platformFeePercent: real("platform_fee_percent").default(8),
  totalRevenue: real("total_revenue").default(0),
  ticketsSold: integer("tickets_sold").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const eventAttendees = pgTable("event_attendees", {
  id: serial("id").primaryKey(),
  eventId: integer("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  status: text("status").$type<"going" | "waitlisted" | "canceled">().default("going"),
  ticketCode: text("ticket_code").notNull(),
  paidAmount: real("paid_amount").default(0),
  platformFee: real("platform_fee").default(0),
  organizerPayout: real("organizer_payout").default(0),
  paymentIntentId: text("payment_intent_id"),
  paymentStatus: text("payment_status").$type<"none" | "pending" | "completed" | "refunded">().default("none"),
  checkedIn: boolean("checked_in").default(false),
  checkedInAt: timestamp("checked_in_at"),
  refundRequestedAt: timestamp("refund_requested_at"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  unique().on(table.eventId, table.userId),
]);

export const directConversations = pgTable("direct_conversations", {
  id: serial("id").primaryKey(),
  seekerId: varchar("seeker_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  vendorId: varchar("vendor_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  lastMessageAt: timestamp("last_message_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  unique().on(table.seekerId, table.vendorId),
]);

export const directMessages = pgTable("direct_messages", {
  id: serial("id").primaryKey(),
  conversationId: integer("conversation_id").notNull().references(() => directConversations.id, { onDelete: "cascade" }),
  senderId: varchar("sender_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  isRead: boolean("is_read").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const referrals = pgTable("referrals", {
  id: serial("id").primaryKey(),
  referrerId: varchar("referrer_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  referredUserId: varchar("referred_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  status: text("status").$type<"pending" | "completed">().default("pending"),
  reward: real("reward").default(10),
  createdAt: timestamp("created_at").defaultNow(),
});

export const subscriptions = pgTable("subscriptions", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  tier: text("tier").$type<"basic" | "pro" | "premium">().default("basic"),
  status: text("status").$type<"active" | "canceled" | "past_due" | "trialing">().default("active"),
  currentPeriodStart: timestamp("current_period_start"),
  currentPeriodEnd: timestamp("current_period_end"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const promotionCampaigns = pgTable("promotion_campaigns", {
  id: serial("id").primaryKey(),
  vendorId: varchar("vendor_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  type: text("type").$type<"search_boost" | "community_spotlight" | "newcomer_priority" | "review_accelerator">().notNull(),
  amount: integer("amount").notNull(),
  status: text("status").$type<"active" | "completed" | "canceled">().default("active"),
  startDate: timestamp("start_date"),
  endDate: timestamp("end_date"),
  stripePaymentId: text("stripe_payment_id"),
  results: text("results"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const invoices = pgTable("invoices", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  stripeInvoiceId: text("stripe_invoice_id"),
  amount: integer("amount").notNull(),
  description: text("description"),
  status: text("status").$type<"paid" | "pending" | "failed">().default("pending"),
  paidAt: timestamp("paid_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const profileViews = pgTable("profile_views", {
  id: serial("id").primaryKey(),
  vendorId: varchar("vendor_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  viewerUserId: varchar("viewer_user_id"),
  viewDate: timestamp("view_date").defaultNow(),
  source: text("source").$type<"search" | "profile" | "community">(),
});

export const conversations = pgTable("conversations", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  conversationId: integer("conversation_id").notNull().references(() => conversations.id, { onDelete: "cascade" }),
  role: text("role").notNull(),
  content: text("content").notNull(),
  vendorResults: text("vendor_results"),
  feedback: text("feedback").$type<"up" | "down">(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const insertUserSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1),
  password: z.string().min(6),
  referralCode: z.string().optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

export const insertVendorProfileSchema = createInsertSchema(vendorProfiles).omit({
  userId: true,
  createdAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type Community = typeof communities.$inferSelect;
export const savedVendors = pgTable("saved_vendors", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  vendorId: text("vendor_id").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  unique().on(table.userId, table.vendorId),
]);

export const communityQuestions = pgTable("community_questions", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description").notNull(),
  communityId: varchar("community_id").references(() => communities.id, { onDelete: "set null" }),
  category: text("category").$type<"legal" | "health" | "finance" | "food_catering" | "education" | "housing" | "immigration" | "business" | "technology" | "other">().default("other"),
  imageUrl: text("image_url"),
  isAnonymous: boolean("is_anonymous").default(false),
  isSolved: boolean("is_solved").default(false),
  solvedReplyId: integer("solved_reply_id"),
  upvoteCount: integer("upvote_count").default(0),
  replyCount: integer("reply_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const communityReplies = pgTable("community_replies", {
  id: serial("id").primaryKey(),
  questionId: integer("question_id").notNull().references(() => communityQuestions.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  parentReplyId: integer("parent_reply_id"),
  content: text("content").notNull(),
  isAnonymous: boolean("is_anonymous").default(false),
  isBestAnswer: boolean("is_best_answer").default(false),
  upvoteCount: integer("upvote_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const questionUpvotes = pgTable("question_upvotes", {
  id: serial("id").primaryKey(),
  questionId: integer("question_id").notNull().references(() => communityQuestions.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  unique().on(table.questionId, table.userId),
]);

export const replyUpvotes = pgTable("reply_upvotes", {
  id: serial("id").primaryKey(),
  replyId: integer("reply_id").notNull().references(() => communityReplies.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  unique().on(table.replyId, table.userId),
]);

export const questionBookmarks = pgTable("question_bookmarks", {
  id: serial("id").primaryKey(),
  questionId: integer("question_id").notNull().references(() => communityQuestions.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  unique().on(table.questionId, table.userId),
]);

export const questionReports = pgTable("question_reports", {
  id: serial("id").primaryKey(),
  questionId: integer("question_id").references(() => communityQuestions.id, { onDelete: "cascade" }),
  replyId: integer("reply_id").references(() => communityReplies.id, { onDelete: "cascade" }),
  reporterId: varchar("reporter_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  reason: text("reason"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const vendorAnnouncements = pgTable("vendor_announcements", {
  id: serial("id").primaryKey(),
  vendorId: varchar("vendor_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  body: text("body").notNull(),
  type: text("type").$type<"promotion" | "update" | "offer">().default("update"),
  imageUrl: text("image_url"),
  linkUrl: text("link_url"),
  ctaType: text("cta_type").$type<"book_now" | "learn_more" | "call_us" | "message" | "none">().default("none"),
  scheduledAt: timestamp("scheduled_at"),
  isActive: boolean("is_active").default(true),
  expiresAt: timestamp("expires_at"),
  impressions: integer("impressions").default(0),
  clicks: integer("clicks").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export type VendorAnnouncement = typeof vendorAnnouncements.$inferSelect;

export const vendorReviews = pgTable("vendor_reviews", {
  id: serial("id").primaryKey(),
  vendorId: varchar("vendor_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  reviewerId: varchar("reviewer_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  rating: integer("rating").notNull(),
  content: text("content"),
  culturalTags: text("cultural_tags").array(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  unique().on(table.vendorId, table.reviewerId),
]);

export const reviewResponses = pgTable("review_responses", {
  id: serial("id").primaryKey(),
  reviewId: integer("review_id").notNull().references(() => vendorReviews.id, { onDelete: "cascade" }),
  vendorId: varchar("vendor_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const questionFollowers = pgTable("question_followers", {
  id: serial("id").primaryKey(),
  questionId: integer("question_id").notNull().references(() => communityQuestions.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  unique().on(table.questionId, table.userId),
]);

export const vendorLeads = pgTable("vendor_leads", {
  id: serial("id").primaryKey(),
  vendorId: varchar("vendor_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  seekerId: varchar("seeker_id").references(() => users.id, { onDelete: "set null" }),
  source: text("source").$type<"profile_view" | "booking" | "message" | "search" | "community_question">().notNull(),
  status: text("status").$type<"new" | "contacted" | "converted" | "lost">().default("new"),
  seekerName: text("seeker_name"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const bookingReviews = pgTable("booking_reviews", {
  id: serial("id").primaryKey(),
  vendorId: varchar("vendor_id").notNull(),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  bookingDate: timestamp("booking_date"),
  rating: integer("rating"),
  content: text("content"),
  isCompleted: boolean("is_completed").default(false),
  promptSentAt: timestamp("prompt_sent_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export type VendorReview = typeof vendorReviews.$inferSelect;
export type ReviewResponse = typeof reviewResponses.$inferSelect;
export type QuestionFollower = typeof questionFollowers.$inferSelect;
export type VendorLead = typeof vendorLeads.$inferSelect;
export type BookingReview = typeof bookingReviews.$inferSelect;

export type CommunityQuestion = typeof communityQuestions.$inferSelect;
export type CommunityReply = typeof communityReplies.$inferSelect;
export type QuestionUpvote = typeof questionUpvotes.$inferSelect;
export type ReplyUpvote = typeof replyUpvotes.$inferSelect;
export type QuestionBookmark = typeof questionBookmarks.$inferSelect;
export type QuestionReport = typeof questionReports.$inferSelect;

export type UserCommunity = typeof userCommunities.$inferSelect;
export type VendorProfile = typeof vendorProfiles.$inferSelect;
export type SavedVendor = typeof savedVendors.$inferSelect;
export type CommunityConfirmation = typeof communityConfirmations.$inferSelect;
export type Event = typeof events.$inferSelect;
export type EventAttendee = typeof eventAttendees.$inferSelect;
export type DirectConversation = typeof directConversations.$inferSelect;
export type DirectMessage = typeof directMessages.$inferSelect;
export type Referral = typeof referrals.$inferSelect;
export type Subscription = typeof subscriptions.$inferSelect;
export type PromotionCampaign = typeof promotionCampaigns.$inferSelect;
export type Invoice = typeof invoices.$inferSelect;
export type ProfileView = typeof profileViews.$inferSelect;
export type Conversation = typeof conversations.$inferSelect;
export type ChatMessage = typeof messages.$inferSelect;
