# Noor (نور) - Mental Health Peer Support App

## Overview
Noor (نور — meaning "Light" in Arabic) is a mental health peer-support and therapist-matching mobile app built with Expo (React Native) and Express backend. Full bilingual Arabic/English support with RTL layout. The name and branding evoke hope, warmth, and light.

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
- **Daily Affirmations**: 30+ bilingual affirmations rotating daily. Gradient card on home screen with sparkle emoji.
- **Weekly Mood Tracking**: Shows last 7 check-ins with emoji + colored dot + 3-letter day name (Mon, Tue, etc.)
- **Monthly Mood Tracking**: Calendar grid showing emoji for each day of the month, accessible via modal from weekly view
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
- **Chat**: Enter key sends messages (Shift+Enter for newline on web), tap send arrow button also works

## i18n System
- `lib/i18n.ts`: Translation dictionary with `useLanguage()` hook returning `{ language, setLanguage, t, isRTL }`
- `tr(entry, language)`: Null-safe translation helper, falls back to English
- Language key: `@noor_language` in AsyncStorage
- Storage keys: `@noor_user`, `@noor_checkins`, `@noor_rooms`, `@noor_messages`, etc.
- RTL: `isRTL` from `useLanguage()` — applies textAlign, flexDirection, arrow/chevron icon flipping
- Onboarding: Integrated language toggle pill on welcome screen (EN / عربي)
- Profile: Language toggle button (English / العربية)
- NativeTabLayout labels translated
- Notifications in AppContext use `user.language` for bilingual content
- `formatHour()` supports Arabic AM/PM (ص/م)
- Section titles use emojis: ⚡ Quick Actions, 📊 Weekly Mood, 📅 Monthly Mood, ✨ Daily Affirmation, etc.

## File Structure
```
app/
  _layout.tsx           # Root layout with providers
  onboarding.tsx        # Language selection + welcome + username creation (sun logo)
  checkin.tsx           # Daily mood check-in (formSheet)
  plans.tsx             # Subscription plans screen (Free/Basic/Premium)
  room/[id].tsx         # Chat room screen with reactions, helpful tags, Enter-to-send
  (tabs)/
    _layout.tsx         # Tab bar (Home, Rooms, Alerts, Profile) — bilingual labels
    index.tsx           # Home - streak, affirmation, check-in CTA, quick actions, weekly+monthly mood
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
  colors.ts             # Theme colors (warm golden/amber/cream/sage palette — NO dark navy)
```

## Theme Colors (Bright & Hopeful)
- Primary: #E8A84C (warm golden amber)
- Warm: #F5A623 (bright golden — buttons, CTAs)
- Warm Gradient: #F5C76E → #F0A848 → #E89430 (header gradients)
- Accent: #E8756D (warm coral)
- Secondary: #8BA888 (soft sage green)
- Sky: #5BA3D9 (soft sky blue accent)
- Background: #FFF8F0 (warm cream — brighter than before)
- Surface: #FFFDF9 (warm white)
- NO dark navy — all headers/buttons use warm golden gradients or bright amber
- Mood colors: calm=#8BA888, hopeful=#A3BDA0, anxious=#D4B85E, overwhelmed=#D4915E, lonely=#8BA0B8, sad=#9B8FC7, angry=#C95F5F
- Design: Hopeful, bright, warm aesthetic. Sun (☀️) logo. Golden header gradients. Amber buttons. Cream backgrounds. Emojis throughout UI.

## Branding
- **Name**: Noor (نور) — "Light" in Arabic
- **Logo**: Sun icon (Ionicons `sunny`) in golden/white
- **Tagline**: EN: "Your light towards healing and hope" / AR: "نورك نحو الشفاء والأمل"
- **Tone**: Hopeful, warm, bright — intentionally avoids dark/depressive colors

## Workflows
- `Start Backend`: `npm run server:dev` (Express on port 5000)
- `Start Frontend`: `npm run expo:dev` (Expo on port 8081)
