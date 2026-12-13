# Architecture
Desktop today: Electron main process owns native Chromium WebContentsViews and local data. A trusted local shell and separate trusted sidebar view are sandboxed and communicate with explicit IPC actions. Remote pages do not have a preload or access to privileged IPC. Native sidebar is overlaid above the active webpage. Window owns all tab lifecycle. Default website permissions are denied.

Source files: src/main.cjs (engine), src/preload.cjs (bridge), src/model.cjs (portable logic), src/ui.js and style.css (interface). Local JSON store under application userData; atomically replaced. No auth or network service is configured.

## Shared data contract (proposed sync v1)
Each user has stable opaque UUID; devices have separate revocable ID and public key. Server-enforce account and device caps transactionally. Sync record envelope: schemaVersion, userId, deviceId, recordId, collection, modifiedAt, deletedAt, encryptedPayload. Collections: workspaces, bookmarks, opt-in history metadata, snapshots, theme preferences, canvas nodes, manual shopping records, URL workflows. No session cookies, passwords, browser credentials or private tabs. Resolve conflicts by record version + tombstone strategy; encryption and key exchange must be independently tested. Avoid using client-side limits as authorization.

## Android (not yet implemented)
Prototype native Kotlin app using a supported Android web engine with per-tab state and navigation. Use same palette tokens and portable records. Provide left-edge workspace drawer, bottom navigation, local database, Android lifecycle and permission UX. Test private browsing and safe download handling. Ship signed APK only after actual emulator/device tests. Desktop-only features such as floating websites or per-adapter routing require platform-specific capabilities and must be labeled accurately.

## Windows Network Compass
Current diagnostic lists OS adapters only. Real module must identify routes and permitted interfaces, resolve DNS on that interface, verify TLS and HTTP without disabling certificate checks, keep connections consistent per site, detect loss, ask consent on metered network and test multi-interface IPv4/IPv6. Never advertise unverified geo bypass. Use native API approach backed by a loopback-only authenticated helper, audited before connection; no public listener, remote relay or VPN dependency.

## Multiplayer
Use authenticated invite-only rooms and WebRTC data channels plus a narrowly scoped signaling service. Shared tabs are URLs only; no credential/session export. Sharing always explicit and revocable with participant and device caps. Provide free-tier usage guardrails and LAN-only fallback if relay cost is unacceptable.
