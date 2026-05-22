/**
 * constants/designBridge.ts
 *
 * Bridge between design_taptalk/ (Claude Design export) and the
 * React Native codebase. Maps every CSS variable from
 * design_taptalk/colors_and_type.css into typed RN constants.
 *
 * Rules:
 *  - Never import from design_taptalk/ at runtime (HTML/CSS only)
 *  - Never modify anything inside design_taptalk/
 *  - This file IS the handoff layer — update it when design tokens change
 *
 * To check for drift: compare var(--x) in
 *   design_taptalk/colors_and_type.css against the values below.
 */

// ─── Brand canvas ─────────────────────────────────────────────────────────
export const Canvas = {
  deepest:  '#000000',          // --bg-deepest  OLED black, splash/screenshots
  base:     '#0A0A0F',          // --bg-base     canonical dark canvas
  surface:  '#1C1C1E',          // --bg-surface  iOS systemBackground dark
  surface2: '#2C2C2E',          // --bg-surface-2
  surface3: '#3A3A3C',          // --bg-surface-3
  veil:     'rgba(0,0,0,0.52)', // --bg-veil     over mesh
} as const;

// ─── Foreground (on dark surfaces) ────────────────────────────────────────
export const Fg = {
  primary:   '#FFFFFF',                  // --fg1
  secondary: 'rgba(235,235,245,0.60)',   // --fg2
  tertiary:  'rgba(235,235,245,0.30)',   // --fg3
  muted:     'rgba(235,235,245,0.18)',   // --fg4
} as const;

// ─── Separators / hairlines ───────────────────────────────────────────────
export const Sep = {
  default:   'rgba(84,84,88,0.45)',
  strong:    'rgba(84,84,88,0.65)',
  opaque:    '#38383A',
  hairline:  'rgba(255,255,255,0.08)',   // --hairline
  hairline2: 'rgba(255,255,255,0.16)',   // --hairline-2
} as const;

// ─── Glass / blur surfaces ────────────────────────────────────────────────
export const Glass = {
  default: 'rgba(255,255,255,0.06)',  // --glass
  strong:  'rgba(255,255,255,0.10)',  // --glass-strong
  border:  'rgba(255,255,255,0.10)',  // --glass-border
  tab:     'rgba(18,18,20,0.97)',     // --glass-tab  tab bar bg
} as const;

// ─── Rainbow wordmark — NEVER recolor these ───────────────────────────────
export const Rainbow = {
  T: '#0A84FF',  // --rainbow-T  iOS systemBlue dark
  a: '#5A6EFF',  // --rainbow-a  soft indigo
  l: '#BF5AF2',  // --rainbow-l  iOS systemPurple dark
  k: '#FF375F',  // --rainbow-k  iOS systemPink dark
} as const;

export const RAINBOW_LETTERS = [
  { char: 'T', color: Rainbow.T },
  { char: 'a', color: Rainbow.a },
  { char: 'l', color: Rainbow.l },
  { char: 'k', color: Rainbow.k },
] as const;

// ─── Brand primary ────────────────────────────────────────────────────────
export const Brand = {
  default: '#0A84FF',                    // --brand
  hover:   '#2A95FF',                    // --brand-hover
  press:   '#0060CC',                    // --brand-press
  tint12:  'rgba(10,132,255,0.12)',
  tint22:  'rgba(10,132,255,0.22)',
  tint30:  'rgba(10,132,255,0.30)',
} as const;

// ─── iOS semantic colors (dark) ───────────────────────────────────────────
export const Semantic = {
  success: '#30D158',  // --success  systemGreen
  warning: '#FF9F0A',  // --warning  systemOrange
  danger:  '#FF453A',  // --danger   systemRed
  error:   '#FF453A',  // --error
  info:    '#64D2FF',  // --info     systemTeal
  pink:    '#FF375F',  // --pink
  purple:  '#BF5AF2',  // --purple
  indigo:  '#5A6EFF',  // --indigo
  teal:    '#64D2FF',  // --teal
  yellow:  '#FFD60A',  // --yellow
  orange:  '#FF9F0A',  // --orange
  mint:    '#66D4CF',  // --mint
} as const;

// ─── AAC category colors ──────────────────────────────────────────────────
export const AACColors = {
  core:      '#0A84FF',  // --cat-core
  food:      '#FF9F0A',  // --cat-food
  feelings:  '#BF5AF2',  // --cat-feelings
  places:    '#30D158',  // --cat-places
  actions:   '#FF375F',  // --cat-actions
  medical:   '#64D2FF',  // --cat-medical
  ndis:      '#0A84FF',  // --cat-ndis
  emergency: '#FF453A',  // --cat-emergency
  social:    '#FF9F0A',  // --cat-social
  custom:    '#8E8E93',  // --cat-custom
} as const;

// ─── Settings route accent colors ─────────────────────────────────────────
export const SettingsAccents = {
  voice:      '#5E5CE6',  // --acc-voice
  display:    '#30D158',  // --acc-display
  appearance: '#D27BF0',  // --acc-appearance
  boards:     '#1B8EF8',  // --acc-boards
  caregiver:  '#FF9F0A',  // --acc-caregiver
  privacy:    '#FF375F',  // --acc-privacy
  language:   '#0A84FF',  // --acc-language
} as const;

// ─── Role selector icon tints (auth screen) ───────────────────────────────
export const RoleTints = {
  participant:    'rgba(10,132,255,0.18)',
  guardian:       'rgba(94,92,230,0.14)',
  support_worker: 'rgba(48,209,88,0.12)',
  owner:          'rgba(255,159,10,0.12)',
  practitioner:   'rgba(191,90,242,0.12)',
} as const;

