# WiFi Guard implementation plan

## Product approach

WiFi Guard is a passive Android-compatible Expo app. It imports authorized Wi-Fi scan exports in CSV or JSON format, runs the detector locally, shows explainable findings, includes an offline demo, and exports the current result as JSON. It does not join networks, transmit frames, deauthenticate clients, probe captive portals, or collect credentials.

## Design: Forensic Paper

- **Design movement:** annotated incident-report stationery translated into a compact field console.
- **Core principles:** traceable evidence, calm risk communication, readable one-handed controls, and clear separation between observations and conclusions.
- **Color philosophy:** warm paper surfaces reduce alarm fatigue; ink colors carry hierarchy; burgundy marks high-risk evidence; teal identifies safe actions and verified context.
- **Layout paradigm:** a vertical case file with a masthead, scan summary, stacked evidence cards, and a persistent action rail rather than a centered dashboard grid.
- **Signature elements:** ruled paper dividers, numbered evidence markers, and burgundy severity stamps.
- **Interaction philosophy:** every action states what changes locally; demo and import remain separate; findings expose their evidence inline.
- **Animation:** use short opacity/translate transitions only for new findings; no decorative motion that competes with risk labels.
- **Typography system:** Source Sans 3-style system fallback with compact uppercase labels, large ink headlines, and comfortable evidence copy.
- **Brand essence:** a field notebook for checking whether nearby Wi-Fi deserves trust. Personality: observant, restrained, accountable.
- **Brand voice:** headlines are direct; actions are specific. Examples: “Read the signal before you join.” and “Show evidence.”
- **Wordmark & logo:** a paper tab with three burgundy signal arcs and a teal verification tick.
- **Signature brand color:** evidence burgundy `#8B1E3F`.

## Project structure

- `app/(tabs)/index.tsx`: the single-screen detector interface and local interaction state.
- `lib/detector.ts`: CSV/JSON parsing, observation normalization, and explainable rule evaluation.
- `tests/detector.test.ts`: deterministic parser and rule coverage.
- `assets/images/*`: square launcher and splash identity for Android and Expo preview.
- `README.md`: setup and usage notes for the delivered app.

## Dependencies and serving

The fixed Expo Router/React Native/TypeScript starter remains in place. `expo-document-picker`, `expo-file-system`, and `expo-sharing` provide local file import and JSON export. No backend endpoint is needed for scan analysis; the managed starter API remains available but is not used by this feature. Metro and API continue on the fixed ports supplied by the Mobile template.
