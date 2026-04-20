# Vega Video IAP Demo — SE Walkthrough Guide

> **Audience:** Solution Engineers & BD demonstrating Fire TV / Vega OS IAP capabilities to partners
> **Duration:** 15–20 min demo, expandable to 45 min deep-dive
> **Prerequisites:** Vega SDK installed, Vega Virtual Device or Fire TV device connected

---

## Quick Start

```bash
cd /Users/jeffzhzh/vega-video-iap-demo
npm install
react-native build-kepler
kepler device install-app
```

Push the App Tester config for local IAP testing:
```bash
adb push amazon.sdktester.json /sdcard/amazon.sdktester.json
```

---

## Demo Flow

### Act 1: The Free Experience (2 min)

1. Launch the app — you land on **HomeScreen** with the **React Native Player** tab active
2. Point out the **FREE** badge in the top-right corner
3. Try selecting the "Sintel (4K)" video → **🔒 locked** — requires a higher tier
4. "Tears of Steel" (SD) also locked because there's no subscription at all
5. Switch to the **WebView** tab → also locked ("requires Standard tier or above")
6. Switch to the **DRM (EME)** tab → show the Widevine/CENC/DASH config

**Talking point:** *"Without a subscription, the user sees content but can't play premium quality. This drives conversion."*

### Act 2: The IAP Store (5 min)

1. Tap **🛒 Store** button
2. Walk through the three sections:

   **📺 Subscription Plans** — Tiered pricing:
   | Tier | Price | Quality | Streams | Free Trial |
   |------|-------|---------|---------|------------|
   | Basic | $4.99/mo | SD | 1 | 7 days |
   | Standard | $9.99/mo | HD | 3 | 7 days |
   | Premium | $14.99/mo | 4K | 5 | 14 days |

   **🔓 One-Time Purchases:**
   - Lifetime Access ($99.99) — permanent premium unlock

   **🎟 Consumables:**
   - 48h Movie Rental ($3.99)
   - 10 Credits Pack ($9.99)

3. **Purchase Basic** → notice the status bar updates: `Tier: BASIC (SD)`
4. **Your Features** section appears showing: `ad supported`, `single device`, `Max 1 streams`

**Talking point:** *"The IAP SDK handles the full lifecycle — getUserData, getProductData, purchase, getPurchaseUpdates, notifyFulfillment. All async via PurchasingListener callbacks."*

### Act 3: SubEnt in Action (3 min)

1. Go back to the player → SD content now plays, but HD/4K still locked
2. Return to Store → tap **Standard Monthly** → notice it says "⬆ Upgrade"
3. Purchase triggers `modifySubscription()` with `IMMEDIATE` proration
4. Status updates to `STANDARD (HD)` — features now show `ad free`, `multi device`, `downloads`
5. Go back to player → HD content unlocked, 4K still locked
6. Show the **WebView** tab → now accessible (requires Standard+)

**Talking point:** *"SubEnt links subscriptions to entitlements. When the tier changes, the entitlement level updates automatically. The app broadcasts to Fire TV Launcher so the Buy Box shows 'Watch Now' instead of 'Subscribe'."*

### Act 4: Upgrade to Premium (2 min)

1. Store → tap **Premium Monthly** (⬆ Upgrade)
2. All content unlocked — 4K, Dolby Atmos, live events, 5 streams
3. Show the DRM player tab → "Play DRM Content" → license acquired → playing
4. Show the **Recommended For You** row at the bottom — content personalization

**Talking point:** *"Premium unlocks everything. The DRM flow uses W3C EME with Widevine — same standard as web browsers, but running natively on Vega OS."*

### Act 5: Consumables & Entitlements (2 min)

1. Purchase **10 Credits Pack** → credits counter increases by 10
2. Purchase **48h Movie Rental** → consumable fulfilled
3. Purchase **Lifetime Access** → immediately grants premium entitlement (permanent)
4. Cancel the subscription → lifetime entitlement persists

**Talking point:** *"Consumables are re-purchasable and require notifyFulfillment(). Entitlements are permanent. Both work alongside subscriptions."*

### Act 6: Free Trial & Grace Period (2 min)

1. Point out the `freeTrialDays` on each subscription plan (7 or 14 days)
2. Explain the trial flow:
   - User starts trial → `receipt.isTrial = true` → full tier access
   - Trial ends → auto-converts to paid subscription
   - If payment fails → 3-day grace period → `subscriptionState: 'grace_period'`
   - Grace period expires → entitlement revoked

**Talking point:** *"Free trials reduce friction for new users. Grace periods prevent churn from temporary payment issues. Both are handled automatically by the IAP SDK."*

---

## Architecture Deep-Dive (for technical partners)

### Three Player Implementations

