# Plan: Vega WebView Content Launcher Demo

Ordered tasks. Each task ends in a git commit.

## Phase 1 — Scaffolding

### Task 1.1 — Project files
Create `package.json`, `app.json`, `tsconfig.json`, `babel.config.js`, `metro.config.js`,
`index.js`, `.gitignore`. Copy config pattern from `vega-webview-iap-demo` and adjust
names.
**Commit:** `chore: scaffold Vega WebView Content Launcher demo project`

### Task 1.2 — Manifest
Write `manifest.toml` with:
- `components.interactive` with `com.amazon.category.kepler.media` category
- `offers.module` for IContentLauncher
- `extras.value.application.interface` with `IContentLauncherServer` + partner-id
- `needs.module` for `/com.amazon.kepler.media@IContentLauncher1`
**Commit:** `feat(manifest): register app as Content Launcher provider`

## Phase 2 — RN shell

### Task 2.1 — App skeleton with WebView + Simulate panel layout
- Render `WebView` on left 70%, `Simulate` panel on right 30%
- No CL wiring yet — just buttons that log "pressed" to console
- Verify TypeScript compiles
**Commit:** `feat(ui): WebView + Simulate panel skeleton`

### Task 2.2 — Content Launcher handler registration
- Import `ContentLauncherServerComponent`, `useComponentInstance`
- Register handler in `useEffect(…, [componentInstance])`
- Log `[ContentLauncher] registered` on success
- Handle SDK missing with try/catch → set state `clAvailable=false`, surface in panel
**Commit:** `feat(cl): register Content Launcher handler`

### Task 2.3 — parseContentSearch + intent dispatcher
- Extract pure function `parseContentSearch(contentSearch)` returning `LaunchIntent` object
- Add `processLaunchIntent(intent)` that: logs to RN console, injects `window.__onLaunch(intent)` into WebView
- Wire it into the handler's `handleLaunchContent` callback
**Commit:** `feat(cl): parse IContentSearch and bridge to WebView`

### Task 2.4 — Simulate buttons wired
- Each button constructs a fake parsed `LaunchIntent` object and calls `processLaunchIntent()`
- 5 presets: Quickplay movie, Quickplay episode, Search, Multi-GTI, Clear
**Commit:** `feat(simulate): simulate buttons dispatch fake launch intents`

## Phase 3 — WebView UI

### Task 3.1 — store.html with "Now Playing" + debug terminal
- Single HTML file, inline CSS + JS, no framework
- 50/50 vertical split: Now Playing card (top), Debug Terminal (bottom)
- `window.__onLaunch` global: updates Now Playing card, logs to terminal
- `window.__onAck` global: logs ack to terminal
- Queue messages if they arrive before DOM ready
**Commit:** `feat(web): store.html with Now Playing card + debug terminal`

### Task 3.2 — Polish: colors, fonts, scroll behavior
- Auto-scroll terminal to bottom on new entries
- Color-code: green=real launch, blue=simulated, red=errors
- Mono font for terminal
**Commit:** `style(web): terminal colors and auto-scroll`

## Phase 4 — Testing & Docs

### Task 4.1 — Type check + metro bundle
- Run `npx tsc --noEmit` — must be clean
- Run `npx metro` bundle smoke test (create minimal config)
**Commit:** `test: typecheck and bundle succeed`

### Task 4.2 — README with test instructions
- How to build/deploy
- How to use Simulate panel
- How to test with real Content Launcher (KCP CLI reference)
- Known limitations
**Commit:** `docs: README with test instructions`

## Non-goals for v1
- Actual video playback (Now Playing is a card, not a player)
- Real partner-id assignment
- Account Login integration (separate demo)
- jest unit tests (pure function is set up for them but no runner configured)
