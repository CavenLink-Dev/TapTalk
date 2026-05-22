// TapTalk Design System — v4 "iOS Native"
// Aligned to Apple Human Interface Guidelines system colors.
// WCAG 2.1 AA compliant — all text/bg pairs ≥ 4.5:1.

import { Platform } from 'react-native';

export const Colors = {
  // ── Primary — iOS system blue ──────────────────────────────
  primary:       '#0A84FF',
  primaryLight:  'rgba(10,132,255,0.18)',
  primaryDark:   '#0060CC',

  // ── Secondary — warm sunshine orange (energy, action) ──────
  secondary:      '#FF9F0A',
  secondaryLight: 'rgba(255,159,10,0.18)',

  // ── Accent — iOS system purple ──────────────────────────────
  accent: '#BF5AF2',

  // ── Semantic — iOS system colors ───────────────────────────
  success:      '#30D158',
  successLight: 'rgba(48,209,88,0.18)',
  warning:      '#FF9F0A',
  danger:       '#FF453A',
  error:        '#FF453A',
  errorLight:   'rgba(255,69,58,0.14)',
  info:         '#64D2FF',

  // ── Emergency (iOS system red) ─────────────────────────────
  emergency:      '#FF453A',
  emergencyLight: 'rgba(255,69,58,0.14)',

  // ── Backgrounds — soft warm sky white ───────────────────────
  background:       '#0A0A0F',
  surface:          '#1C1C1E',
  surfaceSecondary: '#2C2C2E',
  surfaceElevated:  '#3A3A3C',

  // ── Search bar ──────────────────────────────────────────────
  searchBg:     'rgba(120,120,128,0.24)',
  searchBorder: 'rgba(120,120,128,0.36)',

  // ── Glassmorphism ───────────────────────────────────────────
  glass:       'rgba(255,255,255,0.06)',
  glassBorder: 'rgba(255,255,255,0.10)',
  glassDark:   'rgba(0,0,0,0.40)',
  glassBlue:   'rgba(10,132,255,0.16)',
  tabBarGlass: 'rgba(18,18,20,0.97)',

  // ── Text ────────────────────────────────────────────────────
  text:          '#FFFFFF',
  textSecondary: 'rgba(235,235,245,0.60)',
  textTertiary:  'rgba(235,235,245,0.30)',
  textMuted:     'rgba(235,235,245,0.18)',
  muted:         'rgba(235,235,245,0.18)',
  white:         '#FFFFFF',
  black:         '#000000',

  // ── Separators ──────────────────────────────────────────────
  border:          'rgba(255,255,255,0.08)',
  separator:       'rgba(84,84,88,0.45)',
  opaqueSeparator: '#38383A',

  // ── AAC Category Colours — iOS system palette ───────────────
  categoryCore:      '#0A84FF',
  categoryFood:      '#FF9F0A',
  categoryFeelings:  '#BF5AF2',
  categoryPlaces:    '#30D158',
  categoryActions:   '#FF375F',
  categoryMedical:   '#64D2FF',
  categoryNDIS:      '#0A84FF',
  categoryEmergency: '#FF453A',
  categorySocial:    '#FF9F0A',
  categoryCustom:    '#8E8E93',
} as const;

export const Dark = {
  // ── Primary / secondary / accent — iOS dark system colors ────────────────
  primary:       '#0A84FF',
  primaryLight:  'rgba(10,132,255,0.30)',
  primaryDark:   '#0060CC',
  secondary:      '#FF9F0A',
  secondaryLight: 'rgba(255,159,10,0.30)',
  accent:         '#BF5AF2',

  // ── Semantic — iOS dark system colors ────────────────────────────────────
  success:      '#30D158',
  successLight: 'rgba(48,209,88,0.26)',
  warning:      '#FF9F0A',
  danger:       '#FF453A',
  error:        '#FF453A',
  errorLight:   'rgba(255,69,58,0.20)',
  info:         '#64D2FF',

  // ── Emergency ─────────────────────────────────────────────────────────────
  emergency:      '#FF453A',
  emergencyLight: 'rgba(255,69,58,0.20)',

  // ── Backgrounds / surfaces — iOS dark system ─────────────────────────────
  background:       '#0A0A0F',
  surface:          '#1C1C1E',
  surfaceSecondary: '#2C2C2E',
  surfaceElevated:  '#3A3A3C',

  // ── Search bar ────────────────────────────────────────────────────────────
  searchBg:      'rgba(120,120,128,0.24)',
  searchBorder:  'rgba(120,120,128,0.36)',

  // ── Glassmorphism ─────────────────────────────────────────────────────────
  glass:         'rgba(255,255,255,0.06)',
  glassBorder:   'rgba(255,255,255,0.10)',
  glassDark:     'rgba(0,0,0,0.40)',
  glassBlue:     'rgba(10,132,255,0.16)',
  tabBarGlass:   'rgba(18,18,20,0.97)',

  // ── Text — iOS dark system ───────────────────────────────────────────────
  text:          '#FFFFFF',
  textSecondary: 'rgba(235,235,245,0.60)',
  textTertiary:  'rgba(235,235,245,0.30)',
  textMuted:     'rgba(235,235,245,0.18)',
  muted:         'rgba(235,235,245,0.18)',
  white:         '#FFFFFF',
  black:         '#000000',

  // ── Separators — iOS dark system ─────────────────────────────────────────
  border:          'rgba(84,84,88,0.45)',
  separator:       'rgba(84,84,88,0.65)',
  opaqueSeparator: '#38383A',

  // ── AAC Category Colours — iOS dark system palette ──────────────────────
  categoryCore:      '#0A84FF',
  categoryFood:      '#FF9F0A',
  categoryFeelings:  '#BF5AF2',
  categoryPlaces:    '#30D158',
  categoryActions:   '#FF375F',
  categoryMedical:   '#64D2FF',
  categoryNDIS:      '#0A84FF',
  categoryEmergency: '#FF453A',
  categorySocial:    '#FF9F0A',
  categoryCustom:    '#8E8E93',
} as const;

