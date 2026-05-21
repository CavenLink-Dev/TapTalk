# CavenLink — Implementation Specification

---

## CATEGORY 1: BUG FIXES & UI POLISH

---

### BUG-01 — Keyboard Behaviour on Login / Register Screen

**Issue:** When the user taps an input field on the Welcome, Sign In, or Register screens and the keyboard appears, the entire screen vertically shifts upward. The bottom content moves with the keyboard.

**Expected Behaviour:** The screen layout must remain fixed. The keyboard should overlay the content without pushing or sliding any element. All UI components must stay in their original positions regardless of keyboard state.

---

### BUG-02 — My Words Screen: Search Bar and Pill Selection Overlap

**Issue:** On the My Words screen, the top bar containing the search bar and the selection pills are squished together. The search bar is overlapping the pill row below it, causing the pills to appear hidden behind the search bar.

**Expected Behaviour:** The search bar and the pill selection row must be clearly separated with correct spacing and padding. Neither element should overlap. Reference attached screenshot for current broken state.

---

### BUG-03 — Settings: Theme and Colour Sections Should Be Merged

**Issue:** Inside System / Settings, there are currently two separate sections labelled Theme and Colour. These are redundant and should be combined.

**Expected Behaviour:** Merge the Theme and Colour sections into a single unified section titled Colour and Theme. Dark Mode must be set as the default. The merged section should feel cohesive and neatly laid out within the settings screen.

---

### BUG-04 — Settings: My Profile Navigates Back to Settings

**Issue:** Tapping My Profile inside System / Settings navigates the user back to the Settings screen instead of opening a profile page.

**Expected Behaviour:** Tapping My Profile must open a dedicated User Profile page. See Feature: USER_PROFILE below for full requirements.

---

## CATEGORY 2: NEW FEATURES

---

### FEATURE: USER_PROFILE — User Profile Page

**Description:** A dedicated profile page accessible from System / Settings. This page stores personal information relevant to NDIS participants and must comply with Australian Privacy Law (Privacy Act 1988), the NDIS Privacy Policy, and applicable South Australian requirements.

**Fields to include:**

- Full name
- Preferred name (what the user would like to be called)
- Date of birth
- Gender (optional, self-described)
- NDIS participant number (if applicable)
- Contact number
- Email address
- Emergency contact name and number
- Primary support coordinator name (if applicable)
- Address (suburb and postcode minimum)

**Compliance requirements:**

- All personal data must be stored securely in line with the Australian Privacy Act 1988 and NDIS Practice Standards
- Users must be informed of why each field is collected and how it is used
- Sensitive fields must be protected by the privacy_auth gate described below
- No personal data is to be shared with third parties without explicit user consent

---

### FEATURE: privacy_auth — Privacy and Confidentiality Authorisation Gate

**Description:** A reusable authentication gate that must be applied to any screen or section containing sensitive personal, medical, or confidential records.

**Authentication methods supported:**

- Device passcode
- Face ID
- Fingerprint / biometric

**Applicable screens (minimum):**

- User Profile
- Any NDIS-related records
- Any screen storing medical or support plan information

**Compliance:**

- Must align with the Australian Privacy Act 1988
- Must align with NDIS confidentiality and privacy requirements
- Must align with applicable South Australian privacy obligations

---

## CATEGORY 3: REGISTRATION FLOW — REGISTRATION_AUTH_DIVISION

**Overview:** After a user completes registration, before reaching the home screen, they pass through a sequential onboarding flow. This flow is referred to as user_tailoring. Each page is identified by the tag listed before its description. Tags are lowercase with underscores only.

---

### register_1 — User Identity and Personalisation Questions

**Description:** A soft, conversational question page that helps the app understand who the user is and how to tailor their experience.

**Role selection (shown first):** The user selects which role best describes them:

- Client (NDIS participant or person seeking communication support)
- Support Worker or Therapist
- Parent or Guardian
- Business Owner or Organisation

**Questions (10 total):** All questions must be warm, approachable, and non-confronting. No dashes or emojis in any text. Questions should naturally uncover the user's identity, needs, and goals without feeling like a form or questionnaire. Questions should include but are not limited to:

1. What is your full name?
2. What would you like us to call you?
3. How old are you? (Presented as a scrollable dropdown selector)
4. Why did you download this app?
5. What is the main thing you are hoping this app will help you with?
6. Do you use any communication aids or devices currently?
7. How comfortable are you with technology on a scale from beginner to very confident?
8. Do you have any visual or reading preferences we should know about?
9. Will you be using this app independently or with the help of a support person?
10. Is there anything else you would like us to know before we get started?

**Age and legal compliance:**

- Age selection must use a scrollable dropdown
- If the user is under the legal age of consent in South Australia (under 18), a parent or guardian consent form must appear as a pop-up before they can continue
- If the user is 18 or over, no additional consent step is required
- All handling of minor data must comply with the Australian Privacy Act 1988 and relevant South Australian legislation

---

### register_2 — Appearance Selection

**Description:** The user selects their preferred visual theme for the app.

**Options:**

- Light Mode or Dark Mode toggle
- A selection of 4 to 5 professionally designed preset themes (covering background colour, button colour, and text colour)

**Notes:** This is a simplified version of the full theme settings available inside the app after onboarding. The selection made here will be applied as the user's default appearance setting.

---

### register_3 — Visibility and Accessibility Settings

**Description:** The user configures their visual and interface preferences.

**Settings to include (minimum):**

