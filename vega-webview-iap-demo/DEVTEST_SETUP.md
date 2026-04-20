# DevTest Sandbox Setup

## Prerequisites
- Amazon Developer account: https://developer.amazon.com
- Device registered to same account (GT533M0752650287)
- App sideloaded via Vega Studio

## Step 1: Create App in Developer Console

1. Go to https://developer.amazon.com/apps-and-games
2. **Add New App** → Fire TV
3. App title: `WebView IAP Demo`
4. Package name: `com.example.vega.webviewiapdemo`
5. Save as Draft (no need to submit for DevTest)

## Step 2: Create IAP Items

Go to **In-App Items** tab and create these 3 subscription items:

| SKU | Title | Type | Price (USD) |
|-----|-------|------|-------------|
| `com.demo.sub.basic.monthly` | Basic Monthly | Subscription | $4.99 |
| `com.demo.sub.standard.monthly` | Standard Monthly | Subscription | $9.99 |
| `com.demo.sub.premium.monthly` | Premium Monthly | Subscription | $14.99 |

For each subscription:
- **Subscription period:** Monthly
- **Free trial:** 7 days (Basic/Standard), 14 days (Premium)
- **Status:** Leave as Draft — DevTest works with Draft items

## Step 3: Install Amazon App Tester

Amazon App Tester lets you test IAP without real charges.

```sh
# If on Fire OS device:
adb install AmazonAppTester.apk

# On Vega — App Tester may not be available.
# Alternative: use DevTest sandbox mode (Step 4)
```

## Step 4: Enable DevTest Sandbox

The device must be in **sandbox mode** to test Draft IAP items:

1. Go to https://developer.amazon.com/settings/console/sdk/shared-sandbox
2. Add your device serial: `GT533M0752650287`
3. Or add your Amazon account email to the sandbox testers list

Once in sandbox:
- `getProductData()` returns Draft items
- `purchase()` triggers sandbox purchase flow (no real charge)
- `getPurchaseUpdates()` returns sandbox receipts

## Step 5: Verify

After setup, rebuild and deploy. Expected behavior:
1. App loads → "⏳ v2 — Connecting to IAP..."
2. IAP SDK responds → real product cards with correct prices from Developer Console
3. Click a card → sandbox purchase dialog appears
4. Complete purchase → card shows "✓ Current Plan"

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| Fallback catalog after 3s | IAP SDK can't reach backend | Check device is online + sandbox enabled |
| `getProductData` returns empty | SKUs don't match | Verify SKUs in console match exactly |
| `purchase` returns UNKNOWN | Item not in Draft/Live | Create the IAP item in Developer Console |
| `getUserData` responseCode 3 | Known Vega bug VTVASCX-9982 | App handles this — falls through to getProductData |
