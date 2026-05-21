# iOS Human Interface Design System

## CavenLink Complete Reference — Based on Apple Human Interface Guidelines

> **Agents:** Skim [AGENT_BRIEF.md](./AGENT_BRIEF.md) and [DESIGN_CHECKLIST.md](./DESIGN_CHECKLIST.md) before UI work. Use this file **section by section** when you need HIG detail — not cover-to-cover. See [README.md](./README.md).

---

## Core Philosophy

Design interfaces that feel native, calm, predictable, and effortless. The best iOS interfaces do not try to impress users with visuals. They remove friction so effectively that the interface feels invisible during use. Apple's three immovable design principles are Clarity, Deference, and Depth. Clarity means every element on screen serves a legible, purposeful function — text is readable at every size, icons are precise and instantly recognisable, and any decoration that does not carry meaning is removed. If a button does not look like a button, it has failed the clarity test. Deference means the UI steps back and lets the content lead — interface elements should never fight for attention against the user's actual content. Depth means visual layers and realistic motion communicate hierarchy and help users understand their position within the app. Every interaction should feel familiar, responsive, readable, touch-friendly, and physically believable. Users should immediately understand where they are, what is interactive, how to go back, what the primary action is, and what happens next. When uncertain, follow native iOS behavior, reduce complexity, remove visual noise, and prioritize clarity over uniqueness.

---

## Native-First Design Rules

Always prefer native iOS patterns before building custom components. Use native navigation bars, standard tab bars, system sheets, SF Symbols, native context menus, segmented controls, swipe actions, native toggles, Dynamic Type, and UIKit or SwiftUI materials. Native components already provide accessibility support, gesture consistency, animation consistency, adaptive layouts, future iOS compatibility, and optimized touch behavior built and tested by Apple. Custom components should only exist when they solve a real usability problem that native components genuinely cannot solve, and even then the interaction must still feel familiar to iOS users. Never redesign standard components purely for aesthetics — doing so creates unpredictable behavior, increases development complexity, and breaks user expectations built up from years of using Apple's own apps.

---

## Visual Identity

iOS interfaces are visually restrained. The UI should feel soft, spacious, lightweight, premium, human, and understated. It should never feel crowded, noisy, game-like, overly futuristic, visually aggressive, or overloaded with effects. Every visual layer must have a purpose. The interface should not call attention to itself. Users should be focused on completing tasks, not admiring the UI. Readable apps consistently feel more premium than decorative apps because legibility signals trust and care.

---

## Typography System

### Font Families

Apple provides two primary typefaces for iOS development. San Francisco (SF) is the system sans-serif and is the correct choice for all interface text in CavenLink. New York (NY) is a companion serif typeface suited for editorial reading contexts. SF comes in several variants: SF Pro for iOS, iPadOS, macOS, and tvOS; SF Compact for watchOS; and SF Mono for coding environments. Both SF Pro and NY are available in variable font format since iOS 14, which means they interpolate continuously between optical sizes and weights rather than switching abruptly.

SF Pro has two optical sizes that must be applied correctly. Use SF Pro Text for any text at 19pt or smaller — this variant has slightly wider letter spacing and heavier strokes to maintain legibility at small sizes. Use SF Pro Display for any text at 20pt or larger — this variant uses tighter spacing and more refined strokes suited for large headline-scale text. When using native system APIs this switch happens automatically, but in design tools and custom implementations it must be applied manually.

SF Pro supports nine weights: Ultralight, Thin, Light, Regular, Medium, Semibold, Bold, Heavy, and Black. Apple's guidelines specifically warn against using Ultralight, Thin, and Light weights in most contexts because they are not user-friendly and create accessibility issues. Default to Regular, Medium, Semibold, or Bold throughout CavenLink's interface.

### Dynamic Type Text Styles — Standard Sizes at Default (Large) Setting

All text in the app must use these semantic text styles rather than hardcoded point sizes. This ensures Dynamic Type scaling works correctly for all users, including those with vision impairments.

