# ARMAAN — Product Requirements Document

## Overview
ARMAAN is a behavioral accountability mobile app (React Native / Expo) — a behavioral operating system designed to close the gap between who a person says they want to be and who they actually are every day. Tagline: "The only app that refuses to let you stay the same."

## Architecture
- **Frontend**: React Native / Expo SDK 54, expo-router v6 (file-based routing)
- **Backend**: FastAPI (Python), MongoDB
- **AI**: Claude Sonnet 4.5 via Emergent Universal Key (emergentintegrations library)
- **Storage**: @react-native-async-storage/async-storage for local state

## User Persona
**The Ambitious Drifter** — high ambition, inconsistent follow-through. Indian college students, Gen Z, ages 16-24. Primary launch target.
Three archetypes: The Student, The Founder, The Life-Rut Person.

## Core Design System
- Background: #FAF8FF, Violet: #A78BFA, Blue: #7DD3FC, Coral: #FCA5A5
- Fonts: Plus Jakarta Sans (headings), Inter (body), Space Mono (timers/scores ONLY)
- Execute Mode: #0F0F1A dark background with coral glow SVG timer
- Agency Score: 0-100, starts at 50, color shifts by range

## What's Been Implemented (March 2026)

### Backend (server.py) — Full Implementation
- User management (anonymous init, update, profile)
- AI endpoints: deadline audit, mission plan generation, journal summary, future simulation (all via Claude Sonnet 4.5)
- Goal CRUD (free tier: 2 active goals max)
- Task CRUD with completion logic
- Plan save (tasks + anomalies + accountability setup)
- Journal entries (free tier: 8/month) with AI summary/mood tags/image prompts
- Debrief submission
- Agency Score (get/update, clamped 0-100)
- Wellness exercises API (15 exercises, unlock logic by session count)
- Profile endpoint (full history)

### Frontend Screens
1. **Onboarding** (`app/onboarding.tsx`) — 4-step flow: splash, goal entry, belief system, contact, notification time
2. **Mission Tab** (`app/(tabs)/index.tsx`) — typewriter animation, goal entry, AI deadline audit, active goal with Agency Score ring
3. **Execute Mode** (`app/(tabs)/execute.tsx`) — full dark screen, SVG countdown timer, back interception, pause/skip/done
4. **Journal** (`app/(tabs)/journal.tsx`) — mic/text input, AI summary + mood tags + image prompt, Wispr Flow tip
5. **Story** (`app/(tabs)/story.tsx`) — 2-column grid, 8 slots, journal detail modal
6. **Wellness** (`app/(tabs)/wellness.tsx`) — 6 categories, exercise cards, locked/unlocked states, session tracking
7. **Wellness Gate** (`app/wellness-gate.tsx`) — Box breathing animation, 5-4-3-2-1 grounding, intention setting; UNLOCKED reveal
8. **Mission Plan** (`app/mission-plan.tsx`) — Staggered card reveal, anomaly radar, task breakdown, accountability setup
9. **Ignition** (`app/ignition.tsx`) — Cinematic dark-screen text reveal, EXECUTE flash, auto-advance
10. **Debrief** (`app/debrief.tsx`) — 4 sequential questions, vague response nudge, proof upload
11. **Profile** (`app/profile.tsx`) — Agency Score large view, expandable goals list, tasks, anomalies

### Context & Utils
- AppContext: userId, agencyScore, activeGoal, isTimerRunning, currentTask
- api.ts: all API calls with x-user-id header
- storage.ts: AsyncStorage helpers (userId, onboarded, belief, notification time)
- theme.ts: full design system (colors, fonts, spacing, gradients)

## Agency Score Logic
- +5: task completed
- +7: task completed ahead of schedule  
- +2: debrief 20+ words
- +3: journal honest response after miss (TBD — manual for now)
- -8/day: silence for 3+ days (not yet automated)

## Free Tier Limits (Enforced)
- 2 active goals max
- 8 journal entries/month
- 2 future simulations/month (UI state, not yet enforced server-side)
- 1 accountability contact

## Mocked Features
- WhatsApp message sending (shows preview card with "will send automatically" label)
- Voice-to-text recording (redirects to text input)
- Push notifications (time preference stored but not wired)

## Prioritized Backlog

### P0 (Critical — next session)
- [ ] Fix "Too many screens" expo-router warning
- [ ] Onboarding chatbot flow (multi-turn conversational goal setup)  
- [ ] Future simulation monthly limit enforcement (server-side)
- [ ] Agency score silence penalty automation (cron/scheduler)

### P1 (Important)
- [ ] Google Auth integration (optional, after plan is generated)
- [ ] Push notifications via expo-notifications
- [ ] Twilio WhatsApp integration for accountability messages
- [ ] Night journal push notification at user's set time
- [ ] Voice recording in journal (expo-av)

### P2 (Nice to have)
- [ ] LinkedIn post generator from weekly journal
- [ ] Memory Capsule (weekly audio montage)
- [ ] Chapter Seal (monthly archive)
- [ ] AI Call feature (future self voice bot)
- [ ] Wispr Flow referral tracking
- [ ] Therapist referral integration

## Navigation Flow
New User: Onboarding (4 steps) → Wellness Gate → Mission Plan → Ignition → Execute Tab
Returning: Index → Mission Tab (active goal view) → Execute Tab
Profile: Always via avatar top-right (never in bottom nav)

## Next Tasks (Immediate)
1. Run testing agent to catch and fix issues
2. Fix any blocking bugs found
3. Implement Google Auth (optional login post-plan)
4. Add push notification scheduling
