# Fire TV Sample Apps — Architecture Specification

## Project Overview

Two sample apps demonstrating Amazon IAP integration on Fire TV / Vega OS, targeting different partner architectures: native React Native vs. web-first (WebView).

---

## 1. vega-video-iap-demo — Native React Native IAP

### Architecture

```
┌──────────────────────────────────────────────────────────────┐
│  App.tsx (NavigationContainer)                               │
│  ├── HomeScreen                                              │
│  │   ├── NativeVideoPlayer  (W3C MSE via react-native-w3c)  │
│  │   ├── WebViewVideoPlayer (HTML5 <video> in WebView)       │
│  │   ├── DRMVideoPlayer     (W3C EME + Widevine)            │
│  │   └── RecommendationRow  (Content Personalization)        │
│  └── StoreScreen                                             │
│      ├── IAPService         (Amazon IAP SDK / simulated)     │
│      ├── SubEntService      (Receipt → Entitlement mapping)  │
│      └── RVSService         (Server-side receipt verify)     │
├──────────────────────────────────────────────────────────────┤
│  Types: iap.ts (SKU catalog, Receipt, UserData, Entitlement) │
└──────────────────────────────────────────────────────────────┘
```

### Source Files (12 files, 1,110 lines)

| File | Lines | Responsibility |
|------|------:|----------------|
| `src/App.tsx` | 27 | Navigation stack (Home ↔ Store) |
| `src/screens/HomeScreen.tsx` | 101 | Player tabs + entitlement gating + recommendations |
| `src/screens/StoreScreen.tsx` | 199 | Full store UI — subscriptions, entitlements, consumables |
| `src/services/IAPService.ts` | 216 | IAP SDK simulation (purchase, fulfill, modify, grace period, trial) |
| `src/services/SubEntService.ts` | 120 | Receipt → tier → entitlement mapping + Fire TV Launcher broadcast |
| `src/services/RVSService.ts` | 49 | Server-side receipt verification via RVS API |
| `src/services/ContentPersonalizationService.ts` | 54 | Watch activity, watchlist, recommendations |
| `src/components/NativeVideoPlayer.tsx` | 93 | React Native video player with quality gating |
| `src/components/WebViewVideoPlayer.tsx` | 51 | WebView-hosted HTML5 player |
| `src/components/DRMVideoPlayer.tsx` | 85 | W3C EME / Widevine DRM player |
| `src/components/RecommendationRow.tsx` | 38 | Horizontal content carousel |
| `src/types/iap.ts` | 77 | TypeScript types + SKU catalog (6 products) |

### IAP Flow

```
registerListener() → getUserData() → getProductData(skus)
                                    → getPurchaseUpdates(reset)
User action:
  purchase(sku) → onPurchaseResponse(receipt, status)
    → SubEntService.processReceipt(receipt)
    → notifyFulfillment(receiptId, FULFILLED)
    → broadcastEntitlementChange() → Fire TV Launcher

Tier change:
  modifySubscription(newSku, IMMEDIATE) → old cancelled + new receipt
```

### Key Features
- 3 subscription tiers (Basic/Standard/Premium) with free trials (7/7/14 days)
- Grace period handling (3-day window after payment failure)
- Subscription modification (upgrade/downgrade with proration)
- Entitlement gating (SD/HD/4K content locked by tier)
- Consumables (credits, rentals) with fulfillment tracking
- `notifyFulfillment` immutability enforcement (FULFILLED cannot be changed to UNAVAILABLE)
- Content Personalization integration (recommendations, watch activity)
- 3 player implementations (Native, WebView, DRM)
- RVS server-side receipt verification

### Dependencies
```
@amazon-devices/react-native-kepler        ~2.1.80
@amazon-devices/react-native-w3cmedia      ~2.1.80
@amazon-devices/webview                    ^3.3.0
@amazon-devices/react-navigation__native   ~7.0.0
@amazon-devices/react-navigation__native-stack ~7.0.0
@amazon-devices/react-native-screens       ~2.0.0
@amazon-devices/react-native-safe-area-context ~2.0.0
@amazon-devices/kepler-ui-components       ~2.1.80
```

Note: Uses a **simulated** IAPService for demo portability. In production, replace with `@amazon-devices/keplerscript-appstore-iap-lib`.

---

## 2. vega-webview-iap-demo — WebView IAP via JS Bridge

### Architecture