| Player | Technology | Use Case |
|--------|-----------|----------|
| React Native | `@amazon-devices/react-native-w3cmedia` (W3C MSE) | Native performance, adaptive streaming |
| WebView | `@amazon-devices/webview` + HTML5 `<video>` | Existing web players, quick migration |
| DRM | W3C EME + Widevine | Premium encrypted content |

### IAP SDK Flow

```
App Launch
  └─ registerListener() in onCreate()
  └─ getUserData() → onUserDataResponse(userId, marketplace)
  └─ getPurchaseUpdates(false) → onPurchaseUpdatesResponse(receipts)
       └─ For each receipt → SubEntService.processReceipt()
            └─ Maps SKU → tier → entitlement level
            └─ Broadcasts to Fire TV Launcher

User Taps "Buy"
  └─ purchase(sku) → onPurchaseResponse(receipt, status)
       └─ SUCCESSFUL → processReceipt → notifyFulfillment
       └─ ALREADY_PURCHASED → show "already owned"
       └─ FAILED → show error

Tier Change
  └─ modifySubscription(newSku, IMMEDIATE|DEFERRED)
       └─ IMMEDIATE: old cancelled + new receipt
       └─ DEFERRED: activates at next billing cycle
```

### SubEnt Entitlement Mapping

```
SKU                              → Tier     → Quality → Streams → Features
com.demo.sub.basic.monthly       → basic    → SD      → 1       → ad_supported
com.demo.sub.standard.monthly    → standard → HD      → 3       → ad_free, downloads
com.demo.sub.premium.monthly     → premium  → 4K      → 5       → dolby_atmos, live_events
com.demo.ent.lifetime            → premium  → 4K      → 5       → (permanent)
```

### Server-Side Verification (RVS)

```
GET https://appstore-sdk.amazon.com/version/1.0/verifyReceiptId/
    developer/{secret}/user/{userId}/receiptId/{receiptId}

Response: { purchaseDate, cancelDate, renewalDate, productType, termSku, betaProduct }
```

**Always verify server-side** — never trust client-side receipts alone.

---

## Testing with App Tester

1. Push config: `adb push amazon.sdktester.json /sdcard/amazon.sdktester.json`
2. Install Amazon App Tester from Appstore (or sideload)
3. Open App Tester → verify all 6 SKUs appear
4. Use **Accelerated Subscriptions** for testing renewal/cancellation flows:
   - Monthly → renews every 5 minutes in test mode
   - Free trial → expires in 2 minutes

---

## Common Partner Questions

**Q: Can we use our existing web player?**
A: Yes — the WebView tab demonstrates exactly this. Wrap your player URL in `@amazon-devices/webview` and it runs on Vega OS with full media service support.

**Q: How do we handle users who switch between Fire TV and mobile?**
A: Entitlements and subscriptions are cross-device via Amazon account. Call `getPurchaseUpdates()` on app resume to sync state. Consumables are device-only.

**Q: What about existing FireOS apps?**
A: The IAP SDK API is the same. For the player, use the FOS-to-Vega conversion workflow (`react_native_for_vega_fos_web_app_to_vega_app_conversion.md`).

**Q: How does the Buy Box on Fire TV home screen know our subscription status?**
A: SubEnt broadcasts an intent (`com.amazon.tv.launcher.ENTITLEMENT_CHANGE`) with active entitlements. Fire TV Launcher reads this to show "Watch Now" vs "Subscribe".

**Q: Can we offer different pricing per marketplace?**
A: Yes — `getUserData()` returns `marketplace` (US, UK, DE, JP, etc.). Set per-marketplace pricing in Developer Console. The SDK returns localized prices.

---

## File Reference

| File | Purpose |
|------|---------|
| `src/services/IAPService.ts` | Simulates Amazon IAP SDK (PurchasingService) |
| `src/services/SubEntService.ts` | Subscription → Entitlement linking + Fire TV broadcast |
| `src/services/RVSService.ts` | Server-side receipt verification |
| `src/services/ContentPersonalizationService.ts` | Recommendations + activity tracking |
| `src/types/iap.ts` | SKU catalog, tier definitions, type interfaces |
| `src/components/NativeVideoPlayer.tsx` | React Native W3C Media player |
| `src/components/WebViewVideoPlayer.tsx` | WebView HTML5 player |
| `src/components/DRMVideoPlayer.tsx` | EME/Widevine DRM player |
| `src/screens/HomeScreen.tsx` | Main screen with 3 player tabs + recommendations |
| `src/screens/StoreScreen.tsx` | IAP store with all purchase types |
| `amazon.sdktester.json` | App Tester config for local IAP testing |
| `manifest.toml` | Vega OS manifest with all required services |
