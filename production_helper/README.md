# Production helper — agent onboarding

**Goal:** Quick context, then code. Do **not** read every file in this folder before acting.

## Read this (in order)

| Step | File                                         | When                               | Time        |
| ---- | -------------------------------------------- | ---------------------------------- | ----------- |
| 1    | [AGENT_BRIEF.md](./AGENT_BRIEF.md)           | **Every new session** on this repo | ~2 min skim |
| 2    | [DESIGN_CHECKLIST.md](./DESIGN_CHECKLIST.md) | UI, layout, polish, new screens    | ~1 min skim |
| 3    | Code you will touch                          | Always                             | As needed   |

## Deep references (lookup only)

Use these **only when** the brief or checklist is not enough, or the user asks for HIG-level detail:

- [cavenlink.md](./cavenlink.md) — full app intro, stack, folder map, integrations, compliance
- [IOS_design_help_template.md](./IOS_design_help_template.md) — full Apple HIG notes (typography, materials, motion, etc.)

**Do not** read both deep references cover-to-cover up front. Jump to the section you need.

## Rules for agents

1. Skim **AGENT_BRIEF** once per conversation, then start the user’s task.
2. Cap **production_helper** reading at ~3 minutes total before your first edit, unless the user only asked for research.
3. Prefer **existing code** (`constants/theme.ts`, `constants/motion.ts`, nearby screens) over re-deriving design from markdown.
4. For design tasks: **DESIGN_CHECKLIST** + brief is enough for most work; open the iOS template only for gaps (e.g. sheet detents, picker behavior).
