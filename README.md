<div align="center">
  <img src="./assets/logo.png" alt="Elsewhere logo" width="112" />

  # elsewhere.

  **A more personal way to explore the internet.**

  An original, colourful, local-first browsing workspace built for Windows and planned for Android.

  ![Version](https://img.shields.io/badge/version-0.1.4-8d80bd)
  ![Platform](https://img.shields.io/badge/platform-Windows%20x64-427eaa)
  ![Engine](https://img.shields.io/badge/engine-Chromium%20%2B%20Electron-5b9c91)
  ![Status](https://img.shields.io/badge/status-private%20prototype-e9a76c)

  [Download Windows prototype](https://github.com/lk64665/elsewhere/actions/runs/49107463855/artifacts/16672769830) · [Build results](https://github.com/lk64665/elsewhere/actions/runs/49104645562) · [Development roadmap](./brain.md)
</div>

## About Elsewhere

Elsewhere is an independently developed browser for exploring, organizing and collaborating on the web. It brings a compact browsing interface, colourful themes, productivity tools and privacy controls together in one application.

The project is designed for a small, private group of up to 10 invited users and 20 approved devices. Development targets zero recurring infrastructure cost where practical. Windows is the first supported prototype platform; Android, cross-device sync and collaboration are planned, and iOS is deferred.

> **Development status:** v0.1.4 is an experimental private prototype, not a security-audited production browser. The Windows build and automated launch checks have passed; some features are early prototypes or planned. Do not use it for sensitive browsing until further security and compatibility review.

## Download

[**Elsewhere Windows x64 (v0.1.4)**](https://github.com/lk64665/elsewhere/actions/runs/49104645562/artifacts/16672207963)

The private GitHub Actions artifact includes an unsigned Windows installer and portable executable. GitHub sign-in and repository access are required. The artifact has a retention period; use the latest successful build in [Actions](https://github.com/lk64665/elsewhere/actions) if it expires. Windows may warn about unsigned software; do not bypass security warnings blindly.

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
