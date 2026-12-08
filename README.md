# WiFi Guard

WiFi Guard is an Android-compatible Expo app for reviewing authorized Wi-Fi scan exports. It imports CSV or JSON locally, analyzes SSIDs, BSSIDs, channels, signal strength, and security types, then presents explainable evidence for evil-twin and social-engineering indicators.

The app is passive by design. It does not join networks, transmit wireless frames, deauthenticate clients, probe captive portals, or collect credentials. The included demonstration scan is offline, and results can be exported as JSON through the device share sheet.

## Development

Run `pnpm check`, `pnpm lint`, and `pnpm test -- --run tests/detector.test.ts` for the deterministic validation set. The managed Mobile project uses the fixed Expo Metro listener on port 8081 and the starter API listener on port 3000. Preview can be opened from the project dashboard, and Android APK/AAB builds are started from the dashboard after the checkpoint is saved.
