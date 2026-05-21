# UI change checklist (1-minute skim)

Use with **AGENT_BRIEF.md** before editing screens. Full spec: `IOS_design_help_template.md` (sections only if stuck).

## Before you code

- [ ] Skim the **nearest existing screen** in `app/(app)/` for patterns (spacing, headers, lists).
- [ ] Use **`constants/theme.ts`** and **`constants/motion.ts`** — don’t invent new hex/spacing systems.
- [ ] One **primary** filled action per context; destructive = red + confirm.

## Layout and touch

- [ ] **44pt** minimum touch targets (padding counts).
- [ ] Content inside **safe area**; nothing under home indicator.
- [ ] Margins ~**16pt** screen edge; sections **24–32pt** apart.
- [ ] Primary actions in **lower half** when possible (thumb reach).

## Typography and accessibility

- [ ] **Dynamic Type** friendly — no fixed micro text; test larger sizes.
- [ ] **VoiceOver** labels on custom controls; decorative images hidden.
- [ ] Contrast **≥ 4.5:1** for body text.
- [ ] **Reduce Motion** respected (`useReduceMotion` / fade instead of slide).

## Components

- [ ] **Lists:** Grouped rows like Settings; swipe actions only if native-feeling.
- [ ] **Sheets:** Bottom sheet for create/edit; drag handle; Cancel doesn’t drop data silently.
- [ ] **Pickers:** Native-style time/date wheels for schedule UI.
- [ ] **Haptics:** Confirm/toggle/success only — not every tap.

## CavenLink tone

- [ ] Calm, spacious, **content-first** — not game-like or neon.
- [ ] My Plan / routine: **checklist + date strip + status badges** (see `routine.tsx` direction in AGENTS.md).
- [ ] Auth copy: **no emojis**, **no dash separators**.

## Done?

Ask: _Would this feel at home in an Apple built-in app?_ If not, simplify before adding polish.
