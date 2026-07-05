# Emme & Portia — RSVP Form & Tracker

A burgundy-themed RSVP form matching your Canva wedding invitation, plus a private tracker dashboard.

## Pages

| Page | URL | Purpose |
|------|-----|---------|
| **RSVP Form** | `index.html` | Link this from your Canva "RSVP HERE" button |
| **Tracker** | `tracker.html` | Private dashboard to view and export responses |

## Quick Start (Canva Link)

1. **Host the site** — deploy this folder to [Netlify](https://netlify.com), [Vercel](https://vercel.com), or [GitHub Pages](https://pages.github.com) (drag-and-drop works on Netlify).
2. **Copy your RSVP URL** — e.g. `https://your-site.netlify.app/index.html`
3. **In Canva** — select the "RSVP HERE" button → Add link → paste your RSVP URL.

## Environment variables

Copy `.env.example` to `.env.local` and fill in your Supabase values:

| Variable | Used by | Notes |
|----------|---------|-------|
| `SUPABASE_URL` | RSVP + tracker | Project URL from Supabase API settings |
| `SUPABASE_ANON_KEY` | RSVP + tracker | Public anon key (safe for browser) |
| `SUPABASE_SERVICE_ROLE_KEY` | Not used in browser | Keep private; for admin scripts only |
| `TRACKER_PASSWORD` | tracker.html | Password for the RSVP dashboard |

Then generate the browser config:

```bash
npm run config
```

This writes `js/config.js` from `.env.local`. Run it again whenever you change env values.

## Set Up Data Storage

1. Create a **free** [Supabase](https://supabase.com) project.
2. Add credentials to `.env.local` (see above) and run `npm run config`.
3. Open **SQL Editor** and run `supabase/migration.sql`.
4. Add guests in **Table Editor → wedding_guests**.

## Tracker Access

- Open `tracker.html` on your hosted site (e.g. `https://your-site.netlify.app/tracker.html`)
- Default password: set in `.env.local` as `TRACKER_PASSWORD`
- Features: live stats, search, refresh, CSV export

## Local Preview

```bash
cd "/Users/ecko/Desktop/Emme and Portia Tracker"
python3 -m http.server 8080
```

Then open http://localhost:8080

## Files

```
index.html          ← RSVP form (link from Canva)
tracker.html        ← Admin dashboard
css/styles.css      ← Burgundy wedding theme
js/config.js        ← Supabase + tracker password
js/rsvp.js          ← Form logic
js/tracker.js       ← Dashboard logic
supabase/migration.sql
assets/bg-texture.png
```

## Wedding Details (editable in index.html)

- **Couple:** Emme & Portia
- **Date:** November 27, 2026 · 3:00 PM
- **Venue:** L'Aquinum Garden Antipolo Event Venue
- **RSVP deadline:** October 15, 2026
