# Nestled — Mental Health Peer Support App

## Overview
Nestled is a mental health peer-support and therapist-matching mobile app built with Expo (React Native) and Express backend. Full bilingual Arabic/English support with RTL layout. The name evokes safety, warmth, and the feeling of being held and understood.

## Architecture
- **Frontend**: Expo Router (file-based routing), React Native, TypeScript
- **Backend**: Express + TypeScript on port 5000
- **State**: AsyncStorage for local persistence, React Context for shared state
- **Styling**: React Native StyleSheet with Inter font family; dynamic theming via `useColors()` hook
- **i18n**: Custom `lib/i18n.ts` with `useLanguage()` hook, `tr()` helper, RTL detection
- **Theme**: `ThemeContext` + `useColors()` — light/dark mode, persisted to `@nestled_theme`

## Key Features
- **Anonymous Accounts**: Username-only registration, no personal info required
- **Bilingual (Arabic/English)**: Full i18n system with RTL support — all screens, components, notifications translated. Language selectable at onboarding and toggleable in profile.
- **Dark Mode**: Full dark/light mode toggle in Profile. `ThemeContext` + `useColors()` hook drives all colors dynamically. All screens and components use dynamic colors.
- **Daily Mood Check-ins**: 7 moods with face emojis (Calm😌, Hopeful😊, Anxious😰, Overwhelmed😖, Lonely😔, Sad😢, Angry😡) with topic, intensity (1-3), and optional reflection
- **Mood-Triggered Suggestions**: After distressed mood check-in (anxious, overwhelmed, sad, lonely, angry), a suggestion modal appears on home screen recommending Breathe, Meditate, or Journal activities.
- **Streak System**: Daily check-in streaks tracked. Milestone notifications at 3, 7, 14, 30, 60, 100 days. Flame icon display on home screen.
- **Streak Reminder Notifications**: Scheduled daily at 8 PM if user hasn't checked in. Auto-cancelled when user checks in. Managed in `lib/notifications.ts`.
- **Daily Affirmations**: 384 unique bilingual affirmations rotating daily. Gradient card on home screen.
- **Weekly Mood Tracking**: Last 7 check-ins with emoji + colored dot + 3-letter day name. Weekly insight summary (weeklyInsight) shown below mood strip.
- **Monthly Mood Tracking**: Calendar grid showing emoji for each day of the month, via modal.
- **Private Journal**: Full journal tab with search, mood filter, rich entry editor modal. CRUD operations (add/update/delete). Persisted to `@nestled_journal`. Uses `makeStyles(Colors)` for full dark mode.
- **Guided Meditations**: Dedicated meditate screen with 5 sessions (Morning Calm, Anxiety Relief, Sleep, Gratitude, Strength). Timer-based with animated progress ring. Bilingual step-by-step instructions. Persisted session history.
- **Safety Plan Builder**: Crisis contacts, grounding techniques, and reasons to stay alive. Saved to `@nestled_safety_plan`. Accessible from Profile screen.
- **Breathing Exercises**: Standalone `/breathe` screen with 3 techniques (4-7-8, Box, Calm Breathing). Animated expanding circle, haptic feedback.
- **Emoji Reactions**: 4 reaction emojis (❤️🤲🤗💪) on messages with counts.
- **Support Rooms**: 8 group chat rooms by category with consent gate.
- **Consent Forms**: Comprehensive terms before joining rooms AND before therapist messaging.
- **Support Threads**: 48-hour TTL peer support threads (72h for Premium).
- **Async Therapist Messaging**: Subscription-gated. Dr. Amina responds 8-15s async.
- **Subscription Plans**: Free ($0), Basic ($9/mo), Premium ($20/mo)
- **Reputation & Badges**: Listener(3), Supporter(10), Guardian(25), Healer(50)
- **Data Export**: Export all journal + check-in data as JSON from Profile screen (uses expo-sharing; web fallback with Blob download).
- **Block & Report**: Long-press messages to block or report.
- **Quiet Hours**: Configurable notification silence window.
- **Content Moderation**: Expanded keyword scanning for crisis content. Crisis banner with bilingual hotlines.

## Dark Mode Pattern
All screens and components follow this pattern:
1. `import StaticColors from '@/constants/colors'` + `import { useColors } from '@/hooks/useColors'`
2. `const Colors = StaticColors;` at module level (for StyleSheet.create)
3. `const Colors = useColors();` inside component function (shadows module-level for dynamic JSX)
4. Main screen containers use `{ backgroundColor: Colors.background }` as inline style override
- New screens (journal, meditate, safety-plan) use `makeStyles(Colors, isDark)` pattern instead

## File Structure
```
app/
  _layout.tsx           # Root layout with providers (ThemeContext, AppContext, QueryClient)
  onboarding.tsx        # Language selection + welcome + username creation
  checkin.tsx           # Daily mood check-in (formSheet)
  breathe.tsx           # Guided breathing (4-7-8, Box, Calm; animated)
  meditate.tsx          # Guided meditation sessions with progress ring timer
  plans.tsx             # Subscription plans (Free/Basic/Premium)
  safety-plan.tsx       # Safety plan builder (crisis contacts, grounding, reasons)
  room/[id].tsx         # Chat room with reactions, helpful tags, Enter-to-send
  (tabs)/
    _layout.tsx         # Tab bar (Home, Rooms, Journal, Alerts, Profile)
    index.tsx           # Home — streak, affirmation, check-in CTA, quick actions, weekly mood, mood suggestion modal
    rooms.tsx           # Browse support rooms with consent gate
    journal.tsx         # Private journal with search/mood filter/editor modal
    notifications.tsx   # Notification feed
    profile.tsx         # Settings: dark mode, reputation, subscription, language, data export, safety plan link

components/
  CheckInCard.tsx       # Check-in history card
  ConsentSheet.tsx      # Consent form (room + therapist variants)
  CrisisBanner.tsx      # Safety notice banner with crisis helpline
  MessageBubble.tsx     # Chat bubble with reactions + helpful button + badge
  MoodSelector.tsx      # 7-mood selection grid
  RoomCard.tsx          # Room card with RTL-aware layout
  NMark.tsx             # N lettermark logo component
  ErrorBoundary.tsx     # Error boundary wrapper

contexts/
  AppContext.tsx         # Main app state: checkins, rooms, messages, journal, safety plan, streak, pendingSuggestion
  ThemeContext.tsx       # Dark/light theme + toggleTheme + isDark

lib/
  types.ts              # Types, constants, MEDITATION_SESSIONS, DISTRESSED_MOODS, plans, moods, badges
  i18n.ts               # Translation dictionary + useLanguage hook
  affirmations.ts       # 384 bilingual daily affirmations
  moderation.ts         # Content moderation (keyword scanning)
  storage.ts            # AsyncStorage helpers — KEYS includes JOURNAL, SAFETY_PLAN, THEME
  notifications.ts      # Streak reminder scheduling (scheduleStreakReminderIfNeeded)
  query-client.ts       # React Query client

hooks/
  useColors.ts          # Returns theme-aware color set from ThemeContext

constants/
  colors.ts             # Light + dark color palettes (LIGHT/DARK variants)
```

## Theme / Colors
- **Primary**: #B85C6E (deep warm rose)
- **Background**: #FFFFFF light / #0F1A2E dark
- **Surface**: white light / #1A2A40 dark
- **Text**: #1A1010 light / #E8D5D8 dark
- Dynamic via `useColors()` — all screens respond to `ThemeContext.isDark`

## Workflows
- `Start Backend`: `npm run server:dev` (Express on port 5000)
- `Start Frontend`: `npm run expo:dev` (Expo on port 8081)
