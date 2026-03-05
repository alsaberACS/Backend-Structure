# Sukoon - Mental Health Peer Support App

## Overview
Sukoon is a mental health peer-support and therapist-matching mobile app built with Expo (React Native) and Express backend. "Sukoon" means peace/comfort in Arabic.

## Architecture
- **Frontend**: Expo Router (file-based routing), React Native, TypeScript
- **Backend**: Express + TypeScript on port 5000
- **State**: AsyncStorage for local persistence, React Context for shared state
- **Styling**: React Native StyleSheet with Inter font family

## Key Features
- **Daily Mood Check-ins**: Track mood (great/good/okay/low/struggling), topic, intensity, reflection
- **Support Rooms**: 8 group chat rooms by category (Anxiety, Work Stress, Marriage, Loneliness, Family, University, Bullying, Grief)
- **Consent Flow**: Users must accept community guidelines before joining rooms
- **In-app Messaging**: Real-time chat with moderation (keyword-based)
- **Content Moderation**: Scans for harassment, doxxing, dangerous advice, self-harm keywords
- **Crisis Banner**: Shows safety resources when self-harm content detected
- **Notifications**: In-app notification feed with read/unread states
- **Therapist Support**: Request private support sessions
- **Profile Settings**: Language (en/ar), room preference (mixed/women/men), notification toggles
- **User Safety**: Block users, report content, anonymous by default

## File Structure
```
app/
  _layout.tsx           # Root layout with providers
  onboarding.tsx        # Welcome + username creation
  checkin.tsx           # Daily mood check-in (formSheet)
  room/[id].tsx         # Chat room screen
  (tabs)/
    _layout.tsx         # Tab bar (Home, Rooms, Alerts, Profile)
    index.tsx           # Home - check-in CTA + history
    rooms.tsx           # Browse support rooms
    notifications.tsx   # Notification feed
    profile.tsx         # Settings & account

components/
  CheckInCard.tsx       # Check-in history card
  ConsentSheet.tsx      # Room consent guidelines
  CrisisBanner.tsx      # Safety notice banner
  MessageBubble.tsx     # Chat message bubble
  MoodSelector.tsx      # Mood selection grid
  RoomCard.tsx          # Room category card
  ErrorBoundary.tsx     # Error boundary wrapper
  ErrorFallback.tsx     # Error fallback UI

contexts/
  AppContext.tsx         # Main app state (user, checkins, rooms, messages, notifications)

lib/
  types.ts              # TypeScript types and constants
  moderation.ts         # Content moderation (keyword scanning)
  storage.ts            # AsyncStorage helpers
  query-client.ts       # React Query client

constants/
  colors.ts             # Theme colors (calming teal/sage palette)
```

## Theme Colors
- Primary: #2A7C6F (calming teal)
- Accent: #E07A5F (warm coral)
- Background: #FAFAF7 (warm off-white)
- Surface: #FFFFFF

## Workflows
- `Start Backend`: `npm run server:dev` (Express on port 5000)
- `Start Frontend`: `npm run expo:dev` (Expo on port 8081)
