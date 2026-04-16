# Nestled — Mental Health Peer Support App

## Overview
Nestled is a mental health peer-support and therapist-matching mobile app built with Expo (React Native) and Express backend. Full bilingual Arabic/English support with RTL layout. The name evokes safety, warmth, and the feeling of being held and understood.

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
- **Daily Affirmations**: 384 unique bilingual affirmations rotating daily (full year coverage). Gradient card on home screen with sparkle emoji.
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
- **Content Moderation**: Expanded keyword-based scanning for harassment, doxxing, dangerous advice, self-harm (Arabic + English). `MESSAGE_MAX_LENGTH` / `REFLECTION_MAX_LENGTH` constants exported from lib/moderation.ts. Language-aware crisis banner with helplines.
- **Crisis Banner**: Shows safety resources + crisis helpline when self-harm content detected. Bilingual hotlines.
- **Block & Report**: Long-press messages to block users or report with categorized reasons
- **Quiet Hours**: Configurable notification silence window with bilingual AM/PM display
- **Profile Settings**: Reputation & badges, subscription, quiet hours, language toggle, sign out, delete account
- **Chat**: Enter key sends messages (Shift+Enter for newline on web), tap send arrow button also works. Character counter appears at 750+ characters (limit: 1000).
- **Breathing Exercises**: Standalone `/breathe` screen with 3 techniques (4-7-8, Box, Calm Breathing). Animated expanding circle, countdown timer, haptic feedback. Bilingual. Accessible from home screen quick actions.
- **Avatar Options**: 30 avatar options available (expanded from 10) in profile.
- **Security**: Backend rate limiting (5 req/15min per IP on /api/support), input sanitization, email/category/username validation, `/api/health` endpoint.
- **Username Validation**: 3-30 chars, alphanumeric + Arabic + underscore + spaces only, reserved terms blocked (admin, nestled, therapist, etc.)

## i18n System
- `lib/i18n.ts`: Translation dictionary with `useLanguage()` hook returning `{ language, setLanguage, t, isRTL }`
- `tr(entry, language)`: Null-safe translation helper, falls back to English
- Language key: `@nestled_language` in AsyncStorage
- Storage keys: `@nestled_user`, `@nestled_checkins`, `@nestled_rooms`, `@nestled_messages`, etc.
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
  onboarding.tsx        # Language selection + welcome + username creation (home/nest logo)
  checkin.tsx           # Daily mood check-in (formSheet)
  breathe.tsx           # Guided breathing exercises screen (4-7-8, Box, Calm; animated)
  plans.tsx             # Subscription plans screen (Free/Basic/Premium)
  room/[id].tsx         # Chat room screen with reactions, helpful tags, Enter-to-send, char counter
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
  affirmations.ts       # 384 unique bilingual daily affirmations (full year)
  moderation.ts         # Content moderation (keyword scanning, crisis banner)
  storage.ts            # AsyncStorage helpers (STREAK, REPUTATION, MESSAGES keys)
  query-client.ts       # React Query client

constants/
  colors.ts             # Theme colors (warm peach/rose/sage palette — NO dark navy)
```

## Theme Colors (Professional Rose Palette)
- **Primary**: #B85C6E (deep warm rose — brand color)
- **Background**: #FFFFFF (pure white)
- **Surface**: #FFFFFF (white)
- **SurfaceElevated**: #FDF6F7 (very faint rose for section backgrounds)
- **Accent**: #D4784A (warm terracotta)
- **Secondary**: #6B9467 (muted sage green)
- **Sky**: #6B90A8 (soft teal blue)
- **Text**: #1A1010 / #6B5757 / #A89090 (dark, secondary, tertiary)
- **Cards**: White background with shadow elevation (shadowOpacity: 0.07, shadowRadius: 8)
- **Headers**: Solid brand color #B85C6E (home, profile) — no heavy gradients
- **CTA Buttons**: Solid brand color, no gradient
- **Mood colors**: calm=#6B9467, hopeful=#8AB587, anxious=#C8A84E, overwhelmed=#C87A4E, lonely=#7A90B0, sad=#8878B8, angry=#C04040

## Design System (Professional)
- **Header style**: Solid brand color (#B85C6E) panels on ALL screens — home, rooms, notifications, profile, plans, room chat
- **Home header**: Brand mark (32x32 logo icon) + "Nestled" wordmark on left, streak pill + avatar on right; greeting below
- **Check-in sheet**: Custom header row with logo mark + "Nestled" in rose text + close button (formSheet presentation)
- **Onboarding**: Solid brand color hero (top panel), white body with feature list, clean CTA
- **Cards**: White background + subtle shadows (elevation 2-6) instead of border-only
- **Tab bar**: Brand color active tint, clean icons
- **Typography**: Inter font family — Inter_700Bold for headings, Inter_400Regular for body
- **Icons**: Ionicons throughout — consistent style

## Branding
- **Name**: Nestled — means feeling safe, held, and at home
- **Logo**: N Mark — bold "N" lettermark with a bowl/cradle curve beneath; white on rose (#B85C6E); professional lettermark similar to Netflix/Airbnb approach
- **Logo file**: assets/images/icon-final-Nmark.png → copied to icon.png, splash-icon.png, favicon.png
- **Logo displayed in**: Onboarding hero, onboarding username step, home screen header, check-in sheet header
- **App Icon**: assets/images/icon.png — N Mark logo
- **Splash**: Brand color #B85C6E background with N Mark icon
- **Tagline**: EN: "A safe place to feel held and understood" / AR: "مكان آمن لتشعر بالدعم والفهم"
- **Tone**: Safe, warm, professional — inspired by Booking.com, Instagram, Airbnb design language
- **Bundle ID**: com.nestled.app

## Workflows
- `Start Backend`: `npm run server:dev` (Express on port 5000)
- `Start Frontend`: `npm run expo:dev` (Expo on port 8081)
