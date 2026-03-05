# Sukoon - Mental Health Peer Support App

## Overview
Sukoon is a mental health peer-support and therapist-matching mobile app built with Expo (React Native) and Express backend. "Sukoon" means peace/comfort in Arabic.

## Architecture
- **Frontend**: Expo Router (file-based routing), React Native, TypeScript
- **Backend**: Express + TypeScript on port 5000
- **State**: AsyncStorage for local persistence, React Context for shared state
- **Styling**: React Native StyleSheet with Inter font family

## Key Features
- **Anonymous Accounts**: Username-only registration, no personal info required
- **Daily Mood Check-ins**: 7 moods (Calm, Hopeful, Anxious, Overwhelmed, Lonely, Sad, Angry) with topic, intensity (1-3), and optional reflection
- **Support Rooms**: 8 group chat rooms by category (Anxiety, Work Stress, Marriage & Relationships, Loneliness, Family Issues, University Stress, Bullying, Grief)
- **Consent Forms**: Comprehensive terms & conditions before joining rooms AND before therapist messaging — covering privacy, confidentiality, accountability, no personal info sharing, liability release
- **Support Threads**: 48-hour TTL peer support threads (72h for Premium), created after distressed mood check-ins
- **Async Therapist Messaging**: Users write a message to a therapist who responds at their convenience (not real-time waiting). Gated by subscription tier.
- **Subscription Plans**: Free ($0), Basic ($9/mo, 3 therapist messages), Premium ($20/mo, unlimited therapist messages + priority matching + extended threads)
- **Content Moderation**: Keyword-based scanning for harassment, doxxing, dangerous advice, self-harm (Arabic + English)
- **Crisis Banner**: Shows safety resources + crisis helpline when self-harm content detected
- **Block & Report**: Long-press messages to block users or report with categorized reasons
- **Notifications**: In-app notification feed with daily caps (MAX_NOTIFICATIONS_PER_DAY=2)
- **Quiet Hours**: Configurable notification silence window (e.g., 10 PM - 7 AM)
- **Room Preferences**: Filter rooms by mixed/women/men
- **Bilingual**: Arabic/English support with labelAr fields on moods, topics, categories
- **Profile Settings**: Subscription plan display, language, room preference, quiet hours, notification toggles, sign out, delete account
- **Data Minimization**: Account deletion clears all user data

## Subscription Tiers
- **Free**: Group rooms, daily check-ins, community peer support, content moderation
- **Basic ($9/mo)**: Everything in Free + 3 therapist messages/month + 48h support threads + priority community support
- **Premium ($20/mo)**: Everything in Basic + unlimited therapist messages + priority therapist matching + 72h support threads + detailed mood analytics

## Constants
- SUPPORT_THREAD_TTL_HOURS = 48
- PREMIUM_THREAD_TTL_HOURS = 72
- MAX_NOTIFICATIONS_PER_DAY = 2
- DEFAULT_CHECKIN_HOUR = 21 (9 PM)
- THERAPIST_MESSAGE_LIMITS = { free: 0, basic: 3, premium: unlimited }

## File Structure
```
app/
  _layout.tsx           # Root layout with providers
  onboarding.tsx        # Welcome + username creation
  checkin.tsx           # Daily mood check-in (formSheet)
  plans.tsx             # Subscription plans screen (Free/Basic/Premium)
  room/[id].tsx         # Chat room screen (group, support_thread, private)
  (tabs)/
    _layout.tsx         # Tab bar (Home, Rooms, Alerts, Profile)
    index.tsx           # Home - check-in CTA + plan banner + therapist messaging + support threads
    rooms.tsx           # Browse support rooms with consent gate
    notifications.tsx   # Notification feed with mark all read
    profile.tsx         # Settings: subscription, quiet hours, room pref, language, account

components/
  CheckInCard.tsx       # Check-in history card with mood badge + intensity dots
  ConsentSheet.tsx      # Comprehensive consent form (room variant + therapist variant)
  CrisisBanner.tsx      # Safety notice banner with crisis helpline
  MessageBubble.tsx     # Chat message bubble (own/other/system)
  MoodSelector.tsx      # 7-mood selection grid with icons
  RoomCard.tsx          # Room category card with member/active count
  ErrorBoundary.tsx     # Error boundary wrapper
  ErrorFallback.tsx     # Error fallback UI

contexts/
  AppContext.tsx         # Main app state (user, checkins, rooms, messages, notifications, blocks, reports, therapist queue, support requests, subscriptions)

lib/
  types.ts              # TypeScript types, constants, subscription plans, room categories, moods, topics
  moderation.ts         # Content moderation (keyword scanning, crisis banner)
  storage.ts            # AsyncStorage helpers
  query-client.ts       # React Query client

constants/
  colors.ts             # Theme colors (calming teal palette + mood colors)
```

## Theme Colors
- Primary: #2A7C6F (calming teal)
- Accent: #E07A5F (warm coral)
- Background: #FAFAF7 (warm off-white)
- Surface: #FFFFFF
- Mood colors: calm=#4CAF7D, hopeful=#7BC67E, anxious=#F5C842, overwhelmed=#F5A623, lonely=#9BB8D3, sad=#8B8FC7, angry=#E05757

## Workflows
- `Start Backend`: `npm run server:dev` (Express on port 5000)
- `Start Frontend`: `npm run expo:dev` (Expo on port 8081)
