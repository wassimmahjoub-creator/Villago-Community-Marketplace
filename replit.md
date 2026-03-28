# VillaGo - Community Marketplace App

## Overview
VillaGo (villago.io) is a mobile-first community marketplace app that connects diaspora communities with trusted professionals who understand their culture, language, and background.

## Tech Stack
- **Frontend**: Expo React Native with Expo Router (file-based routing)
- **Backend**: Express.js (port 5000) for API and landing page
- **Database**: PostgreSQL with Drizzle ORM
- **Auth**: JWT (bcryptjs + jsonwebtoken), stored in AsyncStorage
- **State Management**: React Context (AppProvider) with AsyncStorage persistence
- **UI**: React Native StyleSheet, expo-linear-gradient, expo-image

## Brand Colors
- Primary: Coral #F08C6A
- Secondary: Blue #4A90D9
- Accent: Purple #8B5CF6
- Success: Green #22C55E

## Database Schema
- `users`: id (uuid), email, name, password_hash, type (seeker/vendor), avatar_url, is_onboarded, country_of_origin, languages[], interests[], location_address, created_at
- `communities`: id, name, type (identity/indigenous/migration/diaspora/religion/life_stage/accessibility), color, icon
- `user_communities`: user_id, community_id, is_primary (composite PK)
- `vendor_profiles`: user_id (FK/PK), business_name, services[] (sub-specialties), languages[], dialects[], country_of_origin, city_of_origin, location_address, hide_full_address, location_lat/lng, phone, whatsapp, photo_url, video_url, is_active, subscription_tier, newcomer_friendly, rating, review_count, professional_order, license_number, created_at
- `community_confirmations`: id (serial), vendor_id, community_id, confirmed_by_user_id, created_at (unique on vendor+community+user)
- `subscriptions`: id (serial), user_id, stripe_customer_id, stripe_subscription_id, tier, status, current_period_start/end, created_at
- `promotion_campaigns`: id (serial), vendor_id, type, amount, status, start/end dates, stripe_payment_id, results, created_at
- `invoices`: id (serial), user_id, stripe_invoice_id, amount, description, status, paid_at, created_at
- `profile_views`: id (serial), vendor_id, viewer_user_id, view_date, source
- `saved_vendors`: id (serial), user_id, vendor_id, created_at (unique on user+vendor)

## Auth Flow
1. Unauthenticated -> `/welcome` (animated logo, sign up/login buttons)
2. `/auth/register` or `/auth/login` -> JWT token stored
3. Authenticated but not onboarded -> `/onboarding` (4 steps: country of origin, communities, languages, role + interests)
4. If vendor type -> `/vendor/setup` (business profile form)
5. Fully onboarded -> `/(tabs)` (main app)

## API Endpoints
- POST `/api/auth/register` - Create account (email, name, password)
- POST `/api/auth/login` - Sign in (email, password)
- GET `/api/auth/me` - Get current user with communities and vendor profile
- GET `/api/communities` - List all communities
- POST `/api/user/communities` - Save user community selections
- PUT `/api/user/type` - Set seeker/vendor type
- GET/PUT `/api/user/profile` - User profile
- POST/PUT/GET `/api/vendor/profile` - Vendor profile CRUD
- POST `/api/upload` - File upload (photo/video, 50MB limit)
- GET `/api/search` - Vendor search with filters, geo, pagination
- POST `/api/confirm-community` - Community confirmation voting
- GET `/api/vendors/:id` - Vendor detail with confirmations
- POST `/api/stripe/checkout` - Create Stripe subscription checkout
- POST `/api/stripe/promotion` - Create promotion one-time payment checkout
- POST `/api/stripe/portal` - Create Stripe billing portal session
- POST `/api/stripe/webhook` - Stripe webhook handler
- GET `/api/vendor/dashboard` - Vendor dashboard data (ROI, analytics, promotions, invoices)
- GET `/api/vendor/analytics` - Vendor analytics data (views, community traffic)
- POST `/api/ai/chat` - AI chat with streaming (SSE), function calling for vendor search
- POST `/api/ai/feedback` - Thumbs up/down feedback on AI messages
- POST `/api/ai/transcribe` - Voice-to-text transcription via OpenAI Whisper (multipart audio upload)
- GET `/api/events` - List upcoming events
- GET `/api/events/:id` - Event detail with attendee count and user's attendee record
- PATCH `/api/events/:id` - Update event (owner only)
- DELETE `/api/events/:id` - Delete event (owner only)
- GET `/api/events/mine` - Organizer's events list
- GET `/api/events/my-tickets` - User's tickets/RSVPs
- POST `/api/events/:id/rsvp` - RSVP for free events
- POST `/api/events/:id/purchase` - Buy ticket for paid events (8% platform fee, legacy direct)
- POST `/api/events/:id/create-checkout` - Create Stripe checkout session for paid event ticket
- POST `/api/events/:id/confirm-payment` - Confirm Stripe payment, create attendee record, send email
- GET `/api/events/:id/attendees` - Attendee list (owner only)
- POST `/api/events/:id/checkin` - Mark attendee checked in (owner only)
- POST `/api/events/:id/cancel-rsvp` - Cancel attendance/request refund

