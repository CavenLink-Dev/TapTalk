# TapTalk Integration Status

## Source parity checklist

| Source path | TapTalk path | Status | Notes |
| --- | --- | --- | --- |
| `C:\Users\louie\ndis_app_link\src\pages\` | `C:\Users\louie\TapTalk\web\src\pages\` | copied | 52 files vs 52 files with matching filenames (including `VocaLogin.jsx`, `VocaShiftNotes.jsx`) |
| `C:\Users\louie\ndis_app\app\(app)\` | `C:\Users\louie\TapTalk\app\(aac)\` | copied + wired | 51 source screens present in `(aac)` with one TapTalk-only route (`care.tsx`) for practitioner handoff |
| `C:\Users\louie\ndis_app\lib\` | `C:\Users\louie\TapTalk\lib\` | copied | 45 files vs 45 files with matching filenames |
| `C:\Users\louie\ndis_app\store\` | `C:\Users\louie\TapTalk\store\` | copied | `appStore.ts` present in both projects |
| `C:\Users\louie\ndis_app\components\` | `C:\Users\louie\TapTalk\components\` | copied | 25 files vs 25 files with matching filenames |
| `C:\Users\louie\ndis_app\constants\` | `C:\Users\louie\TapTalk\constants\` | copied | 4 files vs 4 files with matching filenames |

## Runtime integration rule

- TapTalk is the only runtime app for Expo Go.
- `TapTalk/web` remains a parity reference for exported prototype behavior and copy.
- No WebView dependency for care role runtime; use native stacks in `app/(worker)`, `app/(business)`, and `app/(practitioner)`.

## Current integration focus

- Replace stale `/(app)/` routes with `/(aac)/` paths.
- Keep practitioner landing in AAC first, then allow opening native practitioner tools from AAC.
- Continue closing native care-stack parity for worker, business, and practitioner flows.
