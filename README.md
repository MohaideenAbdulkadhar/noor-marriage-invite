# Noor Imran & Samreen — Nikah invitation

A scroll-through 3D wedding invitation: a night sky of lanterns, a white-domed masjid at dawn, the doors opening into an arched hall, five lanterns that reveal the Nikah details, the venue, duas on the fountain and a finale of rising lanterns.

The invitation is one static file, `index.html`. three.js and the fonts load from public CDNs, so there is no build step. `api/duas.js` saves the guests' duas and `duas.html` is the couple's private page.

## Edit the details

Open `index.html` and change the `CONFIG` block near the bottom (search for `EDIT THE INVITATION DETAILS HERE`):

- `groomParents`, `brideParents` — shown on the family scrolls
- `start` / `end` — Nikah time in India time, e.g. `2026-12-28T11:00:00+05:30`
- `venue`, `address`, `mapUrl` — venue name, street address (hidden while empty) and the Google Maps link
- `whatsapp` — family number with country code, digits only (the venue's WhatsApp button; duas go here while online saving is off)
- `phone` — optional, adds a Call button
- `city`, `notes`

The weekday, Hijri date, countdown and Google Calendar link are all worked out from `start`.

## Preview

Double-click `index.html`, or run any static server in this folder.

## Deploy on Vercel

1. Push this repo to GitHub.
2. On vercel.com: **Add New → Project → Import** this repo.
3. Framework preset **Other**, leave Build Command and Output Directory empty, then **Deploy**.

Every push to `main` redeploys.

## Switch on the shared duas

Until this is done, a dua stays on the guest's own phone and they are offered WhatsApp instead.

1. In the Vercel project: **Storage → Create Database → Upstash for Redis**, free plan, and connect it to this project.
2. **Settings → Environment Variables**: add `ADMIN_KEY` with a long random value. Never put it in this repo.
3. **Deployments → ⋯ → Redeploy**. New variables only apply to new deployments.

Every guest then sees every dua. The couple's private page, with a Delete button on each dua, is `https://your-site.vercel.app/duas.html#ADMIN_KEY-value`.

Check the saving code with `node --test`.

## Personal links

Add a guest's name to the end of the link to pre-fill their name on the dua form: `https://your-site.vercel.app/#Abdul-Kareem`.
