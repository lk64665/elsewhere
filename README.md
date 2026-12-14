<div align="center">
  <img src="./assets/logo.png" alt="Elsewhere logo" width="112" />

  # elsewhere.
  **A more personal way to explore the internet.**

  A local-first browser workspace for Windows, with a native Android companion.

  ![Build](https://img.shields.io/badge/verified%20build-0.6.0-8d80bd)
  ![Platforms](https://img.shields.io/badge/platforms-Windows%20x64%20%7C%20Android-427eaa)
  ![Status](https://img.shields.io/badge/status-experimental%20preview-e9a76c)

  [Download Windows x64](https://github.com/lk64665/elsewhere/actions/runs/49120447346/artifacts/16679255820) · [Download Android APK](https://github.com/lk64665/elsewhere/actions/runs/49120447346/artifacts/16679265230) · [v0.5.3 prerelease](https://github.com/lk64665/elsewhere/releases/tag/v0.5.3) · [Development notes](./brain.md)
</div>

## Download

| Version | Where to get it | What's included |
| --- | --- | --- |
| **v0.6.0 · latest verified build** | [Windows x64 ZIP](https://github.com/lk64665/elsewhere/actions/runs/49120447346/artifacts/16679255820) · [Android APK ZIP](https://github.com/lk64665/elsewhere/actions/runs/49120447346/artifacts/16679265230) | Windows ZIP contains the installer and portable executable; Android ZIP contains the debug APK. Sign in to GitHub and extract the ZIP before installing. These [build #17](https://github.com/lk64665/elsewhere/actions/runs/49120447346) downloads expire December 20, 2026. |
| **v0.5.3 · latest published prerelease** | [GitHub Releases](https://github.com/lk64665/elsewhere/releases/tag/v0.5.3) | Windows installer, Windows portable executable, Android debug APK and SHA-256 checksums. These are release assets, not temporary CI downloads. |

Windows builds are unsigned, and Android builds use a debug signing key. If Android rejects an in-place update because the key changed, export your tabs and bookmarks with **Handoff** before uninstalling. Uninstalling removes local app data. iOS is not supported.

## What's new in v0.6.0

- **Browser isolation:** Stricter checks on which parts of the browser can call privileged desktop functions, an isolated browser UI, and tighter limits on live link previews.
- **Device Link and multiplayer:** A fresh handshake for each session, rejection of duplicate or stale messages, and tighter clipboard consent. **Update both peers together:** v0.6.0 does not connect to older peers.
- **Profile recovery:** Atomic saves and a last-known-readable backup help recover a damaged desktop profile. A crashed page can be reloaded from a recovery screen.
- **Android safeguards:** Invalid TLS certificates are rejected, file-origin access is disabled, and queued clipboard data is cleared when consent ends.

[Build #17](https://github.com/lk64665/elsewhere/actions/runs/49120447346) succeeded on Windows and Android. The workflow runs automated tests, including live relay and Device Link checks, a packaged Windows launch test, and Android build and APK signature checks. That is not an independent security audit or a physical Windows-to-Android latency test.

## Everyday browsing

- **Horizon home:** Search, shortcuts, bookmarks, and one-click reopening of recently closed pages. News tiles link to news destinations rather than fetching a background feed.
- **Make it yours:** Place the desktop sidebar on either side, use hover/pinned/compact modes, choose its width and density, set a theme or accent, and show or hide home sections and tools.
- **Link preview:** Hover on desktop for a small destination card; use **Preview link** in the right-click menu for an isolated inline view. Live previews are optional; script-heavy or signed-in pages may not render fully.
- **Workspaces and tools:** Vertical tabs, history, bookmarks, private tabs, Spotlight, workspace snapshots and experimental productivity tools. Desktop and Android do not have feature parity.
- **Shields:** Desktop ad and tracker blocking uses Ghostery Adblocker, EasyList and EasyPrivacy. You can turn it off or add a site exception. It does not block every ad. Windows VPN controls manage an existing system profile; Elsewhere does not supply a VPN or bypass regional limits.

## Browser accounts and automation (desktop preview)

Open **Browser accounts** from the desktop toolbar or Settings. Use **Sign in with Google** to set the browser identity. A Google Desktop OAuth client needs to be configured first. The authorization opens in your system browser and uses an ephemeral loopback with PKCE. Elsewhere stores only the verified profile details; it does not save Google access tokens or copy your system browser’s cookies. This is not a login to every website.

Normal app tabs opened from the Accounts or Automations panel respect the current workspace’s browsing session. Choose a **separate session** for an app and sign in on that tab to keep its cookies separate. Selecting a preferred Google identity gives a hint about which email to choose; it does not authorize a site. Private tabs remain separate. See [setup and worker contract](docs/browser-accounts-automation.md).

Open **Browser Automations** to schedule a LeetCode practice reminder, connect a publishing worker for approved YouTube or Instagram queues, or reopen saved link sets. Scheduled triggers only run while Elsewhere is open. Nothing is enabled by default.

## Link Windows and Android

1. Open **Device Link** via the desktop toolbar or Android's **⋮** menu.
2. Create a private invitation on one device and join with it on the other. Choose **Remember this device** on both if you want to reconnect later.
3. Enable sync on both for eligible tabs and bookmarks. You can also explicitly send a page or text to the other device. Enable **Clipboard** on each device only if you want plain text copied across automatically.

Both apps need to be online. Android clipboard sharing requires the app to be in the foreground. Clipboard history, image/file clipboard sharing, offline sync and a cloud login are not supported. Keep invitations private and turn clipboard sync off for sensitive work. Private desktop tabs, cookies and saved passwords aren't synced. For collaborating with a friend rather than pairing your own devices, open **Multiplayer Browsing** and share the room invitation privately.

## Develop locally

The desktop uses Electron and Chromium. The Android app uses Java and Android System WebView. Most browser data is stored locally.

**Desktop** (Node.js 24 and npm):

```powershell
npm install
npm run filters:fetch
npm test
npm run check
npm start
```

For a Windows x64 package, run `npm run dist:win`, then `npm run smoke:win`. For an Android debug APK, use JDK 17 and Android SDK platform/build-tools 35 on Linux, set `ANDROID_SDK_ROOT`, then run `bash android/test-crypto.sh` and `bash android/build.sh`.

- [Build workflow](.github/workflows/build.yml) · [Release promotion workflow](.github/workflows/release.yml)
- [Design and development history](./brain.md) · [Filter attribution](./assets/filters/NOTICE.txt)

## Preview status

Elsewhere is experimental, not a production browser for sensitive browsing. Real-device compatibility and clipboard latency, long-lived release signing, verified automatic updates, and independent security review are still ahead of v1.0.

Developed by **[Lakshay Bansal](https://github.com/lk64665)**. Built for curiosity.
