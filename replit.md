# Konekt - Community Marketplace App

## Overview
Konekt is a mobile-first community marketplace app that connects diaspora communities with trusted professionals who understand their culture, language, and background.

## Tech Stack
- **Frontend**: Expo React Native with Expo Router (file-based routing)
- **Backend**: Express.js (port 5000) for API and landing page
- **Database**: PostgreSQL with Drizzle ORM
- **Auth**: JWT (bcryptjs + jsonwebtoken), stored in AsyncStorage
- **State Management**: React Context (AppProvider) with AsyncStorage persistence
- **UI**: React Native StyleSheet, expo-linear-gradient, expo-image

## Brand Colors
- Primary: Teal #0D9488
- Secondary: Coral #F97316
- Accent: Purple #8B5CF6
- Success: Green #22C55E

## Database Schema
- `users`: id (uuid), email, name, password_hash, type (seeker/vendor), avatar_url, is_onboarded, created_at
- `communities`: id, name, type (nationality/language/identity/life_stage), color, icon
- `user_communities`: user_id, community_id, is_primary (composite PK)
- `vendor_profiles`: user_id (FK/PK), business_name, services[], languages[], location fields, phone, whatsapp, photo_url, video_url, is_active, created_at

## Auth Flow
1. Unauthenticated -> `/welcome` (animated logo, sign up/login buttons)
2. `/auth/register` or `/auth/login` -> JWT token stored
3. Authenticated but not onboarded -> `/onboarding` (2 steps: community selection, user type)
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

## App Structure

### Routes
- `/` - Index redirect (checks auth + onboarding state)
- `/welcome` - Animated welcome screen with sign up/login
- `/auth/register` - Registration form
- `/auth/login` - Login form
- `/onboarding` - 2-step: community selection + user type
- `/vendor/setup` - Vendor business profile form
- `/(tabs)/` - Main tab navigation (Explore, Search, Saved, Messages, Profile)
- `/vendor/[id]` - Vendor profile detail
- `/booking` - Appointment booking
- `/chat` - Konekt AI Assistant
- `/referrals` - Referral rewards program

### Key Files
- `shared/schema.ts` - Drizzle ORM schema definitions
- `server/db.ts` - Database connection (pg pool + drizzle)
- `server/storage.ts` - DatabaseStorage class (IStorage interface)
- `server/auth.ts` - JWT + bcrypt helpers, auth middleware
- `server/upload.ts` - Multer config for file uploads
- `server/routes.ts` - All API routes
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
- Vendor setup with photo/video upload, services/languages chips, location
- Home discovery with animated hero, category grid, featured vendors
- Search with API-backed filtering, infinite scroll, community/service dropdowns, sort options, has-video & newcomer-friendly toggles, responsive multi-column layout
- Community confirmations: users confirm vendors serve their community (confirmation counts displayed on cards)
- Vendor profiles with real API data, community confirmation voting, WhatsApp contact
- Subscription tiers (basic/pro/premium) affecting search ranking
- Appointment booking with date/time selection
- AI chat assistant with vendor recommendations
- Saved favorites with toast feedback
- Referral rewards system
- Profile page with real user data, communities, logout
- Dark mode support
- 5-tab navigation (classic Tabs, safe across all platforms)
- Skeleton loading states on home screen
- Toast notifications throughout

## Development Architecture
- **Port 5000** (webview): Express backend + dev proxy to Metro
- **Port 8081** (console): Metro bundler (Expo dev server)
- In development, Express on port 5000 proxies non-API requests to Metro on 8081
- API requests (/api/*) are handled directly by Express
- WebSocket connections for HMR are proxied through to Metro
- In production, port 5000 serves static Expo build + API