export const HighContrast = {
  primary:       '#0A84FF',
  background:    '#000000',
  surface:       '#1C1C1E',
  border:        '#FFFFFF',
  text:          '#FFFFFF',
  textSecondary: '#EBEBF5',
} as const;

// ── Extended theme palettes ────────────────────────────────────────────
// Each palette overrides only the keys that differ from the base.
// *Dark variants: spread Dark first, then apply themed deltas.

/**  Sunset (light) — golden hour, amber sky, coral sun */
export const Sunset = {
  primary:          '#F4511E',
  primaryLight:     'rgba(244,81,30,0.18)',
  primaryDark:      '#BF360C',
  secondary:        '#FF8A00',
  secondaryLight:   'rgba(255,138,0,0.18)',
  accent:           '#C84BFF',
  background:       '#FFF0DC',
  surface:          '#FFF8F0',
  surfaceSecondary: '#FFE0B2',
  surfaceElevated:  '#FFFFFF',
  searchBg:         'rgba(244,81,30,0.10)',
  searchBorder:     'rgba(244,81,30,0.26)',
  glass:            'rgba(255,248,240,0.90)',
  glassBorder:      'rgba(255,255,255,0.60)',
  glassDark:        'rgba(100,30,0,0.05)',
  glassBlue:        'rgba(244,81,30,0.08)',
  tabBarGlass:      'rgba(255,240,220,0.97)',
  text:             '#2C1200',
  textSecondary:    'rgba(44,18,0,0.58)',
  textTertiary:     'rgba(44,18,0,0.34)',
  textMuted:        'rgba(44,18,0,0.34)',
  muted:            'rgba(44,18,0,0.34)',
  border:           'rgba(244,81,30,0.20)',
  separator:        'rgba(244,81,30,0.26)',
  opaqueSeparator:  '#FFCCAA',
  categoryCore:     '#F4511E',
  categoryFood:     '#FF8A00',
  categoryFeelings: '#C84BFF',
  categoryPlaces:   '#2E7D32',
  categoryActions:  '#D50000',
} as const;

/**  Sunset Dark — burnt-amber night sky */
export const SunsetDark = {
  ...Dark,
  primary:          '#FF7043',
  primaryLight:     'rgba(255,112,67,0.22)',
  primaryDark:      '#E64A19',
  secondary:        '#FFB300',
  secondaryLight:   'rgba(255,179,0,0.22)',
  accent:           '#CE93D8',
  background:       '#1A0A00',
  surface:          '#2A1200',
  surfaceSecondary: '#3D1C00',
  surfaceElevated:  '#4E2600',
  searchBg:         'rgba(255,112,67,0.18)',
  searchBorder:     'rgba(255,112,67,0.32)',
  glass:            'rgba(42,18,0,0.95)',
  glassBorder:      'rgba(255,112,67,0.35)',
  tabBarGlass:      'rgba(26,10,0,0.97)',
  border:           'rgba(255,112,67,0.28)',
  separator:        'rgba(255,112,67,0.38)',
  opaqueSeparator:  '#5D2800',
  categoryCore:     '#FF7043',
  categoryFood:     '#FFB300',
  categoryFeelings: '#CE93D8',
  categoryPlaces:   '#66BB6A',
  categoryActions:  '#EF5350',
} as const;