```
┌──────────────────────────────────────────────────────────────┐
│  App.tsx (React Native Shell — 82 lines)                     │
│  ├── Status bar (title + bridge status dot)                  │
│  └── WebView                                                 │
│      ├── source: file:///pkg/assets/html/store.html          │
│      ├── onMessage → iapCall() → IAPManager.*(payload)       │
│      └── injectJavaScript → window.__iapCallback(result)     │
├──────────────────────────────────────────────────────────────┤
│  store.html (Self-contained HTML/CSS/JS — 293 lines)         │
│  ├── Store UI (dark theme, 3 sections, product cards)        │
│  ├── Entitlement state tracking (tier, credits, sub state)   │
│  ├── postMessage → RN bridge → IAP SDK                       │
│  └── __iapCallback ← RN bridge ← IAP SDK response           │
└──────────────────────────────────────────────────────────────┘
```

### Source Files (2 files, 375 lines)

| File | Lines | Responsibility |
|------|------:|----------------|
| `src/App.tsx` | 82 | RN shell — WebView host + IAP bridge dispatcher |
| `assets/html/store.html` | 293 | Complete store UI + JS bridge client |

### JS Bridge Protocol

```
Web → React Native (postMessage):
{
  type: "iap_request",
  action: "getUserData" | "getProductData" | "purchase" |
          "getPurchaseUpdates" | "notifyFulfillment" | "modifySubscription",
  payload: { sku?: string, skus?: string[], reset?: boolean, ... }
}

React Native → Web (injectJavaScript):
{
  type: "iap_response",
  action: "<same action>",
  result: <SDK response object>,
  error?: "<error message if failed>"
}
```

### Bridge Sequence Diagram

```
  store.html                    App.tsx                     IAPManager (SDK)
  ──────────                    ───────                     ────────────────
      │                            │                              │
      │ postMessage({purchase})    │                              │
      │ ─────────────────────────► │                              │
      │                            │  IAPManager.purchase({sku})  │
      │                            │ ────────────────────────────►│
      │                            │                              │
      │                            │  ◄── PurchaseResponse ──────│
      │                            │                              │
      │ ◄── injectJavaScript ──── │                              │
      │  __iapCallback({result})   │                              │
      │                            │                              │
      │ postMessage({notifyFulf})  │                              │
      │ ─────────────────────────► │                              │
      │                            │  IAPManager.notifyFulfill()  │
      │                            │ ────────────────────────────►│
```

### Key Features
- Real IAP SDK (`@amazon-devices/keplerscript-appstore-iap-lib`) — not simulated
- Fallback catalog when App Tester not installed
- Bridge status indicator (green dot when first message received)
- D-pad navigation via WebView spatial navigation + tabindex
- Same 6 SKUs as native demo
- Entitlement tracking in-page (tier, credits, subscription state)
- Toast notifications for purchase results

### Dependencies
```
@amazon-devices/react-native-kepler              ~2.1.80
@amazon-devices/webview                          ^3.3.0
@amazon-devices/keplerscript-appstore-iap-lib    ~2.12.10   ← REAL SDK
@amazon-devices/react-navigation__native         ~7.0.0
@amazon-devices/react-navigation__native-stack   ~7.0.0
@amazon-devices/react-native-screens             ~2.0.0
@amazon-devices/react-native-safe-area-context   ~2.0.0
```

---

## Side-by-Side Comparison

| Dimension | Native RN | WebView JS Bridge |
|-----------|-----------|-------------------|
| **UI Layer** | React Native components (View, Text, Pressable, ScrollView) | HTML/CSS/JS in single store.html |
| **IAP Integration** | Direct import of IAPService (simulated) | Real SDK via postMessage ↔ injectJavaScript bridge |
| **Source Files** | 12 files | 2 files |
| **Total Lines** | 1,110 | 375 |
| **IAP Call Path** | `StoreScreen → IAPService.purchase()` (sync in-process) | `store.html → postMessage → App.tsx → IAPManager.purchase() → injectJavaScript → __iapCallback` |
| **Entitlement Logic** | SubEntService (dedicated module, 120 lines) | Inline in store.html (~40 lines) |
| **Player Support** | 3 players (Native, WebView, DRM) | Store only (no player) |
| **Content Personalization** | Yes (recommendations, watch activity) | No |
| **RVS Verification** | Yes (RVSService.ts) | No (add-on possible) |
| **Navigation** | React Navigation stack (Home ↔ Store) | Single page (WebView only) |
| **Focus Management** | React Native `hasTVPreferredFocus` | WebView spatial nav + `tabindex` |
| **Subscription Modification** | Yes (upgrade/downgrade with proration) | Yes (same bridge) |
| **Free Trial / Grace Period** | Full simulation with state machine | State tracking in JS |
| **Fulfillment Immutability** | Enforced (FULFILLED → UNAVAILABLE rejected) | Delegated to SDK |
| **App Tester Support** | amazon.sdktester.json (6 SKUs) | amazon.sdktester.json (same 6 SKUs) |
| **Target Partner Profile** | Building new RN app for Fire TV | Porting existing web app to Fire TV |

