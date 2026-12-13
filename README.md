# elsewhere.
A private, colourful, personal browsing workspace. **Developer prototype v0.1.0**, not ready for sensitive daily browsing.

Windows-first Electron-based source prototype; Android and invite-only sync are planned; iOS deferred. Branding includes the approved original logo and startup chime/video. Altogether eleven signature features are tracked in [brain.md](brain.md).

## Local development
Install Node.js 24 plus npm and ensure internet access for Electron downloads.
```powershell
npm install
npm test
npm run check
npm start
```
Build an unsigned Windows installer/portable app on Windows: `npm run dist:win`. This has not yet been run. Do not ignore certificate failures or bypass OS/browser security checks. There is no configured backend, hosted login or multiplayer yet.

## Implemented at source level
Native web tabs, workspaces, basic toolbar, private tab partition, local bookmarking/history and session storage. An overlay sidebar expands on hover and can be pinned. Twelve themes, startup video/sound settings, local feature prototypes (see the project brain). Permission requests are denied in this early version.

## Feature status
Read [brain.md](brain.md) before continuing; it lists exact scope, limitations, next milestones and the change log. [Architecture](docs/architecture.md) covers Windows, Android, sync and Network Compass. Tests validate pure model functions; GUI and networking still need runtime testing. The app is not a Min fork: the initial source is original while upstream access is unavailable.

No paid services are required to develop locally. Private distribution and upstream code reuse must preserve required licenses and notices.