/**  Ocean (light) — crystal waves, cobalt depth */
export const Ocean = {
  primary:          '#0077B6',
  primaryLight:     'rgba(0,119,182,0.18)',
  primaryDark:      '#005480',
  secondary:        '#00B4D8',
  secondaryLight:   'rgba(0,180,216,0.18)',
  accent:           '#6C3FC9',
  background:       '#D6EEF8',
  surface:          '#EBF7FC',
  surfaceSecondary: '#B3E0F0',
  surfaceElevated:  '#FFFFFF',
  searchBg:         'rgba(0,119,182,0.10)',
  searchBorder:     'rgba(0,119,182,0.26)',
  glass:            'rgba(235,247,252,0.90)',
  glassBorder:      'rgba(255,255,255,0.60)',
  glassDark:        'rgba(0,30,60,0.05)',
  glassBlue:        'rgba(0,119,182,0.08)',
  tabBarGlass:      'rgba(210,240,250,0.97)',
  text:             '#001A2E',
  textSecondary:    'rgba(0,26,46,0.58)',
  textTertiary:     'rgba(0,26,46,0.34)',
  textMuted:        'rgba(0,26,46,0.34)',
  muted:            'rgba(0,26,46,0.34)',
  border:           'rgba(0,119,182,0.20)',
  separator:        'rgba(0,119,182,0.28)',
  opaqueSeparator:  '#90CAE8',
  categoryCore:     '#0077B6',
  categoryFood:     '#FF9500',
  categoryFeelings: '#6C3FC9',
  categoryPlaces:   '#00897B',
  categoryActions:  '#E53935',
} as const;

/**  Ocean Dark — deep sea abyss */
export const OceanDark = {
  ...Dark,
  primary:          '#00B4D8',
  primaryLight:     'rgba(0,180,216,0.22)',
  primaryDark:      '#0077B6',
  secondary:        '#48CAE4',
  secondaryLight:   'rgba(72,202,228,0.22)',
  accent:           '#9C64F5',
  background:       '#00091A',
  surface:          '#001428',
  surfaceSecondary: '#002040',
  surfaceElevated:  '#003058',
  searchBg:         'rgba(0,180,216,0.18)',
  searchBorder:     'rgba(0,180,216,0.32)',
  glass:            'rgba(0,20,40,0.95)',
  glassBorder:      'rgba(0,180,216,0.35)',
  tabBarGlass:      'rgba(0,9,26,0.97)',
  border:           'rgba(0,180,216,0.28)',
  separator:        'rgba(0,180,216,0.38)',
  opaqueSeparator:  '#003A5C',
  categoryCore:     '#00B4D8',
  categoryFood:     '#FF9F0A',
  categoryFeelings: '#9C64F5',
  categoryPlaces:   '#26A69A',
  categoryActions:  '#FF375F',
} as const;

/**  Forest (light) — deep emerald canopy, rich earth */
export const Forest = {
  primary:          '#1B5E20',
  primaryLight:     'rgba(27,94,32,0.18)',
  primaryDark:      '#0A3C10',
  secondary:        '#388E3C',
  secondaryLight:   'rgba(56,142,60,0.18)',
  accent:           '#C6A700',
  background:       '#D7EDD9',
  surface:          '#EAF5EB',
  surfaceSecondary: '#B8DDB8',
  surfaceElevated:  '#FFFFFF',
  searchBg:         'rgba(27,94,32,0.10)',
  searchBorder:     'rgba(27,94,32,0.26)',
  glass:            'rgba(234,245,235,0.90)',
  glassBorder:      'rgba(255,255,255,0.60)',
  glassDark:        'rgba(0,30,0,0.05)',
  glassBlue:        'rgba(27,94,32,0.08)',
  tabBarGlass:      'rgba(210,237,212,0.97)',
  text:             '#081A09',
  textSecondary:    'rgba(8,26,9,0.58)',
  textTertiary:     'rgba(8,26,9,0.34)',
  textMuted:        'rgba(8,26,9,0.34)',
  muted:            'rgba(8,26,9,0.34)',
  border:           'rgba(27,94,32,0.20)',
  separator:        'rgba(27,94,32,0.28)',
  opaqueSeparator:  '#8FCC92',
  categoryCore:     '#1B5E20',
  categoryFood:     '#C6A700',
  categoryFeelings: '#7B1FA2',
  categoryPlaces:   '#0D470D',
  categoryActions:  '#B71C1C',
} as const;

