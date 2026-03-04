# Konekt - Community Marketplace App

## Overview
Konekt is a mobile-first community marketplace app that connects diaspora communities with trusted professionals who understand their culture, language, and background.

## Tech Stack
- **Frontend**: Expo React Native with Expo Router (file-based routing)
- **Backend**: Express.js (port 5000) for API and landing page
- **State Management**: AsyncStorage for persistence, React Context for shared state
- **UI**: React Native StyleSheet, expo-linear-gradient, expo-image

## Brand Colors
- Primary: Teal #0D9488
- Secondary: Coral #F97316
- Accent: Purple #8B5CF6
- Success: Green #22C55E

## App Structure

### Routes
- `/` - Index redirect (checks onboarding state)
- `/onboarding` - 3-step onboarding flow
- `/(tabs)/` - Main tab navigation (Explore, Search, Saved, Messages, Profile)
- `/vendor/[id]` - Vendor profile detail
- `/booking` - Appointment booking
- `/chat` - Konekt AI Assistant
- `/referrals` - Referral rewards program

### Key Files
- `lib/store.ts` - AppProvider context with AsyncStorage persistence
- `lib/data.ts` - Mock vendor/community data
- `lib/theme.ts` - useTheme hook for dark/light mode
- `constants/colors.ts` - Theme color definitions
- `components/VendorCard.tsx` - Reusable vendor display card
- `components/CategoryGrid.tsx` - Service category grid

### Features
- Onboarding with community selection
- Home discovery with animated hero, category grid, featured vendors
- Search with filters and match scoring
- Vendor profiles with reviews and cultural tags
- Appointment booking with date/time selection
- AI chat assistant with vendor recommendations
- Saved favorites
- Referral rewards system
- Dark mode support
- 5-tab navigation with liquid glass support on iOS 26+
