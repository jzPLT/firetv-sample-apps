# Fire TV Sample Apps

A collection of sample applications for **Amazon Fire TV on Vega OS (Kepler)** that illustrate
integration patterns commonly asked about by streaming partners — In-App Purchase (IAP),
WebView ↔ RN bridging, and Fire TV Content Launcher deep-linking.

Each sub-project is a standalone Vega OS React Native app with its own `manifest.toml`,
`package.json`, and README. All are ready to build and deploy via the **Vega Studio VS Code
extension** to a Vega device (e.g. Callie) or the Vega Virtual Device.

## Sub-projects

### [`vega-video-iap-demo/`](./vega-video-iap-demo)

Native React Native implementation of Amazon IAP for a video subscription app. The store,
purchase flow, and receipt handling are all RN components — the IAP SDK is called directly
from RN code.

- Amazon IAP SDK integration via React Native modules
- Subscribe → verify → fulfill lifecycle
- Receipt validation and entitlement gating
- 3 player modes, DRM hooks, 9 jest tests

Use this as the baseline for partners building a pure-RN Fire TV app.

### [`vega-webview-iap-demo/`](./vega-webview-iap-demo)

WebView-based IAP implementation. The store UI is HTML/JS loaded from
`file:///pkg/assets/html/store.html`; a thin RN shell handles the IAP SDK and bridges results
into the web layer via `injectJavaScript`.

- HTML/JS store + debug terminal inside a WebView
- RN-driven push model: RN calls IAP SDK on `onLoad`, pushes results to the web
- Simulated-purchase fallback if IAP SDK unavailable
- Used operationally to reproduce partner bugs (VTVASCX-9982, P414074999)

Use this as the baseline for partners with an existing web-based storefront that want to
ship on Fire TV without rewriting the UI in RN.

### [`vega-webview-content-launcher-demo/`](./vega-webview-content-launcher-demo)

Companion to the WebView IAP demo — shows how a WebView-based streaming app handles
**Fire TV Content Launcher** deep-links (Quickplay, Search, Episodic Resume).

- Manifest registers the app as a Content Launcher provider
  (`IContentLauncherServer` extras + `com.amazon.category.kepler.media` category)
- RN handler parses `IContentSearch` into a flat `LaunchIntent`
- WebView renders the "Now Playing / Browsing" UI + timestamped debug terminal
- **5-button Simulate panel** dispatches synthetic launch intents through the
  same code path as real Content Launcher — testable without KCP CLI
- 19 unit tests for `parseContentSearch`

### [`vega-iap-test/`](./vega-iap-test)

Minimal, unit-testable IAP surface used as a smoke-test scaffold. Smaller and more focused
than the video demo — useful for isolating SDK behavior.

## Architecture comparison

See [`ARCHITECTURE.md`](./ARCHITECTURE.md) for a side-by-side look at the native vs.
WebView patterns: performance deltas (~25MB memory, ~500ms cold start penalty for WebView),
bridge protocol, sequence diagrams, and when to pick each pattern.

## Build & run (all demos)

Each project follows the same pattern:

```bash
cd <project-dir>
mwinit                            # refresh Midway (for CodeArtifact)
harmony npm                       # configure npm registry
npm install --legacy-peer-deps    # CodeArtifact proxies @amazon-devices/* packages
```

Then open the project in VS Code and use the **Vega Studio** extension to build and deploy.
The `react-native build-vega` / `vega build` CLIs successfully bundle the JS and Hermes
bytecode, but the `.vpkg` packaging step is broken on M-series Macs (x86_64 binary path
issue in `vpt`). Vega Studio handles the full pipeline including device install + launch.

## Target devices

Tested on:

- **Callie** (Vega TV, OS 1.1 Release 14) — primary dev target
- **Karat** (FOS8) — for FOS8 comparison where relevant

## License

These are sample apps for partner reference. Adapt freely for your own projects; no
warranties implied. Private keys, certificates, and packaged `.vpkg` artifacts are gitignored.