## App Structure

### Routes
- `/` - Index redirect (checks auth + onboarding state)
- `/welcome` - Animated welcome screen with sign up/login
- `/auth/register` - Registration form
- `/auth/login` - Login form
- `/onboarding` - 4-step: country of origin, community selection, languages, role + interests
- `/profile/edit` - Edit profile (name, country, communities, languages, interests)
- `/vendor/setup` - Vendor business profile form
- `/(tabs)/` - Main tab navigation (Home, Explore, Community, Inbox, Profile) — Saved accessible from Profile menu
- `/(tabs)/messages` - Inbox with Messages/Activity segments (DMs with unread dots, community notifications)
- `/dm/[id]` - DM chat thread (real-time polling every 3s)
- `/vendor/[id]` - Vendor profile detail with Message button
- `/vendor/dashboard` - Vendor dashboard (analytics, subscriptions, boosts)
- `/vendor/pricing` - Subscription plans & pricing (Basic/Pro/Premium, monthly/yearly toggle)
- `/(tabs)/community` - Community Q&A feed (category filters, sort, +Ask modal with image attachment, upvote, bookmark, author reputation badges)
- `/community/[id]` - Question detail (replies with reputation badges, upvote, bookmark, best answer, report, anonymous posting, image display, **follow/unfollow questions**)
- `/booking` - Appointment booking
- `/chat` - VillaGo AI Assistant (real AI with streaming, vendor search, feedback)
- `/referrals` - Referral rewards program
- `/events/create` - Host an event form (subscription gated)
- `/events/[id]` - Event detail (RSVP/Buy Ticket)
- `/events/mine` - Organizer's events list
- `/events/manage/[id]` - Event management (overview/attendees/edit)
- `/events/tickets` - My Tickets (attendee's purchased/RSVP'd tickets)
- `/events/checkout-success` - Payment confirmation with ticket code display

### Key Files
- `shared/schema.ts` - Drizzle ORM schema definitions
- `server/db.ts` - Database connection (pg pool + drizzle)
- `server/storage.ts` - DatabaseStorage class (IStorage interface)
- `server/auth.ts` - JWT + bcrypt helpers, auth middleware
- `server/upload.ts` - Multer config for file uploads
- `server/routes.ts` - All API routes
- `server/stripe.ts` - Stripe integration (checkout, webhooks, portal, promotions, event ticket checkout)
- `server/email.ts` - Email notifications (ticket confirmations via SendGrid or console logging)
- `server/ai-chat.ts` - OpenAI GPT-4o chat with function calling for vendor search
- `lib/store.ts` - AppProvider context (auth state, user data, saved vendors)
- `lib/query-client.ts` - API client (apiRequest, apiUpload, getAuthToken)
- `lib/data.ts` - Mock vendor data (still used for discovery/search)
- `lib/theme.ts` - useTheme hook for dark/light mode
- `constants/colors.ts` - Theme color definitions

### Key Components
- `components/VendorCard.tsx` - Reusable vendor display card
- `components/CategoryGrid.tsx` - Service category grid
- `components/Skeleton.tsx` - Pulse shimmer loading skeletons
- `components/AnimatedList.tsx` - Staggered fade-in list animations
- `components/Toast.tsx` - Slide-in toast notification system
- `components/ErrorBoundary.tsx` - Error boundary with restart