// ─── Spacing — 4pt grid ───────────────────────────────────────────────────
export const DS_Spacing = {
  xs:  4,   // --sp-xs
  sm:  8,   // --sp-sm
  md:  16,  // --sp-md
  lg:  24,  // --sp-lg
  xl:  32,  // --sp-xl
  xxl: 48,  // --sp-xxl
} as const;

// ─── Radii ────────────────────────────────────────────────────────────────
export const DS_Radius = {
  sm:   10,    // --r-sm
  md:   14,    // --r-md
  lg:   20,    // --r-lg
  tile: 22,    // --r-tile  AAC symbol tiles
  card: 24,    // --r-card
  xl:   26,    // --r-xl
  xxl:  34,    // --r-xxl   bottom-sheet top corners
  full: 9999,  // --r-full
} as const;

// ─── Shadows (dark-neutral) ───────────────────────────────────────────────
export const DS_Shadow = {
  xs:   { shadowColor: '#000', shadowOffset: { width: 0, height: 1 },  shadowOpacity: 0.35, shadowRadius: 2,  elevation: 1  },
  sm:   { shadowColor: '#000', shadowOffset: { width: 0, height: 1 },  shadowOpacity: 0.45, shadowRadius: 4,  elevation: 2  },
  md:   { shadowColor: '#000', shadowOffset: { width: 0, height: 3 },  shadowOpacity: 0.55, shadowRadius: 12, elevation: 5  },
  lg:   { shadowColor: '#000', shadowOffset: { width: 0, height: 6 },  shadowOpacity: 0.65, shadowRadius: 20, elevation: 10 },
  tile: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 },  shadowOpacity: 0.55, shadowRadius: 14, elevation: 6  },
  glow: { shadowColor: '#0A84FF', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.35, shadowRadius: 40, elevation: 0 },
} as const;

// ─── Layout constants ─────────────────────────────────────────────────────
export const DS_Layout = {
  contentInset:  20,   // horizontal padding on phones (iOS standard)
  navBar:        48,
  tabBar:        62,
  tabBarFloat:   64,
  tabBarMargin:  12,
  touchMin:      60,   // design spec: 60pt min (wider than Apple 44pt for AAC users)
  touchCompact:  44,   // secondary / nav bar items
} as const;

// ─── Type scale (iOS Dynamic Type pt sizes) ───────────────────────────────
export const DS_TypeScale = {
  caption2:    11,
  caption1:    12,
  footnote:    13,
  subheadline: 15,
  callout:     16,
  body:        17,
  headline:    17,
  title3:      20,
  title2:      22,
  title1:      28,
  largeTitle:  34,
  hero:        56,  // wordmark render size
} as const;

// ─── Letter spacing ───────────────────────────────────────────────────────
export const DS_Tracking = {
  display: -1.8,  // hero/largeTitle
  title:   -0.5,
  body:    -0.3,
  eyebrow:  0.3,
} as const;

// ─── Wordmark render spec ─────────────────────────────────────────────────
export const WordmarkSpec = {
  fontSize:      DS_TypeScale.hero,      // 56
  letterSpacing: DS_Tracking.display,   // -1.8
  lineHeight:    64,
  tapColor:      '#FFFFFF',
  talkColors:    [Rainbow.T, Rainbow.a, Rainbow.l, Rainbow.k] as const,
} as const;

// ─── Animation specs — sourced from deliverables/ HTML timing comments ────
// These mirror the CSS keyframe values so RN animations stay in sync
// with the design spec. Do not change without updating the deliverable HTML.

export const AnimSpec = {

  /** deliverables/03-loading.html */
  loadingDots: {
    dotSize:          8,
    dotGap:           12,
    cycleDuration:    600,    // ms per dot
    stagger:          150,    // ms between dots
    scaleFrom:        0.6,
    scaleTo:          1.0,
    color:            Brand.default,
    reassureInterval: 2200,   // ms between string rotations
    strings: [
      'Setting things up.',
      'Almost ready.',
      'Syncing your boards.',
      'Just a moment.',
    ] as const,
  },

  /** deliverables/04-pull-to-refresh.html */
  pullToRefresh: {
    canvasSize:    80,
    rotateDeg:     8,    // ±8 degrees
    bouncePx:      7,    // ±7px vertical
    cycleDuration: 1000,
    spring: { damping: 13, stiffness: 180, mass: 1 },
  },

  /** deliverables/05-success.html */
  success: {
    canvasSize:     240,
    circleDiameter: 156,
    circleColor:    Semantic.success,
    checkColor:     '#FFFFFF',
    checkDelay:     280,
    checkDuration:  380,
    rippleDelay:    660,
    rippleDuration: 800,
    totalDuration:  800,
    spring: { damping: 13, stiffness: 180, mass: 1 },
  },

  /** deliverables/06-error.html */
  error: {
    canvasSize:     240,
    circleDiameter: 156,
    circleColor:    Semantic.danger,
    markColor:      '#FFFFFF',
    circleDuration: 280,
    stemDelay:      100,
    stemDuration:   240,
    dotDelay:       280,
    dotDuration:    200,
    shakeDelay:     320,
    shakeDuration:  360,
    shakePx:        6,
    totalDuration:  680,
  },

  /** deliverables/07-notification.html */
  notificationIcon: {
    masterSize:  96,
    color:       '#FFFFFF',
    background:  'transparent',
  },

} as const;

// ── Phase 1 tokens — re-exported from theme.ts for single-import convenience ──
export {
  Materials,
  MaterialsDark,
  GlassStyles,
  SystemGray,
  type MaterialKey,
  type GlassStyle,
  type SystemGrayKey,
} from '@/constants/theme';
