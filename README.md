# Noor Imran & Samreen — Nikah invitation

A scroll-through 3D wedding invitation: a night sky of lanterns, a white-domed masjid at dawn, the doors opening into an arched hall, five lanterns that reveal the Nikah details, the venue, an RSVP sent over WhatsApp, duas on the fountain and a finale of rising lanterns.

It is one static file, `index.html`. three.js and the fonts load from public CDNs, so there is no build step.

## Edit the details

Open `index.html` and change the `CONFIG` block near the bottom (search for `EDIT THE INVITATION DETAILS HERE`):

- `start` / `end` — Nikah time in India time, e.g. `2026-12-28T11:00:00+05:30`
- `venue`, `address`, `mapUrl` — venue name, street address (hidden while empty) and the Google Maps link
- `groomParents`, `brideParents`
- `whatsapp` — family number with country code, digits only (RSVPs and duas are sent here)
- `phone` — optional, adds a Call button
- `replyBy`, `city`, `notes`

The weekday, Hijri date, countdown and Google Calendar link are all worked out from `start`.

## Preview

Double-click `index.html`, or run any static server in this folder.

## Deploy on Vercel

1. Push this repo to GitHub.
2. On vercel.com: **Add New → Project → Import** this repo.
3. Framework preset **Other**, leave Build Command and Output Directory empty, then **Deploy**.

Every push to `main` redeploys.

## Personal links

Add a guest's name to the end of the link to pre-fill the reply form: `https://your-site.vercel.app/#Abdul-Kareem`.
