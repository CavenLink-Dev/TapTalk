## Learned User Preferences

- Prefers direct execution over extended planning when requests are clear ("do it"/continue from current progress).
- Prefers concise, simplified status updates and summaries.
- Often asks to continue from the last completed point without re-explaining prior context.
- Prefers agent edits to be auto-applied and staged immediately without manual review.
- Prefers comprehensive execution once direction is clear, reducing repeated small follow-up prompts.
- When handing work to another AI, prefers visually detailed but code-agnostic plans (specific reference images and UX goals, not prescriptive component or file structure).
- Wants the repo trimmed of non-runtime artifacts (implementation plans, agent PRDs, design iterations) when deletion cannot affect build or run.

## Learned Workspace Facts

- **Agent onboarding:** Skim `production_helper/AGENT_BRIEF.md` once per session (~2 min), then act. For UI work, also skim `production_helper/DESIGN_CHECKLIST.md`. Do not read `cavenlink.md` or `IOS_design_help_template.md` cover-to-cover before coding; use them as lookup only. See `production_helper/README.md`.
- This workspace is an Expo/React Native app that should be run with local native development builds (not Expo Go) unless explicitly requested.
- User testing is primarily on iPhone, with a practical compatibility constraint around Expo SDK 54.
- The app is a disability-support AAC app for kids 8+ through adults; UI should stay calm, friendly, and polished without feeling corporate, overly colorful, or childish.
- AAC symbol mapping should favor varied, phrase-aware choices with candidate pools, diversity rules, and sensible fallbacks rather than reusing generic icons for many words.
- Symbol speech should avoid overlap by letting the current utterance finish before speaking the next pressed symbol.
- exported prototype is integrated via `lib/exported prototype.ts` using `EXPO_PUBLIC_exported prototype_APP_ID` and `EXPO_PUBLIC_exported prototype_API_KEY` (treat the mobile key as public, not secret).
- Default git branch is `master` (GitHub Actions and PRs target `master`, not `main`).
- My Day (`app/(app)/routine.tsx`) should be a stripped-down iOS checklist/habit-tracker dashboard: week/date strip, large rows with left color accents and right status badges, calendar-style date context, and strong accessibility (VoiceOver, Dynamic Type, large touch targets).
- Repo root is the full TapTalk app (`app/`, native modules, Emergent auth); `taptalk-prev/` is a separate Expo Go-friendly tab preview—auth and Emergent UI changes are only under the root app, not `taptalk-prev/`.
- Emergent auth/onboarding lives at repo root: `app/(auth)/` (welcome, login, register, verify-email, account-type, welcome-aboard, etc.), `components/AuthBackground.tsx`, and `components/GuidedTour.tsx`.
- Auth and onboarding copy follow Emergent rules: no emojis and no dash separators (em/en/hyphen) in user-facing text.