- Large Title: 34pt, Regular weight, used for top-level screen titles (e.g., the large title in a navigation bar before scrolling)
- Title 1: 28pt, Regular weight, used for major content section headings
- Title 2: 22pt, Regular weight, used for secondary section headings
- Title 3: 20pt, Regular weight, used for tertiary headings
- Headline: 17pt, Semibold weight, used for list row headings and emphasized labels
- Body: 17pt, Regular weight, the default reading size for all primary content
- Callout: 16pt, Regular weight, used for secondary content and supplementary detail
- Subheadline: 15pt, Regular weight, used for descriptive labels under headlines
- Footnote: 13pt, Regular weight, used for notes, legal text, and fine print
- Caption 1: 12pt, Regular weight, used for image captions and secondary metadata
- Caption 2: 11pt, Regular weight, the smallest permissible text size in iOS — never go smaller than 11pt

Tab bar labels are typically 10pt, the smallest text in the iOS interface. This is an exception, not a target.

### Dynamic Type Scaling

Dynamic Type supports 12 total size steps: 7 standard sizes (xSmall, Small, Medium, Large, xLarge, xxLarge, xxxLarge) and 5 larger accessibility sizes (AX1 through AX5). Body text can scale up to approximately 310% of its default size at AX5. The system applies different scale factors to different text styles — larger styles like Large Title scale up more slowly than smaller styles like Caption, so the interface does not become absurdly oversized at the top of the hierarchy. All layouts in CavenLink must accommodate text at every Dynamic Type size without breaking. Use scrolling rather than truncation when text grows. The minimum font size at any Dynamic Type setting is 11pt.

### Letter Spacing Reference for SF Pro

Apple specifies exact tracking values for SF Pro at common sizes. At 17pt body text, the correct letter spacing is approximately -0.43px (slightly tighter than default). At 34pt large title, the spacing is approximately 0.37px (slightly wider). These values are available in Apple's official design resources and Figma iOS library. Applying correct tracking is what distinguishes a professionally finished iOS interface from one that only approximates it.

### Typography Hierarchy Rules

Build hierarchy through size, weight, spacing, alignment, and opacity — not through excessive color variation or decoration. Use a maximum of two typefaces in any interface (SF Pro is sufficient for all of CavenLink). Mixing many fonts makes an interface feel fragmented and unprofessional. Section titles can be smaller than body content if they are set in uppercase or semibold — this is a deliberate Apple convention visible throughout iOS Settings. The relationship between emphasis and size is more nuanced than simply "bigger equals more important."

---

## Color System

### Semantic Colors — Use These, Not Raw Hex Values

iOS provides a semantic color system where colors are named by purpose rather than by appearance. These colors automatically adapt between light and dark mode without any additional code. This is the correct approach for CavenLink and eliminates the need to manually define color pairs.

**Label Colors (text and content):**

- `.label` — Primary text. Black in light mode, white in dark mode. Use for all main text.
- `.secondaryLabel` — Secondary text, approximately 60% opacity. Use for supporting descriptions.
- `.tertiaryLabel` — Tertiary text, approximately 30% opacity. Use for placeholder and hint text.
- `.quaternaryLabel` — Barely visible text, approximately 18% opacity. Use sparingly for visual layering.
- `.placeholderText` — Placeholder text within input fields.
- `.link` — Tappable link text. Renders as blue in light mode, a lighter blue in dark mode.

**Background Colors:**