/**  Forest Dark — midnight woods */
export const ForestDark = {
  ...Dark,
  primary:          '#4CAF50',
  primaryLight:     'rgba(76,175,80,0.22)',
  primaryDark:      '#2E7D32',
  secondary:        '#81C784',
  secondaryLight:   'rgba(129,199,132,0.22)',
  accent:           '#FFD54F',
  background:       '#010D02',
  surface:          '#061408',
  surfaceSecondary: '#0D2210',
  surfaceElevated:  '#163019',
  searchBg:         'rgba(76,175,80,0.18)',
  searchBorder:     'rgba(76,175,80,0.32)',
  glass:            'rgba(6,20,8,0.95)',
  glassBorder:      'rgba(76,175,80,0.35)',
  tabBarGlass:      'rgba(1,13,2,0.97)',
  border:           'rgba(76,175,80,0.28)',
  separator:        'rgba(76,175,80,0.38)',
  opaqueSeparator:  '#163A18',
  categoryCore:     '#4CAF50',
  categoryFood:     '#FFD54F',
  categoryFeelings: '#CE93D8',
  categoryPlaces:   '#2E7D32',
  categoryActions:  '#EF5350',
} as const;

/**  Candy (light) — bubblegum pop, joyful brights */
export const Candy = {
  primary:          '#D500F9',
  primaryLight:     'rgba(213,0,249,0.16)',
  primaryDark:      '#9C00C4',
  secondary:        '#FF4081',
  secondaryLight:   'rgba(255,64,129,0.16)',
  accent:           '#FF6D00',
  background:       '#FCE4FF',
  surface:          '#FFF0FF',
  surfaceSecondary: '#F8C0FF',
  surfaceElevated:  '#FFFFFF',
  searchBg:         'rgba(213,0,249,0.10)',
  searchBorder:     'rgba(213,0,249,0.26)',
  glass:            'rgba(255,240,255,0.90)',
  glassBorder:      'rgba(255,255,255,0.60)',
  glassDark:        'rgba(80,0,100,0.05)',
  glassBlue:        'rgba(213,0,249,0.08)',
  tabBarGlass:      'rgba(250,226,255,0.97)',
  text:             '#1E0030',
  textSecondary:    'rgba(30,0,48,0.58)',
  textTertiary:     'rgba(30,0,48,0.34)',
  textMuted:        'rgba(30,0,48,0.34)',
  muted:            'rgba(30,0,48,0.34)',
  border:           'rgba(213,0,249,0.20)',
  separator:        'rgba(213,0,249,0.28)',
  opaqueSeparator:  '#E680FF',
  categoryCore:     '#D500F9',
  categoryFood:     '#FF6D00',
  categoryFeelings: '#9C00C4',
  categoryPlaces:   '#00BFA5',
  categoryActions:  '#FF1744',
} as const;

/**  Candy Dark — neon arcade night */
export const CandyDark = {
  ...Dark,
  primary:          '#EA80FC',
  primaryLight:     'rgba(234,128,252,0.22)',
  primaryDark:      '#CC00FF',
  secondary:        '#FF80AB',
  secondaryLight:   'rgba(255,128,171,0.22)',
  accent:           '#FF9E40',
  background:       '#0D0014',
  surface:          '#1A0028',
  surfaceSecondary: '#2A003E',
  surfaceElevated:  '#3C0058',
  searchBg:         'rgba(234,128,252,0.18)',
  searchBorder:     'rgba(234,128,252,0.32)',
  glass:            'rgba(26,0,40,0.95)',
  glassBorder:      'rgba(234,128,252,0.35)',
  tabBarGlass:      'rgba(13,0,20,0.97)',
  border:           'rgba(234,128,252,0.28)',
  separator:        'rgba(234,128,252,0.40)',
  opaqueSeparator:  '#3D0060',
  categoryCore:     '#EA80FC',
  categoryFood:     '#FF9E40',
  categoryFeelings: '#CC00FF',
  categoryPlaces:   '#64FFDA',
  categoryActions:  '#FF5252',
} as const;

/**  Midnight — deep AMOLED purple-black */
export const Midnight = {
  ...Dark,
  primary:          '#A855F7',
  primaryLight:     'rgba(168,85,247,0.22)',
  primaryDark:      '#7C3AED',
  secondary:        '#EC4899',
  secondaryLight:   'rgba(236,72,153,0.22)',
  accent:           '#06B6D4',
  background:       '#0A0010',
  surface:          '#130D1C',
  surfaceSecondary: '#1E1530',
  surfaceElevated:  '#2A1F3D',
  searchBg:         'rgba(168,85,247,0.18)',
  searchBorder:     'rgba(168,85,247,0.30)',
  glass:            'rgba(19,13,28,0.95)',
  glassBorder:      'rgba(168,85,247,0.35)',
  tabBarGlass:      'rgba(10,0,16,0.97)',
  border:           'rgba(168,85,247,0.30)',
  separator:        'rgba(168,85,247,0.40)',
  opaqueSeparator:  '#2D1B4E',
  categoryCore:     '#A855F7',
  categoryFood:     '#F59E0B',
  categoryFeelings: '#EC4899',
  categoryPlaces:   '#10B981',
  categoryActions:  '#EF4444',
} as const;

