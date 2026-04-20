# Spec: Vega WebView IAP Demo App

## Objective

A demo app for Vega OS (Fire TV) that demonstrates WebView-based IAP integration. The app lets a user:
1. View available subscription plans
2. Subscribe to a plan (triggers Amazon IAP purchase flow)
3. Cancel an active subscription
4. See real-time debug logs of all IAP bridge calls in an on-screen terminal panel

**Target audience:** Amazon Solution Engineers demoing IAP to Fire TV partners (U-NEXT, Hulu JP, DMM, etc.)

**Why WebView?** Many partners already have web-based storefronts. This demo proves IAP works through a WebView bridge without requiring native RN UI for the store.

## Tech Stack

- **Runtime:** React Native on Vega OS (KeplerScript 2.0)
- **WebView:** `@amazon-devices/webview` ^3.3.0
- **IAP SDK:** `@amazon-devices/keplerscript-appstore-iap-lib` ^2.12.0
- **UI:** Single HTML file loaded via `file:///pkg/assets/html/store.html`
- **Bridge:** `postMessage` (Web→RN) + `injectJavaScript` (RN→Web)
- **Device:** Callie (Fire TV Stick HD), Vega OS 1.1 Release 14

## Commands

```
Build debug:   npm run build:debug
Build release: npm run build:release
Deploy:        Vega Studio VS Code extension → Play button
```

## Project Structure

```
vega-webview-iap-demo/
├── src/
│   └── App.tsx              → RN shell: WebView + IAP bridge
├── assets/
│   └── html/
│       └── store.html       → Store UI + debug log panel
├── manifest.toml            → Vega package manifest
├── package.json             → Dependencies + kepler config
├── app.json                 → Component ID registration
├── index.js                 → Entry point + LogBox suppression
├── tsconfig.json            → TypeScript config
├── metro.config.js          → Metro bundler config
└── SPEC.md                  → This file
```

## Architecture

```
┌─────────────────────────────────────────────────┐
│                   TV Screen                      │
│  ┌──────────────────────┬──────────────────────┐ │
│  │                      │                      │ │
│  │   Store UI (70%)     │  Debug Log (30%)     │ │
│  │                      │                      │ │
│  │  [Subscribe cards]   │  > getUserData...    │ │
│  │  [Active plan]       │  < userData: {...}   │ │
│  │  [Cancel button]     │  > purchase(sku)     │ │
│  │                      │  < receipt: {...}    │ │
│  │                      │  > notifyFulfill...  │ │
│  └──────────────────────┴──────────────────────┘ │
└─────────────────────────────────────────────────┘

Bridge flow:
  store.html  ──postMessage──→  App.tsx  ──SDK call──→  IAP Service
  store.html  ←─__iapCallback─  App.tsx  ←─response──  IAP Service
```

## UI Layout

**Left panel (70%):** Store UI
- Header: app title + subscription status badge
- Subscription cards: Basic ($4.99), Standard ($9.99), Premium ($14.99)
- Each card shows: title, price, description, trial badge or "Current Plan"
- Active subscription shows a **Cancel** button
- D-pad navigable: cards are focusable, Enter to select

**Right panel (30%):** Debug Terminal
- Dark terminal-style panel with monospace font
- Auto-scrolls to bottom
- Each log entry: timestamp + direction arrow + action + payload summary
- Color-coded: green for success, red for errors, yellow for requests
- Shows the raw bridge traffic so partners can see exactly what's happening

## IAP Flows

### Subscribe
1. User navigates to a subscription card, presses Enter
2. Web sends `iapRequest('purchase', {sku})` via postMessage
3. RN receives in `onMessage`, calls `PurchasingService.purchase(sku)`
4. IAP SDK shows system purchase dialog
5. On success: RN sends result back via `__iapCallback`
6. Web updates UI: card shows "Current Plan", status badge updates
7. RN calls `notifyFulfillment(receiptId, 'FULFILLED')`

### Cancel
1. User navigates to active subscription card, presses Enter
2. Web sends `iapRequest('cancelSubscription', {sku, receiptId})`
3. RN receives, calls `PurchasingService.cancelSubscription(sku)`
4. On success: Web updates UI, removes "Current Plan" badge

### Fallback (IAP unavailable)
- If bridge doesn't connect in 3s → render fallback catalog
- If IAP SDK calls fail → show error in debug panel + toast
- Cards still render but purchases show error toast

## Code Style

```typescript
// RN side: functional components, hooks, try/catch for SDK calls
const onMessage = useCallback(async (event: any) => {
  const msg = JSON.parse(event.nativeEvent.data);
  try {
    const result = await PurchasingService.purchase(msg.payload.sku);
    sendToWeb(msg.action, result);
  } catch (e: any) {
    sendToWeb(msg.action, null, e.message);
  }
}, []);
```

```javascript
// Web side: plain JS, no framework, postMessage bridge
function iapRequest(action, payload) {
  logToTerminal('→', action, payload);
  window.ReactNativeWebView.postMessage(JSON.stringify({
    type: 'iap_request', action, payload: payload || {}
  }));
}
```

## Testing Strategy

**On-device testing only** (no unit test framework for Vega RN apps):
1. Build + deploy via Vega Studio
2. Verify each flow visually + via debug panel
3. Check ADB logs for errors: `adb shell 'loggingctl log -f' | grep webviewiapdemo`

**Test matrix:**
| Flow | Expected (IAP working) | Expected (IAP broken - current state) |
|------|----------------------|--------------------------------------|
| App launch | Store loads, products from SDK | Store loads, fallback catalog after 3s |
| Subscribe | System dialog → success → UI update | Error toast + debug log entry |
| Cancel | Confirmation → success → UI update | Error toast + debug log entry |
| Debug panel | Shows all bridge traffic | Shows all bridge traffic + errors |

## Boundaries

- **Always:** Use `allowFileAccess={true}` and `domStorageEnabled={true}` on WebView. Use `require()` not `import` for native modules. Handle IAP failures gracefully.
- **Ask first:** Adding new IAP actions, changing manifest modules, modifying package.json dependencies.
- **Never:** Hardcode real SKUs (use `com.demo.*` prefix). Call IAP SDK directly from WebView. Remove the fallback catalog.

## Success Criteria

1. App launches on Callie without crashes
2. Store UI renders with subscription cards (fallback catalog OK)
3. Tapping a card triggers IAP purchase flow (or shows error if SDK unavailable)
4. Active subscription shows "Current Plan" + Cancel option
5. Debug panel shows timestamped log of every bridge call and response
6. D-pad navigation works across cards and between panels
7. All bridge traffic is visible in the debug terminal

## Open Questions

None — proceeding with implementation.
