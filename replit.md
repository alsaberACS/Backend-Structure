# Sukoon - Mental Health Peer Support App

## Overview
Sukoon is a mental health peer-support and therapist-matching mobile app built with Expo (React Native) and Express backend. "Sukoon" means peace/comfort in Arabic. Full bilingual Arabic/English support with RTL layout.

## Architecture
- **Frontend**: Expo Router (file-based routing), React Native, TypeScript
- **Backend**: Express + TypeScript on port 5000
- **State**: AsyncStorage for local persistence, React Context for shared state
- **Styling**: React Native StyleSheet with Inter font family
- **i18n**: Custom `lib/i18n.ts` with `useLanguage()` hook, `tr()` helper, RTL detection

## Key Features
- **Anonymous Accounts**: Username-only registration, no personal info required
- **Bilingual (Arabic/English)**: Full i18n system with RTL support — all screens, components, notifications translated. Language selectable at onboarding and toggleable in profile.
- **Daily Mood Check-ins**: 7 moods with face emojis (Calm😌, Hopeful😊, Anxious😰, Overwhelmed😖, Lonely😔, Sad😢, Angry😡) with topic, intensity (1-3), and optional reflection
- **Streak System**: Daily check-in streaks tracked (currentStreak, longestStreak, lastCheckinDate). Milestone notifications at 3, 7, 14, 30, 60, 100 days. Flame icon display on home screen.
- **Daily Affirmations**: 30+ bilingual affirmations rotating daily. Gradient card on home screen with leaf icon.
- **Emoji Reactions**: 4 reaction emojis (❤️🤲🤗💪) on messages. Tap to react, reactions display with counts. Persisted to AsyncStorage.
- **Support Rooms**: 8 group chat rooms by category (Anxiety, Work Stress, Marriage & Relationships, Loneliness, Family Issues, University Stress, Bullying, Grief)
- **Consent Forms**: Comprehensive terms & conditions before joining rooms AND before therapist messaging
- **Support Threads**: 48-hour TTL peer support threads (72h for Premium), created after distressed mood check-ins
- **Async Therapist Messaging**: Subscription-gated. Dr. Amina responds 8-15s async.
- **Subscription Plans**: Free ($0), Basic ($9/mo, 3 therapist messages), Premium ($20/mo, unlimited)
- **Reputation & Badges**: Helpful tags earn reputation. Badges: Listener(3), Supporter(10), Guardian(25), Healer(50)
- **Engagement Notifications**: After check-in, timed bilingual notifications encourage room participation
- **Content Moderation**: Keyword-based scanning for harassment, doxxing, self-harm (Arabic + English)
- **Crisis Banner**: Shows safety resources + crisis helpline when self-harm content detected
- **Block & Report**: Long-press messages to block users or report with categorized reasons
- **Quiet Hours**: Configurable notification silence window with bilingual AM/PM display
- **Profile Settings**: Reputation & badges, subscription, quiet hours, language toggle, sign out, delete account

## i18n System
- `lib/i18n.ts`: Translation dictionary with `useLanguage()` hook returning `{ language, setLanguage, t, isRTL }`
- `tr(entry, language)`: Null-safe translation helper, falls back to English
- Language persisted on User object (`user.language`)
- RTL: `isRTL` from `useLanguage()` — applies textAlign, flexDirection, arrow/chevron icon flipping
- Onboarding: Integrated language toggle pill on welcome screen (EN / عربي)
- Profile: Language toggle button (English / العربية)
- NativeTabLayout labels translated
- Notifications in AppContext use `user.language` for bilingual content
- `formatHour()` supports Arabic AM/PM (ص/م)

## File Structure
```
app/
  _layout.tsx           # Root layout with providers
  onboarding.tsx        # Language selection + welcome + username creation
  checkin.tsx           # Daily mood check-in (formSheet)
  plans.tsx             # Subscription plans screen (Free/Basic/Premium)
  room/[id].tsx         # Chat room screen with reactions, helpful tags, RTL arrows
  (tabs)/
    _layout.tsx         # Tab bar (Home, Rooms, Alerts, Profile) — bilingual labels
    index.tsx           # Home - streak, affirmation, check-in CTA, quick actions
    rooms.tsx           # Browse support rooms with consent gate
    notifications.tsx   # Notification feed with bilingual timeAgo
    profile.tsx         # Settings: reputation, subscription, language toggle, quiet hours

components/
  CheckInCard.tsx       # Check-in history card with mood emoji badge + intensity dots
  ConsentSheet.tsx      # Consent form (room + therapist variants)
  CrisisBanner.tsx      # Safety notice banner with crisis helpline
  MessageBubble.tsx     # Chat bubble with reactions bar + helpful button + badge display
  MoodSelector.tsx      # 7-mood selection grid with face emojis
  RoomCard.tsx          # Room card with RTL-aware chevrons and layout
  ErrorBoundary.tsx     # Error boundary wrapper
  ErrorFallback.tsx     # Error fallback UI

contexts/
  AppContext.tsx         # Main app state + streak tracking + reaction persistence

lib/
  types.ts              # Types, constants, plans, categories, moods, topics, badges
  i18n.ts               # Translation dictionary + useLanguage hook + tr() helper
  affirmations.ts       # 30+ bilingual daily affirmations
  moderation.ts         # Content moderation (keyword scanning, crisis banner)
  storage.ts            # AsyncStorage helpers (STREAK, REPUTATION, MESSAGES keys)
  query-client.ts       # React Query client

constants/
  colors.ts             # Theme colors (warm amber/cream/sage palette)
```

## Theme Colors (Redesigned)
- Primary: #D4915E (warm amber)
- Accent: #E8756D (warm coral)
- Secondary: #8BA888 (soft sage)
- Navy: #0F1A2E (deep navy — used in gradients, onboarding, headers)
- Background: #F5F0E8 (warm cream)
- Surface: #FEFCF8 (warm white)
- Mood colors: calm=#8BA888, hopeful=#A3BDA0, anxious=#D4B85E, overwhelmed=#D4915E, lonely=#8BA0B8, sad=#9B8FC7, angry=#C95F5F
- Design: Premium warm aesthetic, navy gradient headers, amber accents, sage secondary. Avoids generic teal/mint AI template look.

## Workflows
- `Start Backend`: `npm run server:dev` (Express on port 5000)
- `Start Frontend`: `npm run expo:dev` (Expo on port 8081)