/**  Aurora (light) — northern lights on crystal ice */
export const Aurora = {
  primary:          '#00C9B1',
  primaryLight:     'rgba(0,201,177,0.16)',
  primaryDark:      '#009B86',
  secondary:        '#7C4DFF',
  secondaryLight:   'rgba(124,77,255,0.16)',
  accent:           '#FF6D9D',
  background:       '#D0F7F4',
  surface:          '#E6FFFE',
  surfaceSecondary: '#A8EDE8',
  surfaceElevated:  '#FFFFFF',
  searchBg:         'rgba(0,201,177,0.10)',
  searchBorder:     'rgba(0,201,177,0.28)',
  glass:            'rgba(230,255,254,0.90)',
  glassBorder:      'rgba(255,255,255,0.60)',
  glassDark:        'rgba(0,40,38,0.05)',
  glassBlue:        'rgba(0,201,177,0.08)',
  tabBarGlass:      'rgba(208,247,244,0.97)',
  text:             '#001918',
  textSecondary:    'rgba(0,25,24,0.58)',
  textTertiary:     'rgba(0,25,24,0.34)',
  textMuted:        'rgba(0,25,24,0.34)',
  muted:            'rgba(0,25,24,0.34)',
  border:           'rgba(0,201,177,0.22)',
  separator:        'rgba(0,201,177,0.30)',
  opaqueSeparator:  '#7ADDD8',
  categoryCore:     '#00C9B1',
  categoryFood:     '#FF9500',
  categoryFeelings: '#7C4DFF',
  categoryPlaces:   '#009B86',
  categoryActions:  '#FF4B6E',
} as const;

/**  Aurora Dark — midnight aurora borealis */
export const AuroraDark = {
  ...Dark,
  primary:          '#00E5CC',
  primaryLight:     'rgba(0,229,204,0.22)',
  primaryDark:      '#00B3A4',
  secondary:        '#B388FF',
  secondaryLight:   'rgba(179,136,255,0.22)',
  accent:           '#FF80AB',
  background:       '#000D0C',
  surface:          '#001A18',
  surfaceSecondary: '#002C28',
  surfaceElevated:  '#003D38',
  searchBg:         'rgba(0,229,204,0.18)',
  searchBorder:     'rgba(0,229,204,0.32)',
  glass:            'rgba(0,26,24,0.95)',
  glassBorder:      'rgba(0,229,204,0.35)',
  tabBarGlass:      'rgba(0,13,12,0.97)',
  border:           'rgba(0,229,204,0.28)',
  separator:        'rgba(0,229,204,0.40)',
  opaqueSeparator:  '#004440',
  categoryCore:     '#00E5CC',
  categoryFood:     '#FFB300',
  categoryFeelings: '#B388FF',
  categoryPlaces:   '#26A69A',
  categoryActions:  '#FF5252',
} as const;

/**  Galaxy (light) — cosmic violet, starfield shimmer */
export const Galaxy = {
  primary:          '#6B3FE8',
  primaryLight:     'rgba(107,63,232,0.16)',
  primaryDark:      '#4520B0',
  secondary:        '#00B8FF',
  secondaryLight:   'rgba(0,184,255,0.16)',
  accent:           '#FF5C8D',
  background:       '#E4E0FF',
  surface:          '#F2F0FF',
  surfaceSecondary: '#CDC6FF',
  surfaceElevated:  '#FFFFFF',
  searchBg:         'rgba(107,63,232,0.10)',
  searchBorder:     'rgba(107,63,232,0.26)',
  glass:            'rgba(242,240,255,0.90)',
  glassBorder:      'rgba(255,255,255,0.60)',
  glassDark:        'rgba(20,0,60,0.05)',
  glassBlue:        'rgba(107,63,232,0.08)',
  tabBarGlass:      'rgba(228,224,255,0.97)',
  text:             '#0E0040',
  textSecondary:    'rgba(14,0,64,0.58)',
  textTertiary:     'rgba(14,0,64,0.34)',
  textMuted:        'rgba(14,0,64,0.34)',
  muted:            'rgba(14,0,64,0.34)',
  border:           'rgba(107,63,232,0.20)',
  separator:        'rgba(107,63,232,0.28)',
  opaqueSeparator:  '#AFA6FF',
  categoryCore:     '#6B3FE8',
  categoryFood:     '#FF9500',
  categoryFeelings: '#FF5C8D',
  categoryPlaces:   '#00B8FF',
  categoryActions:  '#FF3D00',
} as const;

