# design_taptalk — MOVED

This folder has been fully integrated into the app and docs.

**Everything has moved:**

| Was here | Now at |
|---|---|
| `assets/wordmark-static.svg` | `assets/brand/wordmark-static.svg` |
| `assets/tile-mark.svg` | `assets/brand/tile-mark.svg` |
| `assets/app-icon-*.svg/png` | `assets/brand/` + `assets/icon/` |
| `assets/notification-icon.*` | `assets/brand/` |
| `colors_and_type.css` | `docs/design/colors_and_type.css` |
| `brand-mesh.css` | `docs/design/brand-mesh.css` |
| `README.md` | `docs/design/README.md` |
| `SKILL.md` | `docs/design/SKILL.md` |
| `deliverables/` | `docs/design/deliverables/` |
| `preview/` | `docs/design/preview/` |

**App-side integration files created:**
- `constants/designBridge.ts` — all tokens as typed TS constants
- `constants/ds.ts` — barrel export
- `components/LoadingScreen.tsx` — deliverable 03
- `components/SuccessAnimation.tsx` — deliverable 05
- `components/ErrorAnimation.tsx` — deliverable 06
- `components/PullToRefreshIndicator.tsx` — deliverable 04

**This folder is safe to delete.**
