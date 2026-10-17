# Telehealth video consults (Next.js + MediaSFU)

A clinic creates a consult, the patient agrees and joins from a link, and the two talk over video that holds up on weak
mobile data. No database, no app install for the patient, and your MediaSFU key never reaches the browser.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FMediaSFU%2Fstarter-nextjs-telehealth&env=MEDIASFU_API_USERNAME,MEDIASFU_API_KEY,CLINIC_ACCESS_CODE,VISIT_LINK_SECRET&envDescription=MediaSFU%20API%20username%20and%20key%2C%20a%20clinic%20access%20code%2C%20and%20a%2032%2B%20character%20link%20secret&envLink=https%3A%2F%2Fmediasfu.com%2Fapi-keys%3Futm_source%3Dtpl-telehealth%26utm_medium%3Dtemplate%26utm_campaign%3Dgrowth-2026q4&project-name=telehealth-consults&repository-name=telehealth-consults)
[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/MediaSFU/starter-nextjs-telehealth)
[![Run on Replit](https://replit.com/badge/github/MediaSFU/starter-nextjs-telehealth)](https://replit.com/github/MediaSFU/starter-nextjs-telehealth)

## What you get

- **Clinic desk** (`/`): staff enter the clinic access code, a clinician name and a patient name, and get two signed links.
- **Patient flow** (`/visit/<link>`): consent to a video consult (recorded with a timestamp and wording version), a
  short "you are in the waiting room" step, then the consult.
- **Consult room**: MediaSFU's ready-made room at QnHD (320×180) so audio stays clear on 3G and crowded Wi-Fi; camera
  off falls back to audio only. Recording is switched off in this starter.
- **Links that expire**: each link names one room, one role and one person, and stops working 30 minutes after the
  consult should have ended.

## Run it in five minutes

1. Get a sandbox API username and key at
   [mediasfu.com/api-keys](https://mediasfu.com/api-keys?utm_source=tpl-telehealth&utm_medium=template&utm_campaign=growth-2026q4)
   (free to start).
2. Copy `.env.example` to `.env.local` and fill in the four values.
3. `npm install && npm run dev`, then open <http://localhost:3000>.
4. Create a consult, open the clinician link, and open the patient link in a second browser.

Use participant names of 2–10 ASCII letters and digits, starting with a letter. Choose different names for the clinician
and patient; reserved words such as `return` and `null` are unavailable.

**Check it works:** both windows show two video tiles and you hear yourself from the other tab.

## How it works

```text
Clinic desk ──POST /api/visits──▶ your server ──POST /v1/rooms {action:"create"}──▶ MediaSFU
Patient     ──POST /api/consent─▶ your server (logs consent)
Room        ──POST /api/join────▶ your server ──POST /v1/rooms {action:"join"}────▶ MediaSFU
```

| File | Purpose |
| --- | --- |
| `lib/mediasfu.ts` | Server-only MediaSFU calls; builds the QnHD consult room |
| `lib/visit-token.ts` | Signs and checks visit links (HMAC-SHA256) |
| `app/api/visits/route.ts` | Creates the room and both links |
| `app/api/join/route.ts` | Joins with the room and name from the link, ignoring anything else the browser sends |
| `app/api/consent/route.ts` | Records consent; replace the log line with your EHR or database |
| `app/visit/[token]/ConsultRoom.tsx` | The MediaSFU room, auto-joined, with the recording control replaced by a notice |

## Before real patients use it

- Replace `CLINIC_ACCESS_CODE` with your staff sign-in.
- Store consent records in your own database or EHR.
- Use a production API key and add your domain under
  [allowed domains](https://mediasfu.com/docs/api-reference/http/domains?utm_source=tpl-telehealth&utm_medium=template&utm_campaign=growth-2026q4).
- Need waiting-room queues, consent-gated recording, an AI scribe draft and a Flutter patient app? Use the full
  MediaSFU telehealth kit, which shares this flow.

## Common problems

| Symptom | Fix |
| --- | --- |
| "Wrong clinic access code" | `CLINIC_ACCESS_CODE` must be set and at least 8 characters |
| "VISIT_LINK_SECRET must be at least 32 characters" | Generate one with `openssl rand -hex 32` |
| "Could not create the consult room" | Check the API username and key; demo keys can't create rooms |
| Camera or mic blocked | Open the site over HTTPS (or localhost) and allow access |

## Learn more

- [MediaSFU reference for AI coding tools](https://mediasfu.com/docs/usage/llm-reference?utm_source=tpl-telehealth&utm_medium=template&utm_campaign=growth-2026q4)
- [React SDK guide](https://mediasfu.com/docs/sdks/reactjs?utm_source=tpl-telehealth&utm_medium=template&utm_campaign=growth-2026q4)
- [Pricing](https://mediasfu.com/pricing?utm_source=tpl-telehealth&utm_medium=template&utm_campaign=growth-2026q4)

MIT licensed.