- Text size (small, medium, large, extra large)
- Any additional UI or UX accessibility options deemed appropriate for the target user base (children 8 and above, adults with disabilities, NDIS participants)

---

### register_4 — Legal, Terms, and Privacy Acknowledgment

**Description:** The user must review and acknowledge all required legal agreements before continuing.

**Items to include:**

- Terms of Service
- Privacy Policy
- NDIS data handling and consent disclosure
- Any other legally required acknowledgments under Australian Consumer Law and South Australian legislation

**Interaction:** Each item is individually acknowledged with a checkbox or tick. The user cannot proceed until all required items are acknowledged.

---

### register_5 — Subscription Plan Selection

**Description:** The user selects a subscription plan. The chosen plan determines which features and functionalities are available to them.

**Plans:**


| Plan          | Price            | Notes                                                         |
| ------------- | ---------------- | ------------------------------------------------------------- |
| Standard Plan | $19.99 per month | Core features included                                        |
| Pro Plan      | $49.99 per month | Access to expanded features and higher quality voice software |
| Lifetime Plan | $119.00 one-time | Full access with no recurring payments                        |


**Feature gating approach:** Rather than fully blocking access to features on lower plans, features on the Standard Plan should be limited or capped (for example, limited voice generation minutes or limited symbol library access). The Lifetime Plan should feel like the most valuable and desirable option.

---

## CATEGORY 4: ROLE-BASED ACCESS — ACCESS_DIVISION

**Overview:** The onboarding role selected in register_1 determines which parts of the app each user can access. There are three access tiers.


| Access Tier                     | Description                                                                                                                    |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Client                          | Access to features that are directly beneficial to the participant. Communication tools, personal schedule, vocabulary boards. |
| Support Worker or Therapist     | Expanded access including client management tools, progress tracking, session tools.                                           |
| Parent, Guardian, or Supervisor | Full access to all features including oversight, reporting, and account management for clients under their care.               |


The subscription plan selected in register_5 applies within the access tier, controlling feature quality and limits rather than blocking entire sections.

---

## CATEGORY 5: CALENDAR AND DAILY PLAN — CALENDAR_PLAN

---

### NAV-01 — Rename and Restyle the My Day Tab

**Current state:** Bottom navigation tab labelled My Day with a sun icon.

**Change:**

- Rename to My Plan
- Replace the sun icon with a calendar icon
- If a better name is proposed during implementation, it can be considered

---

### CALENDAR-01 — Empty State

**Description:** When the user first opens My Plan and has no tasks or routines set up, the screen must display an empty state.

**Empty state layout:**

- Centred on screen
- A circular button with a plus icon in the middle
- Below the button, a short line of supporting text inviting the user to build their daily schedule. The exact wording can be refined during implementation but must be clear, professional, and contain no emojis or dashes.
- Two rectangular buttons below the supporting text:
  - Create a Routine
  - Calendar

---

### CALENDAR-02 — Add Task Pop-up

**Trigger:** User taps the plus button on the empty state or the add button elsewhere.

**Behaviour:** A pop-up slides up from the bottom of the screen. It can be dismissed by tapping the X in the top right corner or by swiping downward.

**Pop-up contents:**

- Task name (text input, with option to attach an image from camera, camera roll, or DAAC symbol integration)
- Short description (text input)
- Tag colour selector (red, blue, yellow, green displayed as filled circles in a dropdown)
- Time picker (three vertical scroll columns: hour, minute, AM/PM — styled to match iOS native time picker with scroll sound effect)
- Date picker (tapping opens a secondary pop-up calendar to select a date)
- Reminder frequency selector (dropdown: every 2 hours, every 5 hours, every 12 hours, etc.)
  - Enabling reminders will prompt the user to allow notifications if not already enabled

**Layout guidance:** All fields should be presented as collapsible or dropdown sections, neatly stacked and clearly labelled. Anchoring and internal padding must be precise. No emojis or dashes in any labels or placeholder text.

---

### CALENDAR-03 — Steps List Inside Add Task

**Description:** At the bottom of the Add Task pop-up is a Steps section where the user can add individual steps for completing the task.

**Each step includes:**

- A simple icon
- A short description
- An optional time field

**Interaction:**

- Tapping the tick after filling a step adds it to the list with a completable circle on the left
- At the bottom of the step list is a horizontal bar labelled Add Step
- As more steps are added, individual step items scale down to fit within the available screen space
- Steps can be reordered by hold-and-drag
- Steps also show up and down arrow buttons for reordering

---

### CALENDAR-04 — Calendar View

**Trigger:** User taps the Calendar button from the empty state or main screen.

**Behaviour:** Displays a full calendar view that mirrors the iOS native calendar in layout and visual style.

**Details:**

- Routine or task entries on a given date are represented as small coloured dots below the date number, exactly as iOS Calendar displays events
- The dot colour corresponds to the tag colour assigned to that task
- Tapping a date that has entries triggers an animated pop-up that slides from the bottom to the middle of the screen, showing the tasks for that day
- Each task in the pop-up is displayed with its time on the left connected by a vertical dot line to the task detail on the right

---

### CALENDAR-05 — Screen Layout Cleanup

**Changes:**

- Remove the top bar that currently shows the My Day heading, the sort button, and the plus button
- Remove any template suggestions or template-related UI
- Ensure padding at the top and bottom of the screen is balanced and clean
- The overall screen must feel simple and uncluttered on first open

**Design reference:** All calendar UI, animations, and interactions must closely follow iOS native patterns in layout, typography, and motion.

---

*End of specification.*