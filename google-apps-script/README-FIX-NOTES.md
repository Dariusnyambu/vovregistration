# Fix applied: "Failed to fetch" / CORS error on Mark Present

## What was happening

Clicking **Mark Present** (or registering a walk-in) failed with:

```
Access to fetch at '...script.google.com/.../exec' from origin 'http://localhost:5173'
has been blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present
```

## Why

Google Apps Script web apps reliably attach CORS headers (`Access-Control-Allow-Origin`)
to **GET** responses, but not consistently to **POST** responses — this is a known
platform limitation, not a bug in this project's `Code.gs`. The frontend's `checkIn`
and `walkIn` calls were sent as POST, which triggered this failure in the browser.

## Fix

`src/api/client.ts` now sends `checkIn` and `walkIn` as **GET** requests (via a new
`gasMutate()` helper) instead of POST. `Code.gs`'s `doGet(e)` already routes both
actions to the exact same handler functions (`markAttendance`, `registerWalkIn`) as
`doPost(e)` did, so behavior is unchanged server-side — only the transport changed.

No changes were needed in `Code.gs` itself; it was already correct.

## You still need to do this once

If your live Apps Script deployment's `Code.gs` doesn't already match the
`Code.gs` in this folder, paste this file's contents into your Apps Script editor and:

**Deploy → Manage deployments → (pencil/edit icon) → Version: New version → Deploy**

Also confirm in that same dialog:
- Execute as: **Me**
- Who has access: **Anyone**

Then redeploy this updated frontend (`npm run build`, or `npm run dev` for local testing).
