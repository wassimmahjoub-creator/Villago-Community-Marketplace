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

### Polish Components
- `components/Skeleton.tsx` - Pulse shimmer loading skeletons (VendorCardSkeleton, CompactCardSkeleton)
- `components/AnimatedList.tsx` - Staggered fade-in list animations (AnimatedListItem)
- `components/Toast.tsx` - Slide-in toast notification system (ToastProvider, useToast)

### Features
- Onboarding with community selection
- Home discovery with animated hero, category grid, featured vendors
- Search with filters, match scoring, and staggered list animations
- Vendor profiles with reviews and cultural tags
- Appointment booking with date/time selection and confirmation toast
- AI chat assistant with vendor recommendations
- Saved favorites with toast feedback
- Referral rewards system with copy-to-clipboard toast
- Dark mode support
- 5-tab navigation with liquid glass support on iOS 26+
- Skeleton loading states on home screen
- Toast notifications for save, booking, and referral actions
