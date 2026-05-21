# Manual QA: Critical Journeys

Run this before preview/production release.

## Environment

- Use development build or installed app (not Expo Go).
- Ensure `.env` matches target environment.

## Journey 1: Authentication

1. Open app logged out.
2. Sign in with a valid account.
3. Confirm routing to app shell and profile load succeeds.
4. Sign out and confirm store/session reset behavior.

Expected:

- No crashes, no stuck loading state, no incorrect route loops.

## Journey 2: AAC board core flow

1. Open main symbol board.
2. Tap multiple symbols and confirm speech output path triggers.
3. Navigate into a folder board and back.
4. Edit a cell and confirm update persists.

Expected:

- Board interactions remain responsive and state stays consistent.

## Journey 3: Medication reminder flow

1. Create or edit medication reminder.
2. Save schedule and confirm reminder appears in scheduled list.
3. Toggle reminder off and verify schedule is cancelled.

Expected:

- Reminder IDs are stable, updates replace prior schedules cleanly.

## Journey 4: Emergency flow offline-safe

1. Put device in offline mode.
2. Open emergency screen and trigger core actions.
3. Confirm no network dependency blocks emergency UI.

Expected:

- Emergency path works without connectivity.

## Journey 5: Premium/paywall path

1. Open paywall screen as non-premium user.
2. Validate offerings load and actions are tappable.
3. Validate restore path does not crash.

Expected:

- Paywall remains functional even when purchase fails/cancels.

## Sign-off

- Record pass/fail for each journey in PR notes.
- Any failure blocks release until fixed and re-tested.