- `.systemBackground` — The primary app background. White in light mode, pure black (#000000) in dark mode.
- `.secondarySystemBackground` — Elevated surfaces such as cards and grouped sections. Light gray in light mode, dark gray in dark mode.
- `.tertiarySystemBackground` — Further elevated surfaces. Slightly lighter gray in light mode, lighter dark gray in dark mode.
- `.systemGroupedBackground` — Background for grouped content layouts such as settings screens. Light gray in light mode.
- `.secondarySystemGroupedBackground` — Foreground surface within grouped layouts, such as individual list rows. White in light mode, dark gray in dark mode.
- `.tertiarySystemGroupedBackground` — Third level within grouped layouts.

**Fill Colors (for controls and overlays):**

- `.systemFill` — Thin overlay. Used for switch backgrounds and subtle control fills.
- `.secondarySystemFill` — Medium overlay.
- `.tertiarySystemFill` — Thicker overlay.
- `.quaternarySystemFill` — Thickest overlay. Used for deeply layered UI elements.

**Separator Colors:**

- `.separator` — Partially transparent divider. Adapts to any background. Use for list row separators.
- `.opaqueSeparator` — Fully opaque divider. Use when the separator must cover the content behind it.

### System Colors — Adaptive Accent Colors

These colors adapt between light and dark mode. In light mode they appear as saturated, vivid colors. In dark mode they shift to lighter, slightly desaturated versions to maintain vibrancy without harshness.

- `.systemBlue` — Light mode: RGB(0, 122, 255) / #007AFF. Dark mode: RGB(10, 132, 255) / #0A84FF. The primary iOS accent color. Use for primary buttons, links, and the main interactive accent throughout CavenLink.
- `.systemRed` — Light mode: RGB(255, 59, 48) / #FF3B30. Dark mode: RGB(255, 69, 58) / #FF453A. Use for destructive actions, errors, and delete confirmations.
- `.systemGreen` — Light mode: RGB(52, 199, 89) / #34C759. Dark mode: RGB(48, 209, 88) / #30D158. Use for success states and confirmations.
- `.systemOrange` — Light mode: RGB(255, 149, 0) / #FF9500. Dark mode: RGB(255, 159, 10) / #FF9F0A. Use for warnings and attention states.
- `.systemYellow` — Light mode: RGB(255, 204, 0) / #FFCC00. Dark mode: RGB(255, 214, 10) / #FFD60A.
- `.systemPurple` — Light mode: RGB(175, 82, 222) / #AF52DE. Dark mode: RGB(191, 90, 242) / #BF5AF2.
- `.systemTeal` — Light mode: RGB(90, 200, 250) / #5AC8FA. Dark mode: RGB(100, 210, 255) / #64D2FF.
- `.systemIndigo` — Light mode: RGB(88, 86, 214) / #5856D6. Dark mode: RGB(94, 92, 230) / #5E5CE6.
- `.systemPink` — Light mode: RGB(255, 45, 85) / #FF2D55. Dark mode: RGB(255, 55, 95) / #FF375F.
- `.systemMint` — Light mode: RGB(0, 199, 190) / #00C7BE. Dark mode: RGB(99, 230, 226) / #63E6E2.
- `.systemCyan` — Light mode: RGB(50, 173, 230) / #32ADE6. Dark mode: RGB(100, 210, 255) / #64D2FF.
- `.systemBrown` — Light mode: RGB(162, 132, 94) / #A2845E. Dark mode: RGB(172, 142, 104) / #AC8E68.

**Gray Scale:**

- `.systemGray` — Base gray. The reference point for all other grays.
- `.systemGray2` — Lighter than systemGray in light mode; darker in dark mode.
- `.systemGray3` — Further from systemGray in both directions.
- `.systemGray4` — Even further from systemGray.
- `.systemGray5` — Much lighter/darker. Common choice for card backgrounds, chip backgrounds, and input field fills.
- `.systemGray6` — Closest to the system background color. Very subtle surface differentiation.

### Color Usage Rules

Use color to communicate meaning, not for decoration. The primary accent color (systemBlue for standard iOS) should guide primary actions, active states, selected tabs, confirmations, and focused elements. Secondary content should use neutral colors. Reserve red exclusively for destructive actions. Never hardcode hex values for semantic purposes — always use the semantic color API so dark mode is handled automatically. Aim for a minimum contrast ratio of 4.5:1 for standard text against its background. For smaller or thinner text, target 7:1. At text sizes of 18pt or larger, the minimum required ratio drops to 3:1. Test contrast at both ends of the Dynamic Type scale because a ratio that passes at default size may fail at smaller or larger sizes.

---

## Materials and Glass — Liquid Glass System (iOS 26 / Current)

### Apple Material Philosophy

Modern iOS uses a layered material system rather than flat solid backgrounds. Materials create depth, hierarchy, immersion, and contextual awareness by blending the content behind them with the foreground surface. Apple's current design language is called Liquid Glass, introduced in iOS 26, which represents the most significant visual redesign since iOS 7 in 2013. Liquid Glass elements are translucent, refractive, and respond dynamically to motion, surrounding content, and light. UI elements including navigation bars and tab bars now appear as floating Liquid Glass components rather than pinned, opaque bars. The tab bar in iOS 26 is a horizontal capsule floating above the screen content rather than a fixed strip at the bottom.

**System Material Levels (from most to least transparent):**

- `.ultraThinMaterial` — Barely there. Extremely subtle separation. Use for overlays that need minimal visual weight.
- `.thinMaterial` — Light frosted surface. Good for panels that overlay brief content.
- `.regularMaterial` — The standard material. Used for navigation bars, tab bars, and most system overlays. Provides clear separation while maintaining background awareness.
- `.thickMaterial` — Heavier frosted effect. Use when a stronger separation is needed between layers.
- `.ultraThickMaterial` — Nearly opaque. Use for high-focus contexts.

Materials should be applied to navigation bars, tab bars, floating controls, bottom sheets, contextual menus, and any element that overlays scrolling content. The blur radius and translucency of materials adapts automatically to surrounding luminance and motion — this is handled by the system and requires no manual implementation when using native materials.

### Vibrancy

Vibrancy is a secondary effect applied on top of materials that ensures text and symbols remain legible on translucent surfaces. Use vibrant label styles (`.vibrantLabel`, `.vibrantSecondaryLabel`) when placing text on top of materials. Apple specifically warns that placing non-vibrant foreground content on materials risks unacceptable contrast in certain conditions.

---

## Layout System

### Screen Coordinate System

All iOS layout measurements are in points, not pixels. Points are resolution-independent. At @2x (Retina), one point equals a 2x2 pixel grid. At @3x (Super Retina), one point equals a 3x3 pixel grid. Design in points. When exporting image assets, export at @2x and @3x to cover all current iPhones. Never design in pixels directly.

**Common iPhone Screen Sizes (in points):**

- iPhone 16 Pro Max / 15 Plus / 14 Plus: 430 x 932pt
- iPhone 16 Pro / 15 Pro / 14 Pro: 393 x 852pt
- iPhone 16 / 15 / 14 / 13: 390 x 844pt (design baseline — this is the most common)
- iPhone 16e / SE (3rd gen) / 13 mini: 375 x 667pt or 375 x 812pt
- Minimum design target: 375pt wide

Design primarily for 390pt wide screens. A layout that works at 390pt will generally scale to 430pt, but the reverse is not always true.

### Component Dimensions

**Status Bar:** Approximately 54pt tall on Face ID iPhones (Dynamic Island devices) and 44pt on older notch devices. Never place interactive elements inside the status bar.

**Navigation Bar:** 44pt tall in compact form (after scrolling). 96pt tall in large title form (before scrolling, including the large title). Provides back button on top-left, title in center, and action buttons on top-right.

**Tab Bar:** 49pt tall on standard devices, plus the home indicator safe area below it (34pt on Face ID devices). In iOS 26, the tab bar is a floating capsule inset from screen edges. Maximum of 5 tabs on iPhone. Tab bar icons are 25x25pt at standard size. Tab bar labels are 10pt.

**Toolbar:** 44pt tall, typically displayed above the tab bar or at the bottom of a screen when a tab bar is not present.

**Home Indicator Safe Area:** 34pt on Face ID / Dynamic Island iPhones. Content must not be placed below this threshold.

**Keyboard Heights:** Portrait keyboard is approximately 291pt on modern iPhones (varies slightly). Landscape keyboard is approximately 162pt. Use the iOS keyboard avoidance APIs to shift content rather than adjusting fixed layout values.

**Minimum Touch Target:** All interactive elements must be at least 44x44pt. This is a non-negotiable accessibility and usability requirement. An element's visual size can be smaller than 44x44pt as long as its tap area is padded to meet this minimum. Apple's research shows that touch targets smaller than 44x44pt result in 25% or higher tap error rates, particularly for users with motor impairments.

**List Row Height:** Minimum 44pt for standard rows. Rows with subtitles or additional content scale taller as needed.

**Standard Content Margins:** 16pt from screen edges for most content. 20pt or more for larger screens or iPads. Section-to-section vertical spacing is typically 24pt to 32pt. Element-to-element spacing within sections is typically 8pt to 16pt.

### Safe Areas

Every layout must respect the safe area layout guide. The safe area excludes the status bar, Dynamic Island, navigation bar, tab bar, home indicator, and any system-provided overlays. Important interactive content must never be placed outside the safe area. Use `safeAreaInsets` in code to dynamically position content correctly regardless of device generation.

### One-Handed Usability

Primary actions and navigation should be placed in the lower half of the screen where the thumb can reach comfortably. Apple's own apps consistently place the tab bar at the bottom, primary add or create buttons at the bottom-right, and the navigation back button at the top-left (less frequently used). Bottom sheets are more ergonomic than top-sheet modals for most tasks.

### Corner Radii

iOS uses a continuous superellipse (squircle) curve for rounded corners. For most cards and containers, a corner radius of 10pt to 16pt is appropriate. For larger containers like full-width cards or modal sheets, 16pt to 20pt is standard. For small chips, tags, or pills, 8pt to 12pt is typical. For circular buttons (floating action style), the corner radius equals half the element's height. iOS 26 introduces concentric corner radii, where a nested element's corner radius automatically adjusts to maintain consistent visual padding from its parent container — this is the preferred approach going forward and avoids mismatched corner curves between nested elements.

---

## Navigation System

### Navigation Patterns

**Tab Bar Navigation:** Used for top-level, persistent sections of the app that are peers of each other. Each tab preserves its own navigation state independently. Maximum 5 tabs on iPhone. Tab bar items must always have an icon. Labels are strongly recommended. The tab bar is hidden when a keyboard appears on screen.

**Navigation Stack (Drill-Down):** Used for hierarchical content where the user digs into increasing levels of detail. Navigating forward pushes a new screen from the right with a slide animation. Navigating back slides the screen out to the right. The swipe-right-from-left-edge gesture always triggers back navigation and must never be disabled.

**Modal Sheets:** Used for focused tasks that are closely related to the current context but require temporary full attention. Sheets slide up from the bottom of the screen. They are dismissed by swiping downward or tapping a Cancel or Done button. Since iOS 16, sheets support multiple detent heights — compact (half-screen) and large (near-full-screen) — allowing the sheet to be partially visible while the parent content is still visible behind it. The Cancel button on a sheet must never directly discard user data without a confirmation dialog if changes have been made.

**Alerts:** Used sparingly, only for critical information that requires an immediate decision. An alert blocks all interaction behind it. Button labels must use specific action verbs (Delete, Save, Confirm) rather than vague labels (OK, Yes). Destructive actions use red text and should be positioned where the user is less likely to tap reflexively. Every alert with a destructive action must include a Cancel option.

**Action Sheets:** Used when the user needs to choose from multiple actions, particularly when one is destructive. On iPhone, action sheets slide up from the bottom of the screen. The Cancel button is always placed at the bottom, visually separated from the other options.

**Large Titles:** Navigation bars support large titles that display prominently when a screen is at the top position and collapse smoothly to the standard compact title as the user scrolls down. Use large titles for home screens, settings, and content library views. The transition must be smooth and automatic — never manually animate this.

---

## SF Symbols

SF Symbols is a library of over 6,000 icons designed by Apple to integrate seamlessly with the San Francisco font family. Symbols are vector-based, scale to any size, support all font weights, and automatically adapt to Dynamic Type and Dark Mode. They render as crisp icons at any resolution without needing separate image assets at different sizes. SF Symbols are always the first choice for iconography in CavenLink. Only use custom icons when SF Symbols genuinely cannot express the required concept.

### Rendering Modes

- **Monochrome:** Single color, inherits the current text color or tint color. Default and safest mode.
- **Hierarchical:** Multiple layers rendered at different opacities using a single color. Creates depth within the symbol.
- **Palette:** Each layer of the symbol is assigned a distinct color from a defined palette.
- **Multicolor:** Symbols with fixed, predefined colors that convey specific meaning (e.g., folder icons, alert symbols).

### Scaling

Symbols come in three standard scales — small, medium, and large — which control the symbol's visual size relative to surrounding text. When a symbol is placed next to text, Apple ensures optical vertical alignment with the text baseline across all weights and sizes automatically.

### Key Symbols Relevant to CavenLink

- `plus` / `plus.circle` / `plus.circle.fill` — Add or create actions
- `xmark` / `xmark.circle.fill` — Close and dismiss
- `checkmark` / `checkmark.circle` / `checkmark.circle.fill` — Completion and confirmation
- `chevron.right` / `chevron.left` — Navigation direction indicators
- `chevron.up` / `chevron.down` — Expand or collapse
- `magnifyingglass` — Search
- `bell` / `bell.fill` — Notifications
- `person` / `person.circle` — User profile
- `gear` / `gearshape` / `gearshape.fill` — Settings
- `calendar` — Calendar and scheduling
- `clock` / `clock.fill` — Time
- `list.bullet` / `checklist` — Lists and tasks
- `star` / `star.fill` — Favorites
- `trash` / `trash.fill` — Delete (always red)
- `pencil` / `pencil.circle` — Edit
- `lock` / `lock.fill` — Privacy and security
- `faceid` — Face ID authentication
- `mic` / `mic.fill` — Voice and microphone
- `speaker.wave.2` / `speaker.wave.2.fill` — Audio and TTS output
- `photo` / `photo.fill` — Images
- `camera` / `camera.fill` — Camera
- `arrow.up` / `arrow.down` — Reordering
- `line.3.horizontal` — Menu or list view
- `tag` / `tag.fill` — Labels and tags
- `circle.fill` — Colour swatches or state indicators
- `circle` — Incomplete tasks or empty states
- `sun.max` / `moon` — Light and dark mode
- `accessibility` — Accessibility settings

---

## Buttons and Controls

### Button Types

**Filled (Primary):** Full background fill using the accent color. Use only for the single most important action on a screen. Do not use more than one filled primary button per screen context.

**Tinted (Secondary):** Light tint of the accent color as the background, with accent-colored text. Use for secondary actions.

**Gray (Tertiary):** Gray background with gray or primary label text. Use for neutral or less important actions.

**Plain (Borderless):** Text only with no background. Use for least-important actions or actions in lists and toolbars.

**Destructive:** Uses red text or red background to signal an irreversible action. Always pair with a confirmation dialog before executing.

All buttons must meet the 44x44pt minimum touch target. Button corner radii should match the system standard (approximately 10pt to 14pt for standard-height buttons, which are typically 50pt tall in modern iOS).

### Switches and Toggles

Native iOS switches are 51x31pt. Do not resize them. The on-state color defaults to systemGreen but can be customized to the app's accent color. Switches must not be used to trigger immediate actions — they represent a persistent on/off state only.

### Segmented Controls

Used to switch between two to five options that are mutually exclusive views within the same screen context. Height is approximately 32pt. Items should have consistent widths. Never use a segmented control as a substitute for a tab bar.

### Pickers

Date and time pickers use three vertical scroll columns (hour, minute, and AM/PM for time; or day, month, year for dates). Each column scrolls independently with deceleration physics that feel physical and natural. The picker plays a subtle click sound by default as each row passes the selection indicator. This is the iOS standard for time selection and is exactly what CavenLink's task creation pop-up requires for its time picker.

---

## Sheets and Modals

Bottom sheets are the preferred presentation for tasks that are closely related to the current context. They appear from the bottom of the screen, preserve context behind them, support drag-to-dismiss, and adapt to different detent heights. Use compact height (half-screen, approximately 400pt visible) for brief tasks. Use large height (near full-screen) for longer forms or content-heavy tasks. A small drag handle (the gray pill indicator at the top of the sheet) signals that the sheet is dismissible by dragging. Tapping outside the sheet or swiping down dismisses it. Do not stack more than two sheets on top of each other. Do not use full-screen modals unless the task genuinely requires undivided attention and cannot be reversed without completing the task.

---

## Motion System

### Principles

Animation in iOS communicates spatial relationships, state changes, focus, and navigation flow. It should never exist purely for decoration. Apple's animations feel premium because acceleration is gradual, momentum feels physical, and deceleration is soft. All transitions use spring physics tuned to feel natural and human — not robotic and linear. The standard iOS navigation transition (push/pop) uses a duration of approximately 0.35 seconds with a spring easing curve.

### Approved Motion Patterns

- Fade — For elements appearing or disappearing without spatial implication
- Slide — For navigation transitions and sheet presentations
- Subtle scale — For button press feedback and card selection states
- Opacity interpolation — For state changes within fixed-position elements
- Spring bounce — Applied conservatively for sheet presentations and menu appearances
- Parallax — Used carefully for depth effect in layered content

### What to Avoid

Excessive bounce that overshoots dramatically and feels toy-like. Flashy or theatrical transitions that distract from the task. Exaggerated spring physics with high bounce amplitude. Attention-seeking movement. Animations longer than 0.5 seconds for standard interactions. Animations on every small state change — motion loses meaning when it is everywhere.

### Reduce Motion

Always implement `prefers-reduced-motion` support. When a user has enabled Reduce Motion in Accessibility settings, replace sliding and scaling animations with cross-fade transitions. Never force animation on users who have requested less motion — many users enable this setting due to vestibular disorders.

---

## Haptics

Use subtle haptic feedback to reinforce important interactions. Apple provides three feedback generator types. Impact feedback (light, medium, heavy) communicates physical collisions and drag interactions. Notification feedback (success, warning, error) signals the outcome of an operation. Selection feedback is triggered when scrolling through picker values — this is the click sensation used in all native iOS pickers. Use haptics for confirmations, toggles, successful saves, errors, drag and drop interactions, and scrolling through pickers. Do not use haptics for routine navigation or for every small action. Overusing haptics desensitizes users and the feedback loses its communicative value entirely.

---

## Accessibility

Accessibility is a core design requirement, not an optional add-on. All interactive elements must have descriptive accessibility labels for VoiceOver users. Every element that communicates information through color alone must have an alternative representation. Dynamic Type must be implemented throughout the entire app — use semantic text styles, never hardcoded point sizes. All interactive controls must meet the 44x44pt minimum touch target. Sufficient color contrast is required: 4.5:1 for standard text, 7:1 recommended for body text. Implement Reduce Motion support. Implement Bold Text support — when a user enables Bold Text in accessibility settings, system fonts automatically increase weight, and custom fonts must do the same using `UIFontMetrics`. Support VoiceOver by setting `accessibilityLabel`, `accessibilityHint`, and `accessibilityTraits` on all custom components. Mark decorative images as hidden from VoiceOver using `accessibilityHidden = true`. The Large Content Viewer must be supported for tab bar items and toolbar buttons that cannot easily scale with Dynamic Type.

---

## Dark Mode

Dark Mode in iOS uses a carefully designed palette rather than simply inverting light mode colors. The primary dark background is pure black (#000000) on OLED iPhones, which turns off those pixels entirely and saves battery. Elevated surfaces in dark mode use dark grays rather than pure black to create visual separation between layers. Content surfaces like cards and modals appear as dark gray (approximately #1C1C1E for secondary surfaces). All semantic colors defined in the color section above automatically adapt — this is why using semantic colors is critical and using hardcoded hex values breaks dark mode support. Use SF Symbols throughout because they adapt automatically to dark mode without requiring separate assets. When custom icons are used, provide both light and dark variants in the asset catalog. Test the app in dark mode from the very beginning of development, not as a final step. Dark Mode is an expected, non-negotiable feature for any serious iOS app — users will notice immediately if it is broken or absent.

**Dark Mode Color Reference:**

- Primary background: #000000 (OLED black, turns pixels off)
- Secondary surface (cards, elevated): #1C1C1E
- Tertiary surface: #2C2C2E
- Quaternary surface: #3A3A3C
- System Gray in dark mode: #636366
- Primary label (text): #FFFFFF
- Secondary label: #EBEBF5 at 60% opacity
- Tertiary label: #EBEBF5 at 30% opacity
- Separator: #38383A
- Accent blue: #0A84FF (darker, more vivid than light mode to maintain legibility)

---

## Iconography Rules

SF Symbols is always the first choice. Custom icons are only acceptable when no SF Symbol adequately represents the concept. Custom icons must visually harmonize with SF Symbols — use the same stroke weights, optical size, and visual balance. Icon sizes within the interface should align with the SF Symbol scale system: small (approximately 17pt optical size), medium (approximately 20pt), and large (approximately 28pt or more). Icons within tab bars are 25pt wide at most. Icons within navigation bars are 22x22pt at most. Icons within list rows are typically 29x29pt or smaller. All icons must have sufficient contrast against their background and must adapt to both light and dark mode. Do not use icons as decoration — every icon must communicate a specific function or state.

---

## Forms and Inputs

Input fields should use the system-provided appearance and keyboard types. Set the keyboard type correctly for each field — `.emailAddress` for email, `.numberPad` for numeric-only inputs, `.phonePad` for phone numbers, `.default` for general text. Use the return key type to signal the next action — `.next` when another field follows, `.done` when the field is the last, `.search` for search inputs. Support autofill where appropriate — mark fields with the correct content type (`.emailAddress`, `.name`, `.telephoneNumber`) so iOS can offer autofill from contacts and iCloud Keychain. Input fields in grouped layouts should have a minimum height of 44pt. Validation errors should appear inline below or beside the relevant field, not as a blocking alert. Placeholder text should use `.placeholder` semantic color, not a custom gray.

**Keyboard Avoidance:** When the keyboard appears, the screen layout must not jump or slide. Use `KeyboardAvoidingView` in React Native with behavior set to `padding` on iOS and test on physical devices. Scrollable forms must scroll the active input field into view above the keyboard automatically. Static screens must either scroll or raise only the portion of content below the active field. The top navigation area, header, and any fixed content above the fold must remain stationary when the keyboard appears. This directly addresses BUG-01 in the CavenLink implementation plan.

---

## Performance and Perceived Quality

Users experience quality through scrolling smoothness, animation fluidity, touch responsiveness, and loading behavior. A visually polished interface that stutters or lags feels low quality and untrustworthy. Target a consistent 60fps for all scroll and animation interactions. Avoid heavy rendering operations on the main thread. Use lazy loading for lists and image content. Show loading indicators (native activity indicators or skeleton placeholders) rather than blocking screens while content loads. Avoid full-screen blank white or black loading states that exceed 300ms. Every touch interaction must provide visual feedback within 100ms or the interface will feel broken. Lag over 100ms measurably reduces task completion rates.

---

## Absolute Avoid List

Never use over-designed custom UI that departs significantly from native iOS patterns. Never use fake futuristic effects, neon glows, or heavily stylised elements that look more like a gaming interface than a productivity tool. Never use cluttered dashboards with too many elements competing for attention. Never use harsh outlines, glowing borders, or heavy drop shadows. Never use tiny tap targets below 44x44pt. Never use distracting animations on routine interactions. Never use inconsistent navigation behavior between screens. Never use pure hardcoded colors without dark mode variants. Never disable swipe-to-go-back gesture. Never use hamburger menus as the primary navigation pattern. Never place interactive controls below the home indicator safe area. Never truncate text without allowing the user to access the full content. Never use Ultralight, Thin, or Light font weights as the primary text weight. Never use more than one primary (filled) action button in the same context.

---

## Universal Implementation Rule

Every screen, every component, and every interaction in CavenLink must be evaluated against this reference before implementation is considered complete. The question to ask for every element is: does this feel like it belongs in a native Apple app? If the answer requires hesitation, the element needs revision. Follow native iOS behavior first, reduce complexity second, remove visual noise third, and prioritize clarity over uniqueness at every decision point.
