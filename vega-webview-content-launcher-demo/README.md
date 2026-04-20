# Vega WebView Content Launcher Demo

Companion demo to `vega-webview-iap-demo`. Shows how a **WebView-based streaming app**
on Vega OS handles **Fire TV Content Launcher** deep-links (Quickplay, Search, Episodic
Resume) by parsing them in the React Native shell and pushing the launch intent into the
WebView via `injectJavaScript`.

## Why this demo

Many JP partners (U-NEXT, Hulu JP, DMM, AbemaTV, Lemino…) ship their store/player as an
HTML app and host it in a thin RN shell. The obvious question when onboarding to Fire TV
Content Launcher: _"How do we react to launch intents when our UI is HTML?"_

Answer: Content Launcher is a **native** Vega API. It surfaces in the RN shell via the
`handleLaunchContent()` callback. The shell parses the payload and pushes it to the
WebView over the same RN↔Web bridge already used for IAP.

## What's in the box

| File | Purpose |
|---|---|
| `manifest.toml` | Registers the app as a Content Launcher provider. |
| `src/App.tsx` | RN shell: Content Launcher handler, WebView host, Simulate panel. |
| `assets/html/store.html` | WebView UI: "Now Playing" card + debug terminal. |
| `scripts/test-parse.js` | Pure-JS tests for the `parseContentSearch` function. |
| `SPEC.md` / `PLAN.md` | Design doc + task breakdown. |

## Key architectural piece: the bridge

```
Fire TV Launcher / Alexa / KCP CLI
   └─ launchContent(searchParams, autoPlay)
        │
        ▼
  ┌──────────────────┐
  │  RN App.tsx      │  handleLaunchContent()
  │                  │   ├─ parseContentSearch() → flat LaunchIntent
  │                  │   └─ injectJavaScript('window.__onLaunch(...)')
  └──────────────────┘
        │
        ▼
  ┌──────────────────┐
  │  store.html      │  window.__onLaunch(intent)
  │                  │   ├─ render "Now Playing" card
  │                  │   └─ append terminal line
  └──────────────────┘
```

## Simulate panel (easy testing, no KCP CLI needed)

The right-side **Simulate panel** is the "easily testable" piece. Five D-pad-focusable
buttons build synthetic `LaunchIntent`s and push them through the exact same dispatcher
(`processLaunchIntent`) that the real Content Launcher handler uses. If simulate works,
real CL works — same code path.

| Preset | What it simulates |
|---|---|
| ▶ Quickplay "Demo Movie" | `autoPlay=true, VIDEO, contentId=demo-movie-001` |
| ▶ Quickplay "Demo Show" S1E3 | VIDEO + SEASON=1 + EPISODE=3 |
| 🔍 Search "comedy" | `autoPlay=false, GENRE=comedy` |
| ✨ Multi-GTI ambiguous | 2 catalogContentId values in one VIDEO param |
| 🗑 Clear WebView logs | Clears terminal + resets "Now Playing" card |

## Run it

### 1. Install deps

```bash
mwinit                    # refresh Midway credentials (CodeArtifact needs it)
harmony npm               # auto-configures .npmrc for CodeArtifact
npm install --legacy-peer-deps
```

Known npm install fix from the IAP demo: harmony npm + remove any project-local `.npmrc` +
`--legacy-peer-deps`. CodeArtifact proxies the `@amazon-devices/*` packages.

### 2. Typecheck + unit tests

```bash
npm run typecheck         # tsc --noEmit
npm test                  # node scripts/test-parse.js → 18 assertions
```

### 3. Build + deploy

Open the project in VS Code, use the **Vega Studio extension** to build+deploy (the
`react-native build-vega` CLI is broken on M-series Macs at this time, same blocker as
the IAP demo). The VS Code extension handles the full pipeline: JS bundle → native build
→ `.vpkg` → device install → launch.

### 4. Test with real Content Launcher

Simulate panel is the fastest path. For end-to-end with the actual Content Launcher service:

- **KCP CLI** (from Appstore ASQS): <https://community.amazondeveloper.com/t/content-launcher-and-account-login-cli-tool-for-testing/12163>
- Push `kcp-cli-v2` to the device, generate a command with the Content Launcher command
  generator tool, run it targeting `com.example.vega.webviewcontentlauncher.main`.
- Watch device logs: `adb shell journalctl --follow | grep webviewcontentlauncher`

## partner-id

The manifest uses `partner-id = "DEMO_PARTNER_ID"` as a placeholder. In production, partners
request a real partner-id from their Amazon contact. It's the same identifier used for
Fire OS launcher integrations.

## What this demo does NOT cover

- Actual video playback (the "Now Playing" card is a visual placeholder, not a player)
- Account Login API integration (separate demo)
- Content Personalization (separate demo)
- Real catalog/CDF content matching

## Related demos

- `vega-webview-iap-demo` — same bridge pattern, for IAP flows
- `vega-video-iap-demo` — native RN (no WebView), for direct SDK comparison

## References

- [Content Launcher Integration Guide (Vega)](https://developer.amazon.com/docs/kepler-design-develop/appstore-firetv-integrations/content-launcher/content-launcher-integration-guide.html)
- [FrenchPress Content Launcher design doc](https://w.amazon.com/bin/view/AmazonVideo/PVFTV/Firebat/DesignDocs/PVKE/DesignDocs/FrenchPressContentLauncher/)
- [KeplerScript-ContentLauncher source](https://code.amazon.com/packages/KeplerScript-ContentLauncher)
- [Content Launcher Test Cases for Vn Submission](https://w.amazon.com/bin/view/Amazon/ASQS/VEGA/Home/Content-Launcher-Feature/)
