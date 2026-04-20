# Implementation Plan: Vega WebView IAP Demo

## Overview

Rebuild store.html with a split-panel layout (store + debug terminal) and fix the postMessage bridge. App.tsx gets cancel support and debug log forwarding.

## Architecture Decisions

- **Single HTML file** — no build tooling for web layer, keeps deployment simple
- **CSS Grid for layout** — 70/30 split, responsive to TV resolution
- **Debug panel in WebView** — not a separate RN component, avoids complexity of dual WebViews or RN+WebView split
- **Bridge polyfill** — inject `ReactNativeWebView.postMessage` from RN side on `onLoad` since Vega WebView may not auto-inject it

## Task List

### Phase 1: Fix the Bridge (blocking everything else)

- [ ] **Task 1: Fix postMessage bridge**
  - The bridge polyfill using `window.postMessage(data, '*')` doesn't trigger RN's `onMessage`. Need to find the correct Vega WebView messaging mechanism.
  - Acceptance: `iapRequest()` from store.html reaches `onMessage` in App.tsx
  - Verify: Debug log shows bridge traffic on device
  - Files: `src/App.tsx`
  - Size: S

### Checkpoint: Bridge Works
- [ ] Deploy to device, confirm "Loading products..." is replaced by fallback catalog within 3s OR real products

### Phase 2: UI Rebuild

- [ ] **Task 2: Add debug terminal panel to store.html**
  - Split layout: left 70% store, right 30% debug terminal
  - Terminal: dark bg, monospace, auto-scroll, color-coded entries
  - `logToTerminal(direction, action, data)` function
  - Wire all `iapRequest()` and `__iapCallback()` to log
  - Acceptance: Every bridge call appears in terminal with timestamp
  - Verify: Visual check on device
  - Files: `assets/html/store.html`
  - Size: M

- [ ] **Task 3: Simplify store to subscriptions only + cancel button**
  - Remove consumables and entitlements (demo focuses on subscribe/cancel)
  - 3 subscription cards: Basic, Standard, Premium
  - Active subscription card shows Cancel button instead of price
  - Cancel button sends `iapRequest('cancelSubscription', {sku, receiptId})`
  - Acceptance: Only subscription cards shown, active plan has Cancel
  - Verify: Visual check on device
  - Files: `assets/html/store.html`
  - Size: S

### Checkpoint: UI Complete
- [ ] Store shows 3 subscription cards + debug panel
- [ ] D-pad navigates between cards
- [ ] Debug panel shows init bridge calls

### Phase 3: Cancel Flow

- [ ] **Task 4: Add cancelSubscription to App.tsx bridge**
  - Add `cancelSubscription` case to onMessage switch
  - Call `PurchasingService.cancelSubscription(sku)` (or equivalent API)
  - Forward result back via `__iapCallback`
  - Acceptance: Cancel request flows through bridge
  - Verify: Debug panel shows cancel request/response
  - Files: `src/App.tsx`
  - Size: XS

### Checkpoint: Complete
- [ ] All 7 success criteria from SPEC.md met
- [ ] App launches clean, no red screen
- [ ] Debug panel shows all traffic

## Risks and Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| postMessage bridge doesn't work on Vega | High | Investigate native messaging channel; worst case use polling via injectJavaScript |
| IAP SDK calls fail (known platform bug) | Medium | Fallback catalog + error display in debug panel — demo still shows the architecture |
| cancelSubscription API doesn't exist in SDK | Low | Check SDK exports; if missing, show "not available" in debug panel |

## Execution Order

Task 1 → Checkpoint → Task 2 + Task 3 (parallel) → Checkpoint → Task 4 → Final Checkpoint
