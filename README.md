<div align="center">
  <img src="./assets/logo.png" alt="Elsewhere logo" width="112" />

  # elsewhere.

  **A more personal way to explore the internet.**

  An original, colourful, local-first browsing workspace built for Windows and planned for Android.

  ![Version](https://img.shields.io/badge/version-0.5.3-8d80bd)
  ![Platform](https://img.shields.io/badge/platform-Windows%20x64-427eaa)
  ![Engine](https://img.shields.io/badge/engine-Chromium%20%2B%20Electron-5b9c91)
  ![Status](https://img.shields.io/badge/status-private%20prototype-e9a76c)

  [Download Elsewhere v0.5.3](https://github.com/lk64665/elsewhere/releases/tag/v0.5.3) · [Windows and Android build](https://github.com/lk64665/elsewhere/actions/runs/49119042701) · [Development roadmap](./brain.md)
</div>

## About Elsewhere

Elsewhere is an independently developed browser for exploring, organizing and collaborating on the web. It brings a compact browsing interface, colourful themes, productivity tools and privacy controls together in one application.

The project is designed for a small, private group of up to 10 invited users and 20 approved devices. Development targets zero recurring infrastructure cost where practical. Windows is the first supported prototype platform; Android, cross-device sync and collaboration are planned, and iOS is deferred.

> **Development status:** v0.5.3 is an experimental private prototype, not a security-audited production browser. The Windows build and automated launch checks have passed; some features are early prototypes or planned. Do not use it for sensitive browsing until further security and compatibility review.

## Download

The most recent release is v0.5.3: build #16 passed both platforms, live protocol test (clipboard, remembered pairing, consent, handoff), packaged Windows dashboard/sidebar/preview/recovery smoke, Android compile and signature checks. Real-device trials and production security review remain pending. Release assets have no Actions-artifact expiry.

[**Elsewhere Windows x64 (v0.5.3)**](https://github.com/lk64665/elsewhere/releases/tag/v0.5.3)

The private GitHub Release includes an unsigned Windows installer, portable executable, Android debug APK and SHA-256 checksums. GitHub sign-in and repository access are required. Release assets are separate from temporary GitHub Actions artifacts and remain available until removed. Windows may warn about unsigned software; do not bypass security warnings blindly.

[**Elsewhere Android (v0.5.3 debug APK)**](https://github.com/lk64665/elsewhere/releases/tag/v0.5.3)

All published release assets are private and have no seven-day artifact retention expiry. Android package requires Android 8.0+; it is a debug prototype, not Play Store distribution. Export data before uninstalling it for a future version with a different debug key.

Future verified builds can be promoted without rebuilding via the manually triggered [release workflow](.github/workflows/release.yml). Each release checks the successful platform jobs, matching source versions, expected assets and checksums before publication.

## Browser experience

- Chromium-powered desktop browsing using Electron's isolated native WebContentsView.
- Tabbed browsing with new tab, close, switch, back, forward, reload and address-bar search.
- Personal, Development, College and custom workspaces.
- Website favicons, with safe letter fallbacks when an icon is unavailable.
- Vertical sidebar that expands on hover over the page, collapses on leave, and can be pinned.
- Compact dropdowns for workspaces, tabs, browser tools and library; tools organized by category instead of cluttering the sidebar.
- Original ribbon logo, four-second startup animation, and original stereo startup chime. Animation and sound can be disabled.
- Maximized Windows startup and HTML fullscreen entry/exit that hides browser controls and restores them afterwards.
- Local browser history, bookmarks, session recovery and system download dialog.
- Private tabs with isolated session partitions; private tab URLs are excluded from persistent tab records, history and workspace snapshots.

## Appearance and customization

Twelve built-in themes: Lavender, Ocean, Sakura, Matcha, Peach, Butter, Midnight, Cherry, Glacier, Lilac Blue, Rosewood and Graphite.

Elsewhere's Theme Studio currently supports these palettes. Future appearance improvements include custom colour combinations, adjustable glass transparency and blur, smoother sidebar transitions, wallpaper-derived colours, per-workspace palettes, adaptive website accents, theme import/export and reduced-motion settings.

## Signature features

**Status key:** Prototype = an early functional implementation, not necessarily feature-complete; Planned = part of the agreed roadmap.

| Feature | Status | Current capability and intended direction |
|---|---|---|
| **Tab Universe** | Prototype | Spatial canvas with draggable, locally saved tab positions. Planned: pan/zoom, connections between tabs and project clusters. |
| **Time Machine** | Prototype | Manually save and restore workspace snapshots as tabs. Planned: automatic timeline, preview and crash recovery. |
| **Browser Memory** | Prototype | Search locally stored visited page titles and URLs. Planned: consent-based page-text indexing and optional local semantic AI search. |
| **Multiplayer Browsing** | v0.1.4 prototype (Windows loopback verified) | Direct two-person WebRTC rooms with manual invitation/reply codes, explicitly shared links and notes. Presence, synchronized scrolling, compatible-page cursors, voice, group rooms and host permissions remain planned. |
| **Performance Modes** | Prototype | Process metrics, mode selection and explicitly confirmed background-tab release. Normal, Gaming, Study, Battery Saver and Maximum Performance are listed; distinct resource policies and benchmarking are pending. |
| **Living Interface** | Prototype | Twelve colour palettes and Theme Studio. Planned: smooth adaptive website colors, custom themes and per-workspace appearances. |
| **Smart Shopping** | Prototype | Local INR product watchlist and manual price records. Planned: supported-site price extraction, comparison and tracking. |
| **Floating Websites** | Prototype | Open a website in an always-on-top, sandboxed separate window. |
| **Privacy Lens** | Prototype | Display observed requests, cross-host traffic and blocked-request statistics. Cross-host requests are not automatically classified as trackers. |
| **Browser Automations** | Prototype | Save and manually run lists of URLs. Planned: visual workflow editor with permission prompts, triggers and supported actions. |
| **Network Compass** | Prototype | Show available local network adapters. Planned: per-adapter reachability checks, safe routing, explicit metered-network consent, and failover across trusted connected networks. |

### Network Compass limitations

Network Compass is not a VPN. It cannot automatically connect to unknown networks, provide access through unavailable connections, or change geographic location. Actual per-adapter DNS/TLS/HTTP testing and routing are still planned.

## Shields & VPN

### Elsewhere Shields — ad and tracker blocker

- Network-level protection enabled by default, with a global on/off setting and individual site exceptions.
- Ghostery Adblocker engine with EasyList and EasyPrivacy community filters, bundled at build time.
- Local baseline rules when community lists are unavailable.
- Blocked-request statistics, and a dedicated control in the top toolbar and Performance & Privacy tools.
- Does not promise to remove all first-party, server-inserted or YouTube video ads; reload after changing a site exception.

### VPN controls

- List supported user-configured Windows VPN profiles and their connection status.
- Open Windows VPN settings.
- Explicit confirmation before connecting or disconnecting a selected profile.
- Existing Windows VPN provider or self-hosted VPN server required.
- Profiles may affect the whole system, not only Elsewhere. No included VPN servers, paid service, free exit regions or independent encrypted VPN tunnel. Real-provider connection testing is pending.

## Cross-device roadmap

| Platform | Status |
|---|---|
| Windows 11/10 x64 | Windows prototype built and launch-tested on a hosted Windows runner; user-device compatibility testing ongoing |
| Android | Planned native APK using a supported Android web engine |
| iOS | Deferred |

Planned private-account functionality:

- Optional branded authentication and invite-only registration.
- Administrator-controlled limit of 10 accounts and 20 approved devices.
- Device authorization and revocation.
- Encrypted synchronization of opted-in bookmarks, workspaces, themes, snapshots, watchlists and automation records.
- WebRTC-based private multiplayer collaboration and shared rooms.
- No public registration, credential export or private browsing synchronization.

No authentication, sync or multiplayer backend is currently configured. The v0.1.4 direct room prototype uses manual signaling and public STUN; authenticated invitations, automatic signaling, TURN relay and group collaboration remain planned.

## Technology stack

| Layer | Technology |
|---|---|
| Desktop engine | Electron 45.7.0 + Chromium |
| Application code | JavaScript, HTML, CSS and Node.js |
| Local state | JSON (SQLite migration planned if necessary) |
| Ad blocking | @ghostery/adblocker 2.20.3, EasyList, EasyPrivacy |
| VPN controls | Windows VPN profiles, PowerShell and rasdial |
| Packaging | Electron Builder (NSIS and portable x64) |
| CI and testing | GitHub Actions, Node.js 24, Node test runner, packaged Windows smoke tests |
| Mobile / sync | Planned: Kotlin + Android browser engine, optional invite-only backend and WebRTC |

## Local development

Prerequisites: Node.js 24, npm, and network access to download Electron and dependencies.

```powershell
npm install
npm run filters:fetch
npm test
npm run check
npm start
```

Build and validate the unsigned Windows installer and portable app on Windows:

```powershell
npm run dist:win
npm run smoke:win
```

GitHub Actions also provides a manually triggered [Windows build workflow](.github/workflows/build.yml). The pipeline installs dependencies, runs unit tests, validates syntax, downloads filters, packages both executables, performs a real launch smoke test, then uploads artifacts only after verification.

## Latest verified build

**Build #7 — successful:** 14/14 unit tests passed, both community filter lists downloaded, Windows packaging and artifact upload succeeded.

The packaged application also passed the following smoke tests:

- Main toolbar, new-tab page and sidebar render.
- New tab creation, native sidebar expansion, categorized dropdowns and same-origin favicon.
- Maximized startup and HTML fullscreen entry/exit using a local web page.
- Packaged Shields engine with EasyList + EasyPrivacy.

This confirms the general HTML fullscreen behavior; real YouTube playback and actual VPN connection tests are still pending.

## Security and privacy

Remote website content is sandboxed, isolated from trusted browser UI and privileged IPC, and limited to HTTP(S) top-level navigation. Sensitive website permissions are denied by default. Explicit normal fullscreen is allowed for the active web tab; automatic fullscreen remains denied. Favicons use bounded raster data and the site's own session.

These are prototype safeguards, not a claim of complete browser security. Security review, validated per-site permissions, dependency audits, private data deletion and cross-platform tests remain necessary.

## Project documentation

- [brain.md](brain.md) — living development record, feature statuses, decisions, acceptance criteria and build history.
- [Architecture](docs/architecture.md) — desktop, Android, device synchronization, Network Compass and multiplayer design.
- [Build workflow](.github/workflows/build.yml) — repeatable Windows packaging and real smoke verification.
- [Filter attribution](assets/filters/NOTICE.txt) — EasyList, EasyPrivacy and Ghostery license information.

Elsewhere is an original Electron browser prototype, not a Min, Zen, Floorp, Brave, Lumen or Velo fork. Any future upstream reuse must retain the applicable open-source licenses and attribution.

## Author

Developed by **[Lakshay Bansal](https://github.com/lk64665)**.

*Built for curiosity.*

## Multiplayer quick start (v0.1.4 prototype)

Both friends need the same new build. Open **Browser tools → Collaboration → Multiplayer Browsing**.
1. The host selects **Create room**, then copies the invitation code to a trusted friend.
2. The friend pastes it in **Join a friend**, clicks **Join room**, then copies the reply code back.
3. The host pastes the reply and clicks **Connect**. Keep both browsers running.
4. Once connected, use **Share current tab** or **Send note**. Shared links are opened only by an explicit click. Disconnect to end the session.

Codes are not short passwords: they contain WebRTC network information and should only be sent to the intended friend using a trusted channel. The data channel is encrypted by WebRTC, but peer identity is not independently authenticated. Google public STUN is used to discover candidates; no TURN relay, backend, subscription or VPN is included. Restrictive NAT/firewalls may prevent connections across cities. Never send a link containing sensitive tokens, or sensitive notes. Private tabs cannot be shared. Room contents are ephemeral; opening a received link is normal browsing and may be recorded in local history. Windows packaged runtime passed the two-peer loopback exchange test; cross-city compatibility remains unverified.

## Next-level Elsewhere roadmap

All ideas from the December browser-community research are tracked here, including incomplete features. The v0.1.5 workbench is a local-first prototype; functions marked partial are not the finished vision.

| Feature | v0.1.5 implementation / remaining work |
|---|---|
| Spotlight | Local cross-tool search of tabs, history, bookmarks, saved text, notes, downloads, tools and commands; Ctrl+Space |
| Intelligent Tab Universe | Host group and duplicate suggestions; manual archive and pin; automatic grouping, hibernation and topic classification later |
| Time Machine 2.0 | Automatic pre-close workspace snapshot, restore URLs and pins; layout/scroll recovery later |
| Infinite Memory | Explicitly capture bounded page text, search via Spotlight; semantic search and automatic opt-in indexing later |
| Elsewhere Together | Existing encrypted two-peer link and note room; voice, scroll sync, watch parties, cursors and group rooms later |
| Adaptive Split View | Native two-to-four website tiles in one window; saved layouts, sticky panes and drag resizing later |
| Elsewhere Pulse | Live process metrics and manual background tab release; Maximum Performance toggles throttling of loaded tabs; automatic budgets and full personalities later |
| Download Studio | Live download records, pause/resume if supported, cancel; crash recovery, speed scheduling and segmented downloads later |
| Tab DNA | Parent relationship for new windows/tabs opened by a website; full branch visualization later |
| Web Radar / Page Monitor | Manual baseline and comparison of current page visible text; scheduled checks and price extraction later |
| Smart Clipboard | Explicit text capture, copy, delete; image clipboard and history opt-in later |
| Web Canvas | Local link and note cards; draggable spatial layout, images and annotation later |
| Link Preview | Separate temporary session window, explicit HTTP(S) address |
| Digital Vault | Windows OS-encrypted local text notes; no master password or encrypted files, titles visible |
| Ghost Tabs | Archive and restore non-private tabs; pin and recently closed recovery; visual previews later |
| Session Capsules | Import/export bounded URL-only JSON with pin metadata; no cookies, passwords or private tabs |
| Identity Spaces | Opt-in isolated cookie partition for new workspace tabs; existing tabs retain sessions |
| Device Handoff | Planned: encrypted Android/desktop continuity after authenticated device pairing |
| Universal Media Hub | Audible tabs and mute/unmute; universal playback controls later |
| Web Shortcuts | Keyboard command reference and Spotlight/reopen shortcuts; customizable gestures later |
| Offline Library / Reader Studio | Store explicitly captured text offline; read/copy/delete; formatting, PDF annotations, TTS later |
| Network Doctor | Existing adapter list and page load error; per-interface probes and route selection later |
| Quick Translate | Planned: opt-in selected text or page translation, with provider/privacy controls |
| Elsewhere Drop | Planned: consent-based file transfer over authenticated encrypted room connections |
| Browser Health | Live tab and browser process diagnostics; memory attribution/timeline later |
| Smart Import | Capsule import only; standard bookmark HTML and browser migration wizard later |
| Modular Browser | Hide optional tools; no claim that hiding disables services; per-module worker lifecycle later |
| Browser personalities | Eight selectable performance modes; differentiated Gaming/Study/Developer/Minimal/Social/Eco policies planned |

Also planned: Android companion, same-device and remote authenticated sync, extension compatibility, password-manager integration, permission prompts, Chromium security update strategy, streaming/DRM compatibility, robust download recovery, production security review and public-ready release. No paid infrastructure provisioned.

## Combined v0.5.0 milestone (Windows + Android)

This combines foundations from the v0.2–v0.5 roadmap into a single development milestone rather than claiming four production releases are complete. Windows packaged runtime checks passed in build #10; Android compile/sign/verification succeeded in build #12. The initial Android job failed because the SDK was absent; retry #11 resolved the SDK and passed crypto tests but failed Java lambda compilation. Retry #12 corrected classpath and produced the APK.

| Phase | Implemented in this milestone | Still incomplete |
|---|---|---|
| v0.2 essentials | HTML bookmark import, local unpacked extension loader with explicit approval (shared session only), Windows OS-encrypted credentials with same-origin manual copy, manual Update Center | full Chrome Web Store interoperability, autofill, complete migration, signed automatic updates |
| v0.3 intelligence | Local relevance-ranked saved text, per-mode manually applied tab budgets excluding active/pinned/private/audible/loading/split tabs, media playback commands | semantic models, automatic background indexing/hibernation, fully differentiated personalities and scheduled workflows |
| v0.4 connected | Two-peer room link bundles, small file transfer (8 KiB), explicit video-position markers, encrypted tab/bookmark handoff | short room codes, authenticated accounts, GROUP rooms, voice, continuous sync, TURN relay and large file transfer |
| v0.5 mobile | Native Android Java WebView prototype, HTTPS navigation, kept tab URLs, bookmark storage, encrypted file import/export | Android device testing, full desktop feature parity, automatic sync and invite-only device identity |

The Windows/Android handoff file uses AES-256-GCM, a random 16-byte salt and 12-byte nonce, and PBKDF2-HMAC-SHA256 (310,000 iterations). The passphrase must be 12–256 characters and must be shared separately. This transfers only validated tabs and bookmarks; no cookies, passwords, private tabs or saved page text. Import is a non-destructive merge within local limits. The Android prototype accepts only HTTPS links and uses Android System WebView, not a port of Electron. It has no JavaScript/native bridge and denies WebView camera and mic permission requests. Android APK is debug signed with an ephemeral CI key; reinstalling future builds may require uninstalling the old version (which deletes local app data, so export handoff first). No Google Play account or paid infrastructure is provisioned.

To build Android locally on Linux, install JDK 17, Android SDK platform 35 and build-tools 35.0.0, then run `bash android/test-crypto.sh` and `bash android/build.sh`. The latter creates a debug signed APK at `android/build/Elsewhere-0.5.0-debug.apk`. CI runs these scripts using a fresh host. The crypto interop test uses the same AES-GCM contract on Node and Java and checks wrong-passphrase rejection.

## v0.5.1 — room reliability and mobile redesign

**Verified build #13 passed both platforms.** [Windows v0.5.1](https://github.com/lk64665/elsewhere/actions/runs/49114479841/artifacts/16676406865) · [Android v0.5.1](https://github.com/lk64665/elsewhere/actions/runs/49114479841/artifacts/16675869747). All 27 CI tests, live relay test, and packaged Electron relay room creation/join/message test passed. Android APK compiled and signature verified. Temporary artifacts expire 20 December 2026. Although automated promotion returned HTTP 403, the verified files were recovered, archive checksums validated, and the [v0.5.1 permanent release](https://github.com/lk64665/elsewhere/releases/tag/v0.5.1) was published manually with all three binaries and SHA-256 checksums. No physical Android UI test was available.

- Default multiplayer transport is now the Elsewhere encrypted WebSocket relay (Cloudflare SQLite Durable Objects with WebSocket hibernation). Host creates one private EWR2 invitation; friend joins with the same invitation. No STUN discovery, reply code, VPN, or public IP exposure to the other peer is needed for relay mode. The service sees connection metadata and forwards AES-GCM encrypted payloads, not plaintext. The invitation contains the encryption key: share it privately. No history is stored by the relay. Two peers per room; application frame and message rate limits apply. Direct EW1 mode remains available as fallback; partial discovered candidates are retained at timeout. Requires both users to install v0.5.1. Live relay and packaged Electron smoke tests are configured.
- Native Android UI reworked: rounded URL/search field, compact bottom controls (back/forward/home/tabs/three-dot menu), local home shortcuts, progress indicator, scrollable card-based tab chooser, 48dp+ controls, scalable text, Android status/navigation bar handling and keyboard resizing. Home pauses the hidden WebView; background tabs remain URL-only for memory efficiency. Layout uses dp and proportional widths rather than pixel sizes, portrait and landscape are supported by layout design. Physical-device and accessibility testing remain necessary. Android shared file handoff retained; multiplayer relay is Windows-only in this release.
- Existing test APK was debug signed with an ephemeral key. Export data before uninstall/reinstall if Android rejects an update with a different signature.

Release source for the isolated relay is in `relay/worker.mjs`. Cloudflare's Free plan supports SQLite Durable Objects; this deployment uses existing account resources without upgrading a plan. Account billing visibility is unavailable to the connector, so current account subscription or future usage costs cannot be independently verified.

## v0.5.2 — Device Link ecosystem

Device Link is separate from Multiplayer Browsing. On Windows, select the ↔ toolbar button or Collaboration → Device Link. On Android, tap ⋮ → Device Link. Create a private EWD2 invitation, copy it to the other device, then join. Both apps need internet access and must remain running. No VPN or account is needed.

- **Live Continuity:** enable sync on both devices to see the other device's current page and live HTTPS tab list. Tap Resume/Open to continue in a new tab.
- **Bookmark union:** the same opt-in merges shared HTTPS bookmarks into each device's local library; deletions do not propagate. Local items are preserved within platform limits.
- **Instant handoff:** explicitly send your current page or typed/pasted text; it arrives in an inbox, never automatically navigates or overwrites the clipboard.
- **Private by design:** random invitations and AES-GCM encrypted messages reuse the existing relay. Keep the invitation private; do not share URLs containing authentication tokens. Private desktop tabs, cookies, passwords, history, and browsing page contents are not included.
- **Android multiplayer:** create/join encrypted EWR2 friend rooms with Windows, share HTTPS pages and text, and view received links. Legacy EW1 direct mode is desktop-only.
- Pairing is session-based: one peer per device link, both apps must stay open, relay sessions expire after two hours, no cloud archive, account, automatic background reconnect, or offline sync. Only bounded snapshots (up to 30 tabs and 100 bookmarks, with byte limits) are exchanged; oversized URLs or entries may be omitted. Existing encrypted file handoff remains available.
- Release status: Windows #14 and Android #15 platform jobs passed. Download the permanent v0.5.2 prerelease from GitHub Releases. Real Android/Windows hardware interaction must still be verified.

## v0.5.3 — Horizon + Universal Clipboard

- **Horizon home:** personalized daily date, search, quick website/bookmark tiles, recently closed pages with one-click exact-URL restore and dismiss, and live news-source shortcuts. Android has responsive three-column cards and home section customization. No fabricated headlines or unsolicited background news feed.
- **Customization:** Desktop left/right sidebar, hover/pinned/compact mode, four expanded widths, density, home sections, twelve palettes, custom accent, hover preview, optional live previews and advanced tool visibility. Spotlight and themes have dedicated routes rather than duplicate menu entries.
- **Link preview:** Hover a link for a compact destination card beside the cursor. Right-click → Preview link opens an inline isolated, script-disabled HTTPS view rather than a new window. Optional live hover preview contacts sites; it is off by default. Private tabs never preview. Pages needing scripts or sign-in may not display fully.
- **Personal ID:** Pair via Device Link then choose Remember this device on both platforms. The same private invitation is the shared identity, encrypted using Windows OS encryption or Android Keystore. Both apps attempt to reconnect while running; Forget identity/Disconnect removes the saved identity on that device. This is not a cloud OAuth account or multi-device account service.
- **Universal Clipboard:** Enable on each paired device. Windows checks the system clipboard every 200 ms while mutually enabled; Android uses foreground clipboard change events. Received plain text is written to the other clipboard, with echo suppression; Android defers incoming text until focus if needed. Obvious pairing tokens, labelled secrets and OTP-like text are rejected, but filtering cannot identify all passwords or tokens. Do not enable for sensitive clipboard workflows. Private Windows tabs suppress transfer. Images/files and background Android reads are not supported. Delay depends on the network and OS; no measured latency guarantee.
- Android 10+ restricts background clipboard access. Both apps must be online; relay session expiration triggers renewal with the saved ID. No offline clipboard storage or history. Clipboard data is not persisted by Elsewhere.
- Build #16 passed both platforms. [Permanent v0.5.3 prerelease](https://github.com/lk64665/elsewhere/releases/tag/v0.5.3) includes installer, portable, APK and SHA256SUMS.txt. Physical device testing remains required before production.

## v0.6.0 — Security & Stability
- Desktop privileged IPC checks the exact local UI URL, registered top-level frame and bounded action payload; the browser shell uses a separate partition, denies permissions and downloads, and remote content keeps sandbox/context isolation.
- Encrypted room/device links now establish fresh role-bound challenges and sequence numbers. Old encrypted room messages cannot authenticate a new session; duplicate or stale messages are ignored. Clipboard messages are not retained in room item lists. **Update both devices to v0.6.0**: the invite syntax remains the same, but the newer handshake intentionally rejects older peers.
- Explicit main-process clipboard consent, private-tab suppression, additional obvious credential patterns blocked. Filtering is not a guarantee against leaking secrets; disable clipboard sync for sensitive work.
- Preview requests limited to public-looking HTTPS DNS destinations, same origin and GET/HEAD only; no cross-origin subresources, redirects, or downloads. This is not complete DNS-rebinding/SSRF protection. Local/private destinations show metadata only.
- Desktop saves use atomic writes, a last-known-readable backup, and corrupt-profile preservation/recovery. A page renderer crash returns to a recoverable home screen with Reload.
- Android explicitly cancels invalid TLS certificates, disables file-origin access, and clears queued clipboard text when consent is lost.
- CI performs one Windows and Android build on package-version changes; docs-only commits do not start builds. Manual runs remain possible.
- Security checks are targeted, not an independent audit; physical compatibility, long-lived release signing and verified auto-updates remain pending for v0.7–v0.9.
