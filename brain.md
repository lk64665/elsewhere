# Elsewhere — project brain / handoff
**Owner:** Lakshay Bansal (lk64665) • **Initiated:** 2026-12-13 (IST) • **Version:** 0.1.5 workbench prototype (Windows build #9 verified)

Read this file before development. Update it in the same commit as every meaningful change. Never mark a feature shipped until its acceptance tests pass on its intended OS. This file is the living source of truth, not a claim that future functionality already exists.

## Agreed scope
- Name: Elsewhere (wordmark `elsewhere.`). User selected the multicolour lowercase-e ribbon artwork; preserve it, the approved 4-second intro, and original stereo startup chime. Sound and animation separately optional (sound plays with animation in current prototype).
- Original colourful, minimal liquid-glass interface; vertical 60px icon rail that hover-expands to ~258px over content, collapses on leave, pin option; Android left edge gesture. 12+ themes, custom Theme Studio and Living Interface.
- Windows desktop (.exe installer & portable) first; Android (.apk) second. iOS explicitly deferred. Private repo; 5–10 invited users, max 10 accounts / 20 approved devices. Target no paid resources. Optional login, branded authentication, encrypted sync; no public sign-up.
- One Chromium engine per desktop app, no engine mashup. Prior research considered Min (Apache-2.0), Zen/Floorp (Firefox), Velo (MIT), Lumen (GPL-3.0), and Brave. Study reusable ideas; respect licenses, trademarks and attributions. No copied upstream code in this initial prototype.
- No VPN for Network Compass. Only trusted, actually available network adapters; no claim about unsupported geo regions. Never bypass TLS validation or join unknown networks automatically.

## Current implementation (source-level, not runtime verified)
- Separate trusted Electron chrome and sandboxed remote WebContentsView per tab; strict IPC sender IDs, HTTP(S)-only top-level navigation, permission denial by default. Local JSON store for MVP, private tabs excluded from history/snapshots/persistent tabs. Native-view sidebar overlays the webpage; current width changes instantly after hover delay (animation refinement pending).
- Tabs/workspaces, navigation, search, new tab, private partitions, bookmarks, OS download dialog, history, local state restore, window controls.
- 12 presets, startup toggle, sound toggle, exact approved logo, Windows ICO, intro MP4 and WAV assets.
- Branding uses an original browser wordmark; no design copied from another proprietary interface.
- Security: **not production ready**. Before daily use: audit IPC payloads/failure paths; validate subframe/navigation/download permissions; user-approved permission UX; add CSP/navigation/state tests, vulnerability scanning and upgrades; test safe external protocols, permission persistence, crash recovery, proxy/HTTP3/WebRTC behavior and certificate errors. No secrets in repository. Private tabs must not leak through telemetry or sync.
- Electron 45.7.0 selected from official stable release listing at initiation; refresh to supported patched release before every distribution. Min clone and npm network requests blocked in current environment, so original Electron shell is a deliberate, temporary foundation choice, not a Min fork. Reassess upstream integration after fetching source.
- Node built-in tests and syntax checks have passed. Electron dependencies and OS GUI are not available here; no Windows EXE or Android APK has been built/tested. Build workflow is manual to avoid unexpected usage of hosted runner minutes.

## Signature features: 11/11 tracked (not all implemented)
| Feature | State | Next acceptance milestone |
|---|---|---|
| Tab Universe | Prototype: draggable persistent tab positions | Canvas graph edges, pan/zoom, grouping, drag testing |
| Time Machine | Prototype: manually save/restore snapshots | Automatic bounded snapshots, preview, crash recovery |
| Browser Memory | Prototype: title + URL search | Consent-based on-device page text and semantic index, deletion tests |
| Multiplayer Browsing | Prototype | Two peers, manual WebRTC offer/reply codes, explicitly shared HTTP(S) links and notes; authenticated rooms, automatic signaling and relay planned |
| Performance Modes | Prototype: mode selector, process stats, manual background release | Implement and benchmark real per-mode policies; never discard active audio/form work without confirmation |
| Living Interface | Prototype: 12 selectable palettes | Custom palette, blur, adaptive site colours, reduced motion |
| Smart Shopping | Prototype: manual INR price entries | Supported-site adapters, robust price history, no purchase automation |
| Floating Websites | Prototype: always-on-top sandboxed window | Windows lifecycle and media verification |
| Privacy Lens | Prototype: observed request and cross-host counts | Real tracker classification/filter list and per-site permissions |
| Browser Automations | Prototype: user-triggered URL sets | Visual typed workflow engine, permission prompts, no unsafe arbitrary scripts |
| Network Compass | Prototype: interface inventory only | Windows native per-adapter DNS/TCP/TLS reachability and local routing, consent/data caps, failover test; no proxy/VPN service |

## Cross-device and Android plan
- Desktop local database migration to SQLite only when necessary. Use versioned portable record schema (see docs/architecture.md), then Android Kotlin + GeckoView or WebView after deciding compatibility. Test platform engine trade-offs; do not market as same engine on Android if WebView differs.
- Auth: own branded invite-only login, Supabase Auth free tier as candidate, OAuth authorization-code/PKCE when needed. Explicit admin allowlist, transactional server-enforced cap (10/20), device revocation and per-user row-level isolation; no secrets in clients. Sync metadata/bookmarks/workspaces/themes only by explicit opt-in; never upload cookies, passwords, private browsing or raw logs. End-to-end encryption/key recovery design must be reviewed and tested before enabling sync. No backend provisioned yet.
- Multiplayer: signaling and relay resource limits, invitations, no private data/password sharing, explicit action permissions. Local-first with free-tier limits visible.
- iOS postponed.

## Verification and next work in order
1. Install pinned Electron dependencies / generate and commit npm lockfile on permitted internet; run actual Windows desktop smoke test. Fix runtime errors and security defaults; manually build installer.
2. Test in Electron UI: navigation, new windows, private partition, sidebar overlay and 150ms hover, snapshots, local history, startup playback + skip, all twelve palettes, clean shutdown/restore.
3. Improve tab Universe, memory, privacy, performance and custom themes; design migration and integration tests. Audit Min's license and source if reuse is viable.
4. Implement Android MVP + device record schema. Configure private auth/sync only after capacity/security design.
5. Build network module on actual two-interface Windows laptop; implement route checks and switching safely. Build rooms and validated workflow engine. Test all 11 across platforms.
6. Publish unsigned private artifacts only after tests; explain Windows SmartScreen, free-tier limits, versioned upgrades and data deletion. Never purchase resources without owner approval.

## Change log
- 2026-12-13: Initial original Electron prototype, brand assets and all feature statuses. Created core model + 5 passing tests, isolated renderer bridge, browser shell, native tab architecture and feature panels. Actual runtime validation blocked by network/dependency availability.

## Repository
Private GitHub: https://github.com/lk64665/elsewhere — created 2026-12-13. No public access.


## Build milestone
- 2026-12-13 IST: First private Windows Actions build manually dispatched after checking included allowance. Run #1: https://github.com/lk64665/elsewhere/actions/runs/49097945269 — compiling, not yet validated. The workflow has a 20-minute cap. No paid infrastructure was purchased.

- 2026-12-13 IST: Windows build #1 succeeded (dependency install, model tests, syntax validation, packaging, artifact upload). Artifact: https://github.com/lk64665/elsewhere/actions/runs/49097945269/artifacts/16669890450 (unsigned, runtime smoke test still pending). Updated checkout, setup-node and upload-artifact to v6, verified each upstream action uses node24. New workflow requires a separate validation run; original build's historical warning remains.

- 2026-12-13 IST: User reported blank desktop + white sidebar in build #1. Reproduced Window.top conflict in V8 restricted global context. Renamed toolbar function and enclosed renderer in IIFE, added visible startup fallback, diagnostics, model regression tests and packaged Windows smoke test checking toolbar, new-tab page, sidebar and live tab/expand actions before uploading. Eight local tests and syntax checks passed; Windows runtime verification still pending.

- 2026-12-13 IST: v0.1.1 build #2 dispatched: https://github.com/lk64665/elsewhere/actions/runs/49099568951. Node 24 native action setup passed; packaging and new runtime gate pending. Do not distribute v0.1.0, which exhibited blank startup.

- 2026-12-13 IST: Build #2 (v0.1.1) succeeded including packaged Windows launch smoke test. User confirmed browser renders, requested website logos and fewer visible sidebar items. v0.1.2 adds same-origin, bounded raster favicon loading from the site's own session (no third-party favicon service; letter fallback for missing/non-raster/cross-origin icons), compact workspace and tab menus, Library dropdown, and nested Browser tools groups (Workspace & memory, Collaboration, Performance & privacy, Appearance, Shopping & automation). The active workspace and tab favicons stay accessible, tools default collapsed. All eleven features retained. Ten local tests passed; Windows runtime smoke test expanded to verify menu categories and a real same-origin favicon. New build pending.

- 2026-12-13 IST: v0.1.2 Windows build #3 dispatched: https://github.com/lk64665/elsewhere/actions/runs/49102117152. Download after categorized-menu and favicon smoke test succeeds.

- 2026-12-13 IST: v0.1.2 build #3 completed successfully including favicon/category launch smoke validation. User requested Brave-style ad blocker and VPN controls, maximized launch, and functional YouTube fullscreen. v0.1.3 adds optional network-level Shields (Ghostery engine with EasyList/EasyPrivacy downloaded during CI and baseline fallback; per-host allow exceptions), default enabled; privacy-classified blocked count. New Windows VPN profile status, user-confirmed connect/disconnect and Windows settings shortcuts; no VPN server, no included exit regions, no sensitive credentials stored; system-wide VPN requires own profile. Start maximized; HTML fullscreen fills native web view, removes sidebar/toolbar and restores on exit. Automatic fullscreen without user gesture remains denied. 12 local tests passed, one dependency integration test skipped locally (must pass in CI). Added packaged fullscreen enter/exit and Shields smoke gates. Actual Windows build and YouTube playback verification pending; no guarantee all video ads are removable. No paid service purchased.

- 2026-12-13 IST: v0.1.3 Windows build #4 dispatched: https://github.com/lk64665/elsewhere/actions/runs/49102987840. Verify dependency integration and packaged fullscreen entry/exit before distributing. VPN connection requires a real user-configured Windows profile and remains untested with an actual provider.

- 2026-12-13 IST: Build #4 installed Ghostery successfully but halted in the new test due to invalid Node assert.notMatch method. Corrected to assert.doesNotMatch; no feature code removed. Replacement build #5: https://github.com/lk64665/elsewhere/actions/runs/49103159358. Runtime verification pending.

- 2026-12-13 IST: Build #5 passed all 13 tests (Ghostery integration included) and syntax, then Node Undici crashed downloading community lists. Replaced fetch with HTTPS streaming, bounded timeout/size, same-host redirects and fallback. Build #6: https://github.com/lk64665/elsewhere/actions/runs/49103335596. Packaging and fullscreen smoke verification pending.

- 2026-12-13 IST: Build #6 passed all 13 tests, downloaded both community filter lists, built executables, and passed real Windows startup/sidebar/favicon checks; HTML fullscreen request hung and artifact upload was withheld. Verified Electron v45 native source requests ELECTRON_FULLSCREEN explicitly; the existing deny-all permission handler rejected it. Narrowly allow normal fullscreen only for the active HTTP(S) content tab, retain deny for automatic fullscreen and sensitive permissions. Deferred native resize and bounded fullscreen promises. Added regression test (13 local pass; Ghostery integration only in CI). Build #7: https://github.com/lk64665/elsewhere/actions/runs/49104645562 — pending full runtime verification.

- 2026-12-13 IST: Build #7 succeeded on Windows, all 14 unit tests passed; EasyList and EasyPrivacy both downloaded. Packaged smoke confirmed toolbar/new-tab/sidebar, new tab, native sidebar expansion, category menus, same-origin favicon, maximized startup, HTML fullscreen enter/exit and packaged Shields engine. Artifact: https://github.com/lk64665/elsewhere/actions/runs/49104645562/artifacts/16672207963. Actual YouTube playback, real VPN provider and production security audit remain pending. Expanded root README with all eleven signature features, new privacy controls, browser and appearance capabilities, planned multiplayer (shared tabs, scroll follow, live cursors, voice, notes, host controls), Android/auth/sync roadmap, verification and download. No feature code changed in documentation update.

- 2026-12-13 IST: v0.1.4 adds manual two-person WebRTC invite/reply pairing, public STUN, encrypted data channel, explicit link/note sharing with bounded validation, no private-tab sharing and in-memory rooms. No backend or paid service; restrictive NAT may require TURN. Peer identity, group rooms, sync, voice and follow mode remain planned. Added unit tests and real packaged loopback WebRTC smoke gate; cross-city trial remains pending.

- 2026-12-13 IST: Windows build #8 succeeded (all 16 CI tests, syntax checks, packaged runtime including real two-peer WebRTC tab/note exchange, artifact upload). Download: https://github.com/lk64665/elsewhere/actions/runs/49107463855/artifacts/16672769830. Cross-city network/NAT compatibility still requires user trial; no TURN relay included.

- 2026-12-13 IST: Implemented next-level workbench feature batch: Spotlight, Ghost Tabs/pinning/reopen, auto pre-close snapshots, explicit offline text capture, local canvas and clipboard, native split view, download tracking/control, portable capsules, workspace cookie isolation, media mute, health diagnostics, tool visibility, manual page change monitoring, temporary preview, tab parent relationships, OS-encrypted notes and shortcut reference. Added all remaining research concepts to README and documented limitations. Cross-device features, full automated workflows, richer modes and production security review remain planned. Added workbench tests and packaged smoke gates; no new paid infrastructure.

- 2026-12-13 IST: Build #9 succeeded. All 20 CI tests, syntax checks and packaged smoke gates passed, including prior fullscreen, Shields and direct WebRTC exchange plus offline page capture, Spotlight, notes, 2 native tiles, split exit and tab archive/reopen. Artifact: https://github.com/lk64665/elsewhere/actions/runs/49109229104/artifacts/16674640889. All new panel behaviors have not been individually runtime-tested; four-tile use and actual website compatibility need user trials. No paid resources added. Remaining features tracked in README.

- 2026-12-13 IST: Started combined v0.5.0 milestone at user's request (v0.2–0.5 together). Added HTML import, explicitly approved session-only unpacked extensions, Windows-encrypted manual credential vault, Update Center, local ranked memory search, opt-in manual tab-budget enforcement, media play/pause, encrypted tab/bookmark handoff file import/export, small peer file transfers, workspace link bundles and user-applied video markers. Added native Android WebView app, build scripts and combined GitHub Actions jobs, Java/Node interop fixture. Android HTTPS only, debug signature is ephemeral, mobile parity and real-device testing remain pending. No cloud account, automatic sync, signed updater, full Chrome store compatibility, group/voice rooms or paid infrastructure. Local JS tests passed (24 passed, one dependency test skipped); Windows/Android CI pending. 

- 2026-12-13 IST: Combined v0.5.0 Windows job #10 succeeded (25 tests, packaged smoke including WebRTC small-file exchange + prior native UI, fullscreen, Shields and workbench gates). Android initial task failed on missing SDK; configured explicit SDK setup and platform selection in CI. Retry #11 passed Java/Node AES-GCM interop but javac bootclasspath lacked lambda metafactory. Corrected --release 8 with Android jar classpath; Android-only build #12 succeeded, signed and verified debug APK. Windows: https://github.com/lk64665/elsewhere/actions/runs/49111027208/artifacts/16675520444. Android: https://github.com/lk64665/elsewhere/actions/runs/49111280256/artifacts/16675301025. Artifacts expire in 7 days, debug signing key ephemeral. No actual Android device runtime test or cross-city trial; all deeper feature gaps still documented. No paid resources provisioned.

- 2026-12-13 IST: GitHub Release v0.5.0 successfully published as a private testing prerelease, using verified Windows run #10 and Android run #12 (no rebuild). Release: https://github.com/lk64665/elsewhere/releases/tag/v0.5.0. Assets: Windows Setup, Windows Portable, Android debug APK and SHA256SUMS.txt. Promotion workflow #1 succeeded: https://github.com/lk64665/elsewhere/actions/runs/49111991485. Reusable manual promotion checks successful platform jobs/source version, creates draft and verifies assets before publishing. Release assets independent of 7-day temporary Actions artifacts; private access unchanged. Update Center source updated for future builds; published binaries unchanged.

- 2026-12-13 IST: User reported STUN gathering timeout creating rooms and confusing Android UI. v0.5.1 adds deployed encrypted WebSocket relay on Cloudflare SQLite Durable Objects (two peers, AES-GCM, random invite, ciphertext only, no history, rate limits). Direct mode now keeps available candidates after an 8s gathering timeout. Relay mode defaults to one invite/no reply. Added local tests, live peer exchange CI and Electron packaged relay smoke. Android rebuilt around rounded address field, bottom touch navigation + overflow, shortcut home, scrollable tab cards, progress, density-independent layout and WebView lifecycle. No plan upgrade or paid product selected; billing read unavailable. Local 26 passing, 1 skip pending CI. Android real-device testing and old APK signature compatibility remain limitations.

- 2026-12-13 IST: v0.5.1 build #13 passed Windows and Android, 27 CI tests, Node live relay and actual packaged Electron encrypted relay exchange; Android compiled and debug signature verified. Windows artifact: https://github.com/lk64665/elsewhere/actions/runs/49114479841/artifacts/16676406865; Android artifact: https://github.com/lk64665/elsewhere/actions/runs/49114479841/artifacts/16675869747. Release promotion #2 successfully verified/downloaded assets but GitHub returned HTTP 403 creating release, including rerun; manual browser download also timed out. v0.5.0 release retained, v0.5.1 temporary artifacts available through 20 December 2026. No physical Android runtime/layout test. Relay deployed on existing Cloudflare account; no plan upgrade, billing read denied.

- 2026-12-13 IST: User requested release retry. Automated promotion still returned HTTP 403. Recovered the original build #13 ZIPs via GitHub connector and verified both archive SHA-256 digests. Extracted three binaries, generated SHA256SUMS.txt, manually uploaded and published private prerelease https://github.com/lk64665/elsewhere/releases/tag/v0.5.1. All four uploaded asset names and GitHub digests verified. Tag points to main commit 2298f2ee31c4f1902c6cea4effe48c997b8a18c9 (documentation/release workflow changes after tested source c07af998cc2f928fa1fc7235ecf8022ed74cd35d; binaries unchanged). No rebuild or access-setting changes.

### v0.5.2 — Windows ↔ Android ecosystem (implementation)
- Shared browser/Node device protocol in src/ecosystem.js, distinct EWD2 invitation UI over existing encrypted relay, mutual opt-in before snapshots, private tab exclusion, HTTPS-only URL validation and bounded messages.
- Live current page / remote tab list, non-destructive bookmark union, explicit page and text handoff inbox, desktop toolbar indicator, Android overflow Device Link and relay Multiplayer.
- Android isolated bundled local WebView runs only trusted bridge scripts; ordinary browsing WebView has no native bridge. CSP only allows relay connection; no external navigation or file/content access.
- Session-based online two-device link; no persistent account, background service, offline sync, or iOS. Users must pair again after closing. Existing manual encrypted handoff preserved.
- Local Node tests and syntax checks passed (29 tests, one optional dependency test skipped locally); CI includes live two-peer device protocol and Windows/Android build. No claim of physical-device E2E testing until performed.

- CI: Windows #14 (49117180353) passed all installed-dependency tests, deployed room and ecosystem tests, packaging, packaged launch smoke. Android #14 failed Java illegal forward reference; fixed field initialization order in 95a1e9b and Android #15 (49117319118) passed compile, crypto compatibility and APK signature checks. Windows and Android share identical JS protocol source; APK bundled scripts matched the repository. Existing relay rooms expire at two hours.

- Release: v0.5.2 published privately at https://github.com/lk64665/elsewhere/releases/tag/v0.5.2 with Windows setup, portable, APK and SHA256SUMS.txt. Uploaded asset hashes match verified files.
