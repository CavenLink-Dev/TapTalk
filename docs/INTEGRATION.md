# TapTalk Integration Status

## Source parity checklist

| Source path | TapTalk path | Status | Notes |
| --- | --- | --- | --- |
| `C:\Users\louie\ndis_app_link\src\pages\` | Native TapTalk care/auth routes | reference only | The exported web source remains outside the runtime path; native routes own the final app behavior |
| `C:\Users\louie\ndis_app\app\(app)\` | `C:\Users\louie\TapTalk\app\(aac)\` | copied + wired | 51 source screens present in `(aac)` with one TapTalk-only route (`care.tsx`) for practitioner handoff |
| `C:\Users\louie\ndis_app\lib\` | `C:\Users\louie\TapTalk\lib\` | copied | 45 files vs 45 files with matching filenames |
| `C:\Users\louie\ndis_app\store\` | `C:\Users\louie\TapTalk\store\` | copied | `appStore.ts` present in both projects |
| `C:\Users\louie\ndis_app\components\` | `C:\Users\louie\TapTalk\components\` | copied | 25 files vs 25 files with matching filenames |
| `C:\Users\louie\ndis_app\constants\` | `C:\Users\louie\TapTalk\constants\` | copied | 4 files vs 4 files with matching filenames |

## Runtime integration rule

- TapTalk is the only runtime app for Expo Go.
- `C:\Users\louie\ndis_app_link\src` remains the visual/source reference for exported auth and care screens.
- No WebView dependency for care role runtime; use native stacks in `app/(worker)`, `app/(business)`, and `app/(practitioner)`.

## Current integration focus

- Replace stale `/(app)/` routes with `/(aac)/` paths.
- Keep practitioner landing in AAC first, then allow opening native practitioner tools from AAC.
- Continue closing native care-stack parity for worker, business, and practitioner flows.
