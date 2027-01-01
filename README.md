# Telehealth starter: video visits from a link (Next.js)

The clinic makes a visit, the patient opens a link, agrees and joins. No app to install, no database, and your MediaSFU
key stays on your server.

[Live demo](https://mediasfu.com/showcases/telehealth?utm_source=tpl-telehealth&utm_medium=template&utm_campaign=growth-2026q4) · [Docs](https://mediasfu.com/docs/usage/quickstart/?utm_source=tpl-telehealth&utm_medium=template&utm_campaign=growth-2026q4) · [Get a free key](https://mediasfu.com/api-keys?utm_source=tpl-telehealth&utm_medium=template&utm_campaign=growth-2026q4)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FMediaSFU%2Fstarter-nextjs-telehealth&env=MEDIASFU_API_USERNAME,MEDIASFU_API_KEY,CLINIC_ACCESS_CODE,VISIT_LINK_SECRET&envDescription=MediaSFU%20API%20username%20and%20key%2C%20a%20clinic%20access%20code%2C%20and%20a%2032%2B%20character%20link%20secret&envLink=https%3A%2F%2Fmediasfu.com%2Fapi-keys%3Futm_source%3Dtpl-telehealth%26utm_medium%3Dtemplate%26utm_campaign%3Dgrowth-2026q4&project-name=telehealth-consults&repository-name=telehealth-consults)
[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/MediaSFU/starter-nextjs-telehealth)
[![Run on Replit](https://replit.com/badge/github/MediaSFU/starter-nextjs-telehealth)](https://replit.com/github/MediaSFU/starter-nextjs-telehealth)

![The clinic desk with the two links of a new visit](docs/images/clinic-desk.webp)

## What you get

- **Clinic desk:** staff enter an access code and two names, and get one link for the clinician and one for the patient.
- **Patient page:** consent first (saved with time and wording version), then the visit. A patient who is early keeps
  their place and joins by themselves when the clinician arrives.
- **Video that suits weak connections:** the room starts at 320×180 to leave room for clear sound, and people can turn
  the camera off.
- **Links that expire:** each link opens one room for one person and stops working 30 minutes after the visit should end.
- **Sign language, if you switch it on:** an avatar signs what the clinician says, for Deaf patients.
- **Recording is off** in this starter.

Need a waiting-room queue, recording with consent, AI visit notes to sign and a Flutter patient app? Take the full
[MediaSFU telehealth kit](https://github.com/MediaSFU/mediasfu-telehealth-kit).

**Add more when you need it:** [live translation](https://mediasfu.com/live-translation-api) in 50+ languages, [AI agents by web and phone](https://mediasfu.com/ai-agents) and [widgets](https://mediasfu.com/widgets/) for your website.

**Already meeting in Zoom, Teams or Google Meet?** [Meeting Assist](https://mediasfu.com/meeting-assist) adds live translation, captions and AI notes to the call you are in, with the Chrome extension or the MediaSFU app on Windows, Mac, Linux, iPhone and Android. Nobody else in the call installs anything. It's a separate MediaSFU product.

## Quick start

You need Node.js 22.6 or newer and a sandbox key from
[mediasfu.com/api-keys](https://mediasfu.com/api-keys?utm_source=tpl-telehealth&utm_medium=template&utm_campaign=growth-2026q4). You start with 50,000 free minutes that never expire, no card.

```bash
git clone https://github.com/MediaSFU/starter-nextjs-telehealth.git
cd starter-nextjs-telehealth
npm install
cp .env.example .env.local   # fill in the first four values
npm run dev
```

1. Open <http://localhost:3000> and create a visit.
2. Open the clinician link and press **Start consult**.
3. Open the patient link in a second browser, agree and join.

You should see two video tiles and hear yourself from the other browser.

## How it works

```text
Clinic desk ── POST /api/visits ──▶ your server ── create the room ──▶ MediaSFU
Patient     ── POST /api/consent ─▶ your server (saves the consent)
Both        ── POST /api/join ────▶ your server ── join the room ────▶ MediaSFU
```

| File | What it does |
| --- | --- |
| `lib/mediasfu.ts` | Calls MediaSFU from the server and sets up the room |
| `lib/visit-token.ts` | Signs and checks the visit links |
| `app/api/visits/route.ts` | Creates the room and both links |
| `app/api/join/route.ts` | Joins with the room and name in the link, whatever else the browser sends |
| `app/api/consent/route.ts` | Saves the consent. It writes a log line: send it to your records instead |
| `app/visit/[token]/ConsultRoom.tsx` | The video room, joined by itself |

## Settings

| Variable | What it is |
| --- | --- |
| `MEDIASFU_API_USERNAME`, `MEDIASFU_API_KEY` | Your MediaSFU key. Server only |
| `CLINIC_ACCESS_CODE` | What staff type to create a visit, 8 characters or more |
| `VISIT_LINK_SECRET` | Signs the links, 32 characters or more: `openssl rand -hex 32` |
| `SIGN_LANGUAGE` | Optional. `asl`, `bsl` or `asl-both`, see below |
| `ALLOWED_APP_ORIGINS` | Optional. Your own web front ends, comma-separated, such as the [Flutter app](https://github.com/MediaSFU/starter-flutter-consult) |

## A visit with a Deaf patient

Set `SIGN_LANGUAGE`, and the clinic desk gets a tick box for sign language. In a visit with the box ticked, a 3D avatar joins and
signs what is said in English:

- `asl`: in American Sign Language
- `bsl`: in British Sign Language
- `asl-both`: in ASL, and the patient's own ASL signing becomes captions for the clinician (beta, one sign at a time)

Deaf patients join in the browser for now; the Flutter app doesn't show the avatar in its own place yet. The avatar takes a seat
of its own, so the spare one stays free. For medical visits, check what your local rules require. A
qualified interpreter can join the same room.

It needs your account's production key, a paid plan and sign credit, from $0.06 a minute. We turn it on for your account when
you ask [support](mailto:support@mediasfu.com). [How it works](https://mediasfu.com/docs/usage/sign-assist/?utm_source=tpl-telehealth&utm_medium=template&utm_campaign=growth-2026q4)

## Before real patients use it

- Replace `CLINIC_ACCESS_CODE` with your staff sign-in.
- Keep consent records in your own database or health record. With `asl-both`, tell patients that their signing is read by
  software, and add it to the consent text.
- Serve it over HTTPS, use a production key and add your domain under
  [allowed domains](https://mediasfu.com/docs/api-reference/http/domains?utm_source=tpl-telehealth&utm_medium=template&utm_campaign=growth-2026q4).

## Problems?

| You see | Do this |
| --- | --- |
| "Wrong clinic access code" | Set `CLINIC_ACCESS_CODE`, at least 8 characters |
| "Could not create the consult room" | Check the API username and key. Demo keys can't create rooms |
| "VISIT_LINK_SECRET must be at least 32 characters" in the server log | Make one with `openssl rand -hex 32` |
| Camera or microphone blocked | Use HTTPS or localhost, and allow access |

## More

[Kits and starters](https://mediasfu.com/kits?utm_source=tpl-telehealth&utm_medium=template&utm_campaign=growth-2026q4) · [React SDK guide](https://mediasfu.com/docs/sdks/reactjs/?utm_source=tpl-telehealth&utm_medium=template&utm_campaign=growth-2026q4) ·
[Reference for AI coding tools](https://mediasfu.com/docs/usage/llm-reference?utm_source=tpl-telehealth&utm_medium=template&utm_campaign=growth-2026q4) · [Pricing](https://mediasfu.com/pricing?utm_source=tpl-telehealth&utm_medium=template&utm_campaign=growth-2026q4) ·
[Support](https://mediasfu.com/support?utm_source=tpl-telehealth&utm_medium=template&utm_campaign=growth-2026q4)

MIT licensed.
