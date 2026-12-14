# Browser accounts and service automations

Desktop only. Browser accounts aren't synced to Android and are not permission to post.

## Google setup

1. In a Google Cloud project you control, configure the OAuth consent screen, add your account as a test user if needed, and create an OAuth client of type **Desktop app**.
2. In Elsewhere, open **Settings → Browser accounts**. Save the Desktop client ID and the client secret if provided by Google. Do not paste them into a website or a chat. Elsewhere stores configuration in the operating system's encrypted storage; unsupported keychains are refused.
3. Choose **Sign in with Google**. Google opens in your system browser. The loopback callback returns to Elsewhere; only basic verified profile details are retained. This never requests Gmail, Drive, or upload access.
4. Add a second Google identity with the same button. Choose a preferred identity for an app to use its own cookie partition from the app launcher. Sign in inside that app’s session as required. Forgetting the Elsewhere account does not sign you out of websites or revoke grants in Google.

## LeetCode

Enable a daily practice reminder and choose a time. Clicking the notification opens practice. Elsewhere does not store LeetCode credentials, solve or submit problems, or drive the site's UI in the background.

## Publishing worker

YouTube and Instagram independently need your own authorized publishing worker, using each platform's official upload or publishing API. The worker must own the media queue, captions, deduplication, status, platform OAuth, and an allowlist of approved content. Browser sign-in only identifies you in Elsewhere; it is not YouTube or Instagram API authorization. A progress dashboard URL or an n8n test webhook is not a publishing worker.

Register each public HTTPS endpoint and a private bearer token from the owner-only Automations panel. Use a production endpoint with no query string. The endpoint receives:

```http
POST /your-approved-queue
Authorization: Bearer <worker-secret>
Content-Type: application/json
Idempotency-Key: <installation-id>:youtube:2026-12-14

{"version":1,"action":"run-approved-queue","platform":"youtube","runId":"<installation-id>:youtube:2026-12-14"}
```

Instagram uses `instagram` in both fields. Authenticate the bearer token, validate the platform against its configured destination, and atomically persist the run ID before any upload. A 2xx means accepted, not published; use worker logs for per-clip status. This contract works with an n8n production Webhook node configured for header authentication and a separate, idempotent publishing workflow. The existing Shorts Studio worker or site isn't automatically connected to this endpoint.

Schedules are off by default and use local system time. A missed day is never backfilled. One dispatch per platform per day is attempted, including Run now. Elsewhere doesn't retry unknown outcomes, follow redirects, or send credentials to resolved private addresses. Only approve a worker you control and explicitly trust to upload its approved queue.

## LeetCode Practice Queue

Open **Browser Automations → LeetCode → Practice queue** (desktop). Save your own code, or import a solution file up to 32 KiB. The queue rejects identical entries for the same problem and language and stays on this computer. **Copy & open problem** puts the selected code on your clipboard and opens the ordinary practice page using your Elsewhere LeetCode session. Paste into LeetCode, choose the correct language, and submit yourself. Use **Mark submitted** to record your own result; it does not check LeetCode or create a submission. The queue excludes contest URLs and never sends code to a remote autosolver.
