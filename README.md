# Just In Time Training Hub

Three apps on one server:

| Portal | URL | Who |
|---|---|---|
| Store App (mobile / tablet / laptop, installable) | `/` | Store teams |
| Management Dashboard | `/management` | Authorized management users |
| Admin Dashboard | `/admin` | Administrators |

## Run

```bash
npm start            # http://localhost:3000  (PORT=8080 npm start to change)
```

Needs Node 18+ and nothing else (no dependencies). Data is stored in `data/db.json` and uploaded files are stored in `data/uploads/`. Back up the `data/` folder.

## Demo logins (sample data)

- **Store:** any store from the list, password `store@123`, manager PIN `1234` (unlocks the store's reports)
- **Management:** `management` / `manage@123` (all stores). `regional` / `regional@123` (4 stores, limited modules)
- **Admin:** `admin` / `admin@123`

Change these passwords before go-live. To restore the sample data, use Admin → Settings → Reset, or run `npm run reset`.

## What each portal does

- **Store App:** login → home → choose brand → choose model → training video → product details (Overview, Specifications, How to Set, More). Training progress and saved models are tracked per store. Reports open only after the manager PIN is entered. Notifications appear under the bell.
- **Training videos:** upload an MP4 file or paste a YouTube, Vimeo or .mp4 link. A model with no video plays an auto-generated, narrated presentation built from its highlights and selling points (useful for in-house brands).
- **Management:** dashboard tiles, store-wise and month-wise training and mystery shopping reports (each user has their own New/Viewed status), score trends, training completion, notifications to stores, product updates, and help.
- **Admin:** add, edit, deactivate or delete stores and reset their passwords and PINs. Manage brands, models (photos, videos, specs, highlights, FAQs), single and bulk report uploads, product updates and notifications. Create management users and choose which stores and modules each one can see.

> The model references, prices and specifications in the sample data are placeholders. Check them against the brand catalogues before go-live.

## Deploying

Run `node server.js` behind HTTPS (for example nginx or Caddy) on any VPS. The server needs a persistent disk for `data/`.

## Install as an app (PWA)

Every login screen has a **Download the app** button that opens `/install`. That page has an Android one-tap install, step-by-step iPhone/iPad instructions and desktop install, for the Store App, Management and Admin. Phones need the **https** address to install the app.

## Deploy to Hostinger

See [DEPLOY.md](DEPLOY.md). In short: `./deploy/deploy.sh root@YOUR_VPS_IP`