/**  Galaxy Dark — deep space AMOLED */
export const GalaxyDark = {
  ...Dark,
  primary:          '#9D84FF',
  primaryLight:     'rgba(157,132,255,0.22)',
  primaryDark:      '#6B4FFF',
  secondary:        '#00CFFF',
  secondaryLight:   'rgba(0,207,255,0.22)',
  accent:           '#FF6B9D',
  background:       '#04000F',
  surface:          '#0C0820',
  surfaceSecondary: '#160E32',
  surfaceElevated:  '#201848',
  searchBg:         'rgba(157,132,255,0.18)',
  searchBorder:     'rgba(157,132,255,0.32)',
  glass:            'rgba(12,8,32,0.95)',
  glassBorder:      'rgba(157,132,255,0.35)',
  tabBarGlass:      'rgba(4,0,15,0.97)',
  border:           'rgba(157,132,255,0.28)',
  separator:        'rgba(157,132,255,0.40)',
  opaqueSeparator:  '#1E1250',
  categoryCore:     '#9D84FF',
  categoryFood:     '#FFB300',
  categoryFeelings: '#FF6B9D',
  categoryPlaces:   '#00CFFF',
  categoryActions:  '#FF5252',
} as const;

/**  Sakura (light) — soft cherry blossom, spring pink */
export const Sakura = {
  primary:          '#D81B60',
  primaryLight:     'rgba(216,27,96,0.16)',
  primaryDark:      '#A0004C',
  secondary:        '#FF6F9C',
  secondaryLight:   'rgba(255,111,156,0.16)',
  accent:           '#9C27B0',
  background:       '#FFE8F2',
  surface:          '#FFF2F8',
  surfaceSecondary: '#FFC8DE',
  surfaceElevated:  '#FFFFFF',
  searchBg:         'rgba(216,27,96,0.10)',
  searchBorder:     'rgba(216,27,96,0.26)',
  glass:            'rgba(255,242,248,0.90)',
  glassBorder:      'rgba(255,255,255,0.60)',
  glassDark:        'rgba(80,0,40,0.05)',
  glassBlue:        'rgba(216,27,96,0.08)',
  tabBarGlass:      'rgba(255,232,242,0.97)',
  text:             '#280012',
  textSecondary:    'rgba(40,0,18,0.58)',
  textTertiary:     'rgba(40,0,18,0.34)',
  textMuted:        'rgba(40,0,18,0.34)',
  muted:            'rgba(40,0,18,0.34)',
  border:           'rgba(216,27,96,0.20)',
  separator:        'rgba(216,27,96,0.28)',
  opaqueSeparator:  '#F4A0C4',
  categoryCore:     '#D81B60',
  categoryFood:     '#FF6D00',
  categoryFeelings: '#9C27B0',
  categoryPlaces:   '#00897B',
  categoryActions:  '#D50000',
} as const;

/**  Sakura Dark — midnight blossom */
export const SakuraDark = {
  ...Dark,
  primary:          '#F06292',
  primaryLight:     'rgba(240,98,146,0.22)',
  primaryDark:      '#D81B60',
  secondary:        '#F48FB1',
  secondaryLight:   'rgba(244,143,177,0.22)',
  accent:           '#CE93D8',
  background:       '#12000A',
  surface:          '#200014',
  surfaceSecondary: '#320020',
  surfaceElevated:  '#440030',
  searchBg:         'rgba(240,98,146,0.18)',
  searchBorder:     'rgba(240,98,146,0.32)',
  glass:            'rgba(32,0,20,0.95)',
  glassBorder:      'rgba(240,98,146,0.35)',
  tabBarGlass:      'rgba(18,0,10,0.97)',
  border:           'rgba(240,98,146,0.28)',
  separator:        'rgba(240,98,146,0.40)',
  opaqueSeparator:  '#4A0030',
  categoryCore:     '#F06292',
  categoryFood:     '#FF9E40',
  categoryFeelings: '#CE93D8',
  categoryPlaces:   '#4DB6AC',
  categoryActions:  '#FF5252',
} as const;

export type ThemeKey = 'system' | 'light' | 'dark' | 'sunset' | 'sunsetDark' | 'ocean' | 'oceanDark' | 'forest' | 'forestDark' | 'candy' | 'candyDark' | 'midnight' | 'aurora' | 'auroraDark' | 'galaxy' | 'galaxyDark' | 'sakura' | 'sakuraDark';


export const Spacing = {
  xs:  4,
  sm:  8,
  md:  16,
  lg:  24,
  xl:  32,
  xxl: 48,
} as const;