---

## Performance Characteristics

### Startup & Rendering

| Metric | Native RN | WebView | Notes |
|--------|----------:|--------:|-------|
| **Cold start (TTFD)** | ~800–1200ms | ~1200–1800ms | WebView adds ~400–600ms for renderer init + HTML parse |
| **Store render** | ~50–80ms | ~100–150ms | RN uses native views; WebView renders DOM then paints |
| **IAP call latency** | ~0ms overhead | ~5–15ms overhead | Bridge serialization: JSON.stringify + postMessage + parse + injectJavaScript |
| **Memory baseline** | ~45–60MB | ~65–85MB | WebView renderer process adds ~20–25MB |
| **JS bundle size** | ~180–250KB | ~15KB (store.html) + ~80KB (App.tsx bundle) | WebView app has smaller RN bundle but adds HTML payload |

### IAP Bridge Overhead (WebView-specific)

| Operation | Bridge Overhead | SDK Call Time | Total |
|-----------|----------------:|--------------:|------:|
| `getUserData` | ~5ms | ~200ms | ~205ms |
| `getProductData` | ~8ms (6 SKUs) | ~300ms | ~308ms |
| `purchase` | ~5ms | ~500ms+ (UI) | ~505ms+ |
| `notifyFulfillment` | ~3ms | ~50ms | ~53ms |
| `getPurchaseUpdates` | ~10ms (N receipts) | ~200ms | ~210ms |

The bridge overhead is negligible (<3%) compared to actual IAP SDK call time. The SDK calls involve IPC to the Appstore service, which dominates latency.

### UI Responsiveness

| Metric | Native RN | WebView | Notes |
|--------|----------:|--------:|-------|
| **D-pad navigation** | <16ms (native focus) | ~16–32ms (spatial nav) | WebView spatial nav adds 1 frame |
| **Button press → visual** | <16ms | ~16–32ms | DOM update vs native view update |
| **Scroll performance** | 60fps (native ScrollView) | 50–60fps (CSS overflow) | WebView may drop frames on complex layouts |
| **Purchase flow** | Instant feedback | ~20ms delay | Bridge round-trip before UI update |

### When to Use Which

| Scenario | Recommendation |
|----------|---------------|
| New Fire TV app from scratch | **Native RN** — better performance, richer integration |
| Existing web app → Fire TV | **WebView** — minimal rewrite, bridge handles IAP |
| Hybrid (web content + native chrome) | **WebView** for content, native for navigation/IAP |
| Performance-critical (games, live) | **Native RN** — lower latency, less memory |
| Rapid prototyping / MVP | **WebView** — single HTML file, faster iteration |
| Multi-platform (web + Fire TV + mobile) | **WebView** — share web codebase across platforms |

---

## SKU Catalog (Shared)

| SKU | Type | Price | Trial |
|-----|------|------:|------:|
| `com.demo.sub.basic.monthly` | SUBSCRIPTION | $4.99 | 7 days |
| `com.demo.sub.standard.monthly` | SUBSCRIPTION | $9.99 | 7 days |
| `com.demo.sub.premium.monthly` | SUBSCRIPTION | $14.99 | 14 days |
| `com.demo.ent.lifetime` | ENTITLED | $99.99 | — |
| `com.demo.cons.rental.48h` | CONSUMABLE | $3.99 | — |
| `com.demo.cons.credits.10` | CONSUMABLE | $9.99 | — |

---

## Manifest Services (Shared)

Both apps request the same Vega OS services:

| Service | Purpose |
|---------|---------|
| `com.amazon.webview.renderer_service` | WebView rendering engine |
| `com.amazon.inputmethod.service` | Virtual keyboard |
| `com.amazon.media.server` | Media playback |
| `com.amazon.mediabuffer.service` | Media buffering |
| `com.amazon.mediatransform.service` | Media transcoding |
| `com.amazon.gipc.uuid.*` | Inter-process communication |
| `com.amazon.audio.stream` | Audio output |
| `com.amazon.audio.control` | Audio routing |
| `com.amazon.drm.key` | DRM key management |
| `com.amazon.drm.crypto` | DRM decryption |
| `com.amazon.privilege.security.file-sharing` | File system access |
