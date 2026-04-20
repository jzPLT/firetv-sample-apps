# Vega WebView IAP Demo — Test-Driven Fix Plan

## Problem
App launches on Callie (OS 1.1 day60) but shows error on screen.
Error is likely: IAP `PurchasingService` or `WebView` native module not resolving at runtime.

## Architecture
```
index.js → AppRegistry.registerComponent("com.example.vega.webviewiapdemo.main")
  → App.tsx → ErrorBoundary → AppContent
    → WebView (loads file:///pkg/assets/html/store.html)
    → IAP bridge (postMessage ↔ PurchasingService)
```

## Test Levels (run in order, each must pass before next)

### Level 0: Bare RN (PASSED ✅)
- Just View + Text, no imports
- Confirms: manifest, app.json, stem-init, Hermes runtime

### Level 1: React Native core components
- View, Text, ScrollView, TouchableOpacity, StyleSheet
- Confirms: RN core rendering pipeline

### Level 2: WebView only
- Import @amazon-devices/webview
- Load inline HTML (not file:// — eliminates asset path variable)
- Confirms: WebView native module links correctly

### Level 3: WebView with file:// asset
- Load file:///pkg/assets/html/store.html
- Confirms: asset bundling and file:// URI resolution

### Level 4: IAP module import only
- Import PurchasingService, call getUserData()
- Display result or error on screen
- Confirms: IAP native module links correctly

### Level 5: Full app
- WebView + IAP bridge
- postMessage round-trip test

## Implementation
Each level = a separate App.tsx that gets swapped in, built, deployed, verified.
On failure: the failing level identifies the broken component.
On success: advance to next level.

## Files
- src/tests/Level1.tsx
- src/tests/Level2.tsx
- src/tests/Level3.tsx
- src/tests/Level4.tsx
- src/tests/Level5.tsx (= full app)
- src/App.tsx (imports current test level)