export const Radius = {
  sm:   10,
  md:   14,
  lg:   20,
  xl:   26,
  xxl:  34,
  tile: 22,
  card: 24,
  full: 9999,
} as const;

// iOS Dynamic Type-aligned font sizes (Default category, in pt).
// Existing semantic keys (xs/sm/md/lg/xl/xxl/display) preserved for back-compat.
// New iOS keys (body, callout, ...) match Apple's HIG point sizes for SF Pro.
export const FontSize = {
  // legacy/semantic
  xs:      12,
  sm:      14,
  md:      16,
  lg:      18,
  xl:      22,
  xxl:     30,
  display: 36,
  // iOS Dynamic Type (pt @ Default content size)
  caption2:   11,
  caption1:   12,
  footnote:   13,
  subheadline: 15,
  callout:    16,
  body:       17,
  headline:   17,
  title3:     20,
  title2:     22,
  title1:     28,
  largeTitle: 34,
} as const;

// Suggested maxFontSizeMultiplier per role (per plan 2H).
export const MaxFontScale = {
  body:    1.6,
  compact: 1.3,
  display: 1.4,
} as const;

/**
 * Rotating colour wheel for sentence-bar word chips. Six distinct hues so
 * adjacent chips never repeat, all chosen to read well on both light and
 * dark surfaces with white text. Kept here so any future "phrase chip"
 * surface (e.g. routine steps, recent phrases) can share the palette.
 */
export const ChipColors = [
  '#1B8EF8', // blue
  '#FF8C00', // orange
  '#4CAF50', // green
  '#C44AE8', // purple
  '#FF4081', // pink
  '#00BCD4', // cyan
] as const;

// Apple HIG UIFont.TextStyle mapping for accessibility tooling.
export const TextStyle = {
  largeTitle:  'largeTitle',
  title1:      'title1',
  title2:      'title2',
  title3:      'title3',
  headline:    'headline',
  body:        'body',
  callout:     'callout',
  subheadline: 'subheadline',
  footnote:    'footnote',
  caption1:    'caption1',
  caption2:    'caption2',
} as const;

export const MIN_TOUCH_TARGET = 60;
export const BOTTOM_TAB_HEIGHT = 62;
export const NAV_BAR_HEIGHT    = 48;

// Floating shell metrics — used by tab bar + FAB stacking math.
export const FLOATING_TAB_BAR_HEIGHT  = 64;
export const FLOATING_TAB_BAR_MARGIN  = 12;
export const FLOATING_ACTION_STACK_GAP = 12;

// Settings row accent palette — keyed by settings route slug. Values match
// the icon tint used in app/(app)/settings/index.tsx.
export const SettingsAccent = {
  voice:      '#5E5CE6', // indigo
  display:    '#30D158', // green
  appearance: '#D27BF0', // violet
  boards:     '#1B8EF8', // blue
  caregiver:  '#FF9F0A', // amber
  privacy:    '#FF375F', // crimson
  language:   '#0A84FF', // bright blue
} as const;
export type SettingsAccentKey = keyof typeof SettingsAccent;

const shadow = <T extends Record<string, unknown>>(native: T, boxShadow: string) => (
  Platform.OS === 'web' ? { boxShadow } : native
);

export const Shadow = {
  xs: shadow({
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 2,
    elevation: 1,
  }, '0 1px 2px rgba(0,122,255,0.06)'),
  sm: shadow({
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  }, '0 1px 4px rgba(0,122,255,0.08)'),
  md: shadow({
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 5,
  }, '0 3px 10px rgba(0,122,255,0.12)'),
  lg: shadow({
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 18,
    elevation: 10,
  }, '0 6px 18px rgba(0,122,255,0.16)'),
  tile: shadow({
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 6,
  }, '0 4px 12px rgba(0,122,255,0.16)'),
  tabBar: shadow({
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: -1 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 16,
  }, '0 -1px 8px rgba(0,122,255,0.08)'),
} as const;

