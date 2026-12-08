# WiFi Guard delivery outcomes

## Passive scan import and local analysis

- [x] The Android-compatible app imports authorized Wi-Fi scan data from CSV and JSON files.
- [x] The app analyzes SSIDs, BSSIDs, signal strength, channels, and security types locally on the device.
- [x] The app does not join networks, transmit frames, deauthenticate clients, probe captive portals, or collect credentials.

## Explainable findings

- [x] The app detects open clones of secured networks and inconsistent security profiles.
- [x] The app flags duplicate SSIDs and potentially suspicious nearby access points.
- [x] The app identifies generic or social-engineering-themed SSID names.
- [x] The app highlights locally administered BSSIDs as contextual evidence.
- [x] The app displays findings by severity with supporting evidence and plain-language explanations.

## Offline demo and export

- [x] The app provides sample scan data and a safe offline demonstration mode.
- [x] The app provides JSON export of the current analysis results.
- [x] The interface clearly communicates that the app is passive and does not perform disruptive or credential-collection actions.

## Delivery quality

- [x] The app uses the approved Forensic Paper visual direction with readable portrait, one-handed layouts.
- [x] Native branding assets are present for the launcher, splash, Android adaptive icon, and web favicon.
- [x] TypeScript checks and deterministic detector tests pass before checkpointing.
