# VillaGo - Community Marketplace App

## Overview
VillaGo (villago.io) is a mobile-first community marketplace app designed to connect diaspora communities with trusted professionals who share their cultural background, language, and understanding. The platform aims to empower these communities by providing access to relevant services and fostering a sense of belonging. Key capabilities include a unified explore and search experience, in-app messaging, community events management, and advanced AI-powered features for discovery, assistance, and content generation. The project envisions becoming the go-to platform for diaspora communities seeking culturally aligned professional services and community engagement.

## User Preferences
- I prefer clear, concise, and direct communication.
- Focus on delivering functional code and robust features.
- Prioritize iterative development with frequent, small updates.
- I expect detailed explanations for complex architectural decisions or significant code changes.
- Before implementing major changes or new features, please outline the approach and seek my approval.
- Do not make changes to any files in the `server/config` directory.
- For all database migrations, provide the SQL script first for review.

## System Architecture
The application is built on a mobile-first philosophy using **Expo React Native with Expo Router** for the frontend, ensuring a consistent user experience across devices. The backend is powered by **Express.js (port 5000)**, serving both the API and static content. Data persistence is managed by **PostgreSQL** coupled with **Drizzle ORM** for type-safe database interactions. User authentication utilizes **JWT** with tokens stored in `AsyncStorage` for session management. Global application state is handled via **React Context (AppProvider)**, also persisting data in `AsyncStorage`.

**UI/UX Decisions:**
- **Brand Colors:** A distinct palette featuring Coral (#F08C6A), Blue (#4A90D9), Purple (#8B5CF6), and Green (#22C55E) defines the visual identity.
- **Components:** Reusable UI components like `VendorCard`, `CategoryGrid`, `Skeleton` (for loading states), `AnimatedList` (for staggered animations), and `Toast` notifications ensure a cohesive and dynamic user interface.
- **Dark Mode:** The application supports a dark mode for user preference.
- **Navigation:** A 5-tab navigation structure (Home, Explore, Community, Inbox, Profile) provides intuitive access to core functionalities.

**Technical Implementations & Feature Specifications:**
- **Authentication & Onboarding:** Features a streamlined authentication flow leading into a 3-step onboarding process: Step 1 (Cultural Identity — country, city/region only), Step 2 (Communities — shared CommunitySelector with search-first + tab-based UI, 8 community types, parent/child nesting including language→dialect hierarchy, dialect auto-selection based on country, post-selection privacy controls, skip support), Step 3 (Role & Topics — seeker/vendor role + grouped interest categories with skip support). Languages and dialects are consolidated into the Language community tab (no standalone pickers). Vendor setup involves a separate 3-step form for cultural identity, business details, and profession.
- **Profile Management:** Both seekers and vendors can fully edit their profile (name, country/city of origin, communities with privacy controls including languages/dialects, grouped service interests) via `app/profile/edit.tsx`. Uses shared `CommunitySelector` component (`components/CommunitySelector.tsx`) with search-first UI, horizontal category tabs, structured list rows, persistent bottom selection panel, and post-selection privacy controls (visible/matching-only/hidden per tag). Vendor setup (`app/vendor/setup.tsx`) also uses CommunitySelector. CommunitySelector accepts `userCountry` prop for dialect auto-selection. Includes account deletion with confirmation dialog ("Danger Zone" section). Backend supports `DELETE /api/user/account` with cascade deletion of all associated data.
- **Expanded Community Taxonomy:** ~290 communities across 8 types: cultural, language (96: 42 parent languages + 54 dialects), faith, life_stage, migration, accessibility, identity, intent. Language communities have parent/child hierarchy (e.g., Arabic → Egyptian Arabic, Lebanese Arabic, Darija). Selecting a parent language auto-selects dialect children matching user's country via `COUNTRY_DIALECT_COMMUNITIES` mapping. Communities table supports parent/child relationships (`parentId`). User-community associations include per-tag `visibility` column (visible/matching/hidden). All community UIs use the shared `CommunitySelector` component. Reference data centralized in `lib/data.ts` with `COMMUNITY_GROUPS` (shortLabels for tabs, defaultVisibility per category), `COMMUNITY_SYNONYMS` (search synonym mapping), `VISIBILITY_OPTIONS`, `NATIVE_GREETINGS` map (36+ languages with native script greetings), and `COUNTRY_DIALECT_COMMUNITIES` (country → dialect community ID mapping for auto-selection).
- **Vendor Discovery & Search:** A unified "Explore" page combines discovery and search. It includes horizontal category chips, filter options (country, service, location, video, newcomer-friendly), sorting, and supports both list view and a **swipe/Tinder-style discovery mode**. Verified professionals are highlighted with badges.
- **Community Events:** Comprehensive event management functionality allows users to browse, RSVP for free events, purchase tickets for paid events via Stripe Checkout (8% platform fee), track tickets, and for organizers, to create, manage, and track attendees for their events.
- **In-app Messaging:** Direct messaging features a conversation list with labels (New Lead, Vendor, Inactive) and a real-time chat thread (polling every 3s). Conversations can be initiated from vendor profiles or search results, automatically tracking vendor leads.
- **Vendor Dashboard:** Provides vendors with analytics, ROI tracking, visibility scores, actionable insights, a leads pipeline, and tools for managing subscriptions and promotion boosts.
- **AI-powered Features:**
    - **AI Chat Assistant:** GPT-4o-powered assistant with vendor search via function calling, streaming responses, conversation persistence, feedback mechanisms, and voice input transcription (OpenAI Whisper).
    - **AI Community Answers:** Instant AI answers for community questions before posting and on question detail pages.
    - **AI Personalized Feed:** "AI Picks for You" carousel providing personalized vendor recommendations based on user data.
    - **Vendor AI Copilot:** AI assistance for drafting announcements and generating actionable profile optimization tips.
    - **Smart Post-Action Recommendations:** Context-aware vendor suggestions after user actions like event RSVPs.
    - **AI Thread Summaries:** Summarizes community question threads with multiple replies.
- **Promotions:** Vendors can create various promotion boosts (Search Boost, Community Spotlight, Newcomer Priority, Review Accelerator) to enhance visibility.
- **Referral Program:** Integrated referral tracking with codes, stats, and history.

**Database Schema Highlights:**
- `users`, `communities`, `vendor_profiles` store core user and vendor information.
- `community_confirmations` enables community verification for vendors.
- `subscriptions` and `promotion_campaigns` manage monetization.
- `profile_views` and `saved_vendors` support analytics and user engagement.
- `events` and `invoices` manage event and payment data.

## External Dependencies
- **PostgreSQL:** Primary database for all application data.
- **Stripe:** Payment gateway for subscriptions, promotion boosts, event ticket purchases, and managing billing portals. Integrated with webhooks for real-time updates.
- **OpenAI API (GPT-4o & Whisper):** Powers the AI chat assistant, community answers, personalized feeds, vendor copilot, post-action recommendations, and voice-to-text transcription.
- **SendGrid:** (or console logging for development) For sending email notifications, particularly for event ticket confirmations.
- **AsyncStorage:** Used by React Native for local data persistence (JWT tokens, app state).
- **Multer:** Node.js middleware for handling multipart/form-data, primarily for file uploads (photos, videos).
- **bcryptjs & jsonwebtoken:** For secure password hashing and JWT token generation/verification.
- **expo-linear-gradient & expo-image:** Expo modules for UI enhancements.