### Features
- Email/password auth with JWT persistence
- Onboarding with DB-backed community selection (1-5, with primary)
- User type selection (seeker/vendor)
- Vendor setup: 3-step multi-step form (Cultural Identity → Business Details → Profession) with progress bar, country of origin selector, dialect input with autocomplete, accordion-based profession categories with sub-specialties, address privacy toggle, photo/video upload
- Home discovery with animated hero, category grid, featured vendors
- **Community Events**: Full event management — browse, RSVP (free with email confirmation), buy tickets (paid via Stripe checkout with 8% platform fee), ticket codes, attendee tracking, My Tickets screen
- **Event Detail** (`/events/[id]`): Date/time/location, attendee count, spots remaining, RSVP or Buy Ticket button, ticket code after registration, cancel with refund eligibility
- **Host Event** (`/events/create`): Enhanced form with start/end date-time, venue + full address, 9 category chips, tags, community selector, Free/Paid toggle with fee breakdown, refund policy, max capacity, contact info
- **My Events** (`/events/mine`): Organizer dashboard listing upcoming/past events with attendee counts, revenue earned
- **Event Management** (`/events/manage/[id]`): 3-tab view — Overview (stats, revenue breakdown with 8% fee), Attendees (list with check-in), Edit (inline form)
- **Event Attendee Preview**: Stacked avatar circles showing first 5 attendees on event detail pages
- **Community Events feed**: Horizontal scrollable event cards on home screen (date badge, location, price/free badge) navigating to detail
- **Explore page (unified)**: Single continuous view — horizontal category chips (Health, Legal, Home, etc. with colored icons, toggleable), filter chips (Country, Service, Near me, Video, Newcomer), results count + sort/view controls, then all professionals in a scrollable list. No separate discovery vs search modes — everything flows as one page. Category chips filter the list directly (tap to activate, tap again to deselect). Default sort is Highest Rated.
- Search with API-backed filtering, infinite scroll, community/service dropdowns, sort options, has-video & newcomer-friendly toggles, responsive multi-column layout
- **Swipe discovery mode**: Toggle between list view and swipe/Tinder-style discovery cards on search screen. Cards support PanResponder drag with SAVE/SKIP indicators, action buttons (skip, view, save)
- **Verified professional badges**: check-decagram icon (secondary blue) on vendor search cards and swipe cards for isVerified=true vendors
- **Language/dialect display**: Globe icon + language tags on search cards, dialect shown inline (e.g. "Yoruba · Lagos dialect")
- Community confirmations: users confirm vendors serve their community (confirmation counts displayed on cards)
- **In-app Direct Messaging**: DM conversations list (Messages tab) with **conversation labels** (New Lead, Vendor, Inactive) + real-time thread view with 3s polling. Create conversations from vendor search cards (Message button) or vendor profile (Message button). DM creation auto-tracks vendor leads.
- Vendor profiles with real API data, community confirmation voting, WhatsApp contact, functional Message button
- Subscription tiers (basic/pro/premium) affecting search ranking
- Vendor Dashboard with ROI, visibility score, quick wins, analytics charts, community traffic, **Leads Pipeline tab** (tracks profile views, bookings, messages as leads), **Actionable Insights** (contextual tips under metrics)
- **Vendor Announcements**: Image URL + CTA buttons (Book Now, Learn More, Contact) in announcement creation; CTA text rendered on home feed cards
- Stripe integration: subscription checkout (Pro $49/mo, Premium $99/mo), promotion boosts, billing portal, webhook handler
- Promotion boosts: Search Boost ($19), Community Spotlight ($29/wk), Newcomer Priority ($39/wk), Review Accelerator ($9)
- Profile view tracking and analytics (30-day views by day, community traffic breakdown)
- Appointment booking with date/time selection
- **AI-powered features**:
  - AI chat assistant powered by GPT-4o with vendor search via function calling, streaming responses, conversation persistence, thumbs up/down feedback, and voice input (mic → Whisper transcription)
  - AI community answers: "Get instant AI answer first" in Ask Question modal (pre-post), and "Get instant AI answer" on question detail pages — both use `/api/ai/community-answer` endpoint
  - Home search bar routes to AI chat for natural language vendor discovery
  - **AI Personalized Feed** (`/api/ai/feed-insights`): "AI Picks for You" horizontal card carousel on home feed with personalized recommendations based on user communities, type, and available content
  - **Vendor AI Copilot** (`/api/ai/vendor-copilot`): AI Draft button for announcements (auto-fills title/body/type), AI Profile Tips (Get Tips button generates actionable advice with priority levels)
  - **Smart Post-Action Recommendations** (`/api/ai/recommendations`): Context-aware vendor suggestions after event RSVP, displayed as recommendation cards
  - **AI Thread Summaries** (`/api/ai/thread-summary/:questionId`): "Summarize this thread with AI" button on community questions with 2+ replies, generates concise discussion summary
- Saved favorites with toast feedback
- **Referral tracking**: Referral code display, copy/share, stats (joined/earned/pending), referral history list
- Profile page with real user data, communities, logout
- Dark mode support
- 5-tab navigation: Home → Explore → Community → Inbox → Profile (Saved accessible via Profile menu)
- Skeleton loading states on home screen
- Toast notifications throughout

## Development Architecture
- **Port 5000** (webview): Express backend + dev proxy to Metro
- **Port 8081** (console): Metro bundler (Expo dev server)
- In development, Express on port 5000 proxies non-API requests to Metro on 8081
- API requests (/api/*) are handled directly by Express
- WebSocket connections for HMR are proxied through to Metro
- In production, port 5000 serves static Expo build + API
