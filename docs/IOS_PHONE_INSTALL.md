# Install VocaLink on your iPhone (SDK 54)

This project uses **Expo SDK 54** (`expo ~54.0.34`). Your phone does not need a different SDK — the build targets SDK 54 automatically.

## What you need

1. **Apple Developer account** ($99/year) — required for installing a custom app on a physical iPhone (not TestFlight-only; internal/ad hoc install).
2. **EAS CLI** logged in as `cavenlink` (`npx eas whoami`).
3. **iPhone connected to the same Apple ID** you use for development.

## One-time setup (run in PowerShell)

```powershell
cd C:\Users\louie\ndis_app

# 1. Register your iPhone with Expo (opens a page on the phone to install a profile)
npx eas device:create

# 2. Start the iOS build — MUST be interactive (sign in to Apple when prompted)
npx eas build --platform ios --profile preview
```

When prompted:

- Choose **Let Expo handle credentials** (recommended first time).
- Sign in with your **Apple Developer** Apple ID.
- Select your **team** if asked.

Build takes ~15–25 minutes. When it finishes, open the link in the terminal or on [expo.dev](https://expo.dev/accounts/cavenlink/projects/vocalink/builds) and install the `.ipa` on your iPhone (Safari → Install).

## After install

- First launch: allow notifications, camera, etc. if prompted.
- Log in with your Supabase test account.
- Test: symbol board, tap-to-speak, settings.

## If build fails

- Open the build log on Expo → find the red step (often **Credentials** or **Fastlane**).
- Re-run step 2 in an **interactive** terminal (not CI) so EAS can create certificates.

## Android note

The Android preview build failed at Gradle (`87e4d527`). iOS is independent — fix Android later if needed.

## Quick dev alternative (after first iOS dev build)

If you use the `development` profile instead of `preview`, install the dev client once, then:

```powershell
npx expo start --dev-client
```

Scan the QR code from the dev client app. Use `preview` for a standalone app without Metro running.