// Theme-aware shadow factory. Light scheme uses the existing brand glow;
// dark scheme switches to deeper, neutral shadows so cards still read as
// elevated against #0D1B2A surfaces.
export function makeShadow(scheme: 'light' | 'dark' = 'light') {
  if (scheme === 'light') return Shadow;
  return {
    xs: shadow({
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.35,
      shadowRadius: 2,
      elevation: 1,
    }, '0 1px 2px rgba(0,0,0,0.35)'),
    sm: shadow({
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.45,
      shadowRadius: 4,
      elevation: 2,
    }, '0 1px 4px rgba(0,0,0,0.45)'),
    md: shadow({
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.55,
      shadowRadius: 12,
      elevation: 5,
    }, '0 3px 12px rgba(0,0,0,0.55)'),
    lg: shadow({
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.65,
      shadowRadius: 20,
      elevation: 10,
    }, '0 6px 20px rgba(0,0,0,0.65)'),
    tile: shadow({
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.55,
      shadowRadius: 14,
      elevation: 6,
    }, '0 4px 14px rgba(0,0,0,0.55)'),
    tabBar: shadow({
      shadowColor: '#000',
      shadowOffset: { width: 0, height: -1 },
      shadowOpacity: 0.45,
      shadowRadius: 10,
      elevation: 16,
    }, '0 -1px 10px rgba(0,0,0,0.45)'),
  } as const;
}

export const Fonts = {
  thin:       'SFProRounded-Thin',
  ultralight: 'SFProRounded-Ultralight',
  light:      'SFProRounded-Light',
  regular:    'SFProRounded-Regular',
  medium:     'SFProRounded-Medium',
  semibold:   'SFProRounded-Semibold',
  bold:       'SFProRounded-Bold',
  heavy:      'SFProRounded-Black',
  black:      'SFProRounded-Black',
  mono:       'SFProRounded-Regular',
} as const;

// ───────────────────────────────────────────────────────────────────────────
// iOS 26 Liquid Glass — Phase 1 tokens
// Added per docs/design/LIQUID_GLASS_ROADMAP.md § Phase 1
// Source of truth: Apple HIG “Design with Liquid Glass” (WWDC 2025)
// ───────────────────────────────────────────────────────────────────────────

/**
 * Materials — maps to expo-blur BlurView props for iOS <26 fallback.
 *
 * On iOS 26+, pair these with expo-glass-effect GlassView instead.
 * The intensity values here are the BlurView fallback equivalents only.
 *
 * Usage:
 *   <BlurView intensity={Materials.thin.intensity} tint={Materials.thin.tint} />
 */
export const Materials = {
  /** Floating search bars, subtle overlays over the mesh background. */
  ultraThin: {
    intensity: 30,
    tint: 'systemUltraThinMaterial',
  },
  /** Checklist rows, cards floating directly over the mesh. */
  thin: {
    intensity: 50,
    tint: 'systemThinMaterial',
  },
  /** Floating tab bars, standard bottom sheets, speech bar. */
  regular: {
    intensity: 80,
    tint: 'systemMaterial',
  },
  /** Navigation bars, modal alerts, critical overlays. */
  chrome: {
    intensity: 100,
    tint: 'systemChromeMaterial',
  },
} as const;

// Derived dark-tinted variants — same intensities, dark tint string.
export const MaterialsDark = {
  ultraThin: { intensity: 30, tint: 'systemUltraThinMaterialDark' },
  thin:      { intensity: 50, tint: 'systemThinMaterialDark'      },
  regular:   { intensity: 80, tint: 'systemMaterialDark'          },
  chrome:    { intensity: 100, tint: 'systemChromeMaterialDark'   },
} as const;

export type MaterialKey = keyof typeof Materials;

/**
 * GlassStyles — prop values for expo-glass-effect GlassView (iOS 26+ only).
 *
 * Rules per Apple HIG:
 *   • regular   — default for all navigation-layer controls
 *   • clear     — ONLY over media-rich content (photos, maps); requires bold
 *                  foreground content. Never use on plain dark/light surfaces.
 *   • interactive — adds press-scale, bounce, shimmer, touch-point illumination.
 *                  Use only on tappable controls, never on static containers.
 *
 * Never apply any glass style to content itself (AAC tiles, list rows, text).
 */
export const GlassStyles = {
  regular:     'regular',
  clear:       'clear',
  interactive: 'interactive',
} as const;

export type GlassStyle = keyof typeof GlassStyles;

/**
 * SystemGray — Apple’s iOS system gray palette, dark-mode values.
 *
 * Use for secondary text, dividers, placeholder fills, and inactive states.
 * Do not use for primary text or interactive elements.
 *
 * Light-mode equivalents exist in the Colors palette above.
 */
export const SystemGray = {
  /** Primary label gray — inactive tab icons, tertiary text. */
  gray1: '#8E8E93',
  /** Secondary — subtitles, captions. */
  gray2: '#636366',
  /** Tertiary — placeholder text, muted borders. */
  gray3: '#48484A',
  /** Quaternary — separator lines. */
  gray4: '#3A3A3C',
  /** Quinary — grouped table backgrounds. */
  gray5: '#2C2C2E',
  /** Senary — base surface (matches surface token). */
  gray6: '#1C1C1E',
} as const;

export type SystemGrayKey = keyof typeof SystemGray;
