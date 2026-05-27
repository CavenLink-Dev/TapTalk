## Learned User Preferences

- Prefers direct execution over extended planning when requests are clear ("do it"/continue from current progress).
- Prefers concise, simplified status updates and summaries.
- Often asks to continue from the last completed point without re-explaining prior context.
- Prefers agent edits to be auto-applied and staged immediately without manual review.
- Prefers comprehensive execution once direction is clear, reducing repeated small follow-up prompts.
- When handing work to another AI, prefers visually detailed but code-agnostic plans (specific reference images and UX goals, not prescriptive component or file structure).
- Wants the repo trimmed of non-runtime artifacts (implementation plans, agent PRDs, design iterations) when deletion cannot affect build or run.
- Frequently asks for Auto/Basic vs Premium model guidance; prefers Auto/Basic for bulk dictionary/data work and Premium for multi-file logic, sync, security, and architecture.
- Wants phased implementation plans split into stop-and-switch sessions for changing models between phases.
- Instructs agents to implement attached plans without editing the plan files themselves.

## Learned Workspace Facts

- **Agent onboarding:** Skim `production_helper/AGENT_BRIEF.md` once per session (~2 min), then act. For UI work, also skim `production_helper/DESIGN_CHECKLIST.md`. Do not read `cavenlink.md` or `IOS_design_help_template.md` cover-to-cover before coding; use them as lookup only. See `production_helper/README.md`.
- Expo SDK 54 React Native app: run local native development builds (not Expo Go); on Windows prefer Android builds (`npx expo run:android`); primary device testing on iPhone.
- Stack includes TypeScript, Supabase, Zustand, and ElevenLabs TTS.
- Disability-support AAC app for kids 8+ through adults; UI should stay calm, friendly, and polished without feeling corporate, overly colorful, or childish.
- AAC symbol mapping should favor varied, phrase-aware choices with candidate pools, diversity rules, and sensible fallbacks rather than reusing generic icons for many words.
- Symbol speech should avoid overlap by letting the current utterance finish before speaking the next pressed symbol.
- The exported web prototype is a reference source only. The final app must not call prototype APIs or expose prototype branding.
- Default git branch is `main`.
- My Day / My Plan lives at `app/(aac)/routine.tsx`: stripped-down iOS checklist/habit-tracker dashboard with week/date strip, large rows with left color accents and right status badges, calendar-style date context, and strong accessibility.
- Repo root is the full TapTalk app (`app/`, native modules, Emergent auth); `taptalk-prev/` is a separate Expo Go-friendly tab preview—auth and Emergent UI changes are only under the root app, not `taptalk-prev/`.
- TapTalk auth/onboarding lives at repo root: `app/(auth)/` (welcome, login, register, verify-email, account-type, consent, reset-password), `components/AuthBackground.tsx`, and `components/GuidedTour.tsx`. Auth copy should stay calm, accessible, and branded as TapTalk/CavenLink.
- Bulk autocorrect expansion starts in `lib/autocorrect.ts` (`TYPO_DICTIONARY`, `EXTRA_WORDS`); downloadable vocab packs use Supabase Storage bucket `vocab-packs` and `lib/vocab/vocab-pack.ts`.
