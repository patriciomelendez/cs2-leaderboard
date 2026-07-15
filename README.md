# CS2 Activation Leaderboard

A two-tab kiosk web app for a Counter-Strike 2 themed activation:

- **Register Player** tab — capture Full Name, Email, Phone, Telegram, then a
  score field opens for the host to enter the player's result. Saving the
  score returns the form to a blank state for the next player.
- **Leaderboard** tab — CS2-styled top 10, sized for a 1080×1920 (9:16)
  vertical display, refreshes itself automatically every 4 seconds.

All data is stored in a Google Sheet (your "Excel"), reached through a small
Google Apps Script web app. No server or database to host — everything is
static and lives on GitHub Pages.

## 1. Create the Google Sheet

1. Go to [sheets.google.com](https://sheets.google.com) and create a new
   blank spreadsheet. Name it e.g. `CS2 Activation`.
2. Open **Extensions > Apps Script**.
3. Delete any starter code in `Code.gs` and paste the contents of
   [`apps-script/Code.gs`](apps-script/Code.gs) from this repo.
4. Save the project (e.g. name it `CS2 Leaderboard Backend`).

## 2. Deploy the Apps Script as a Web App

1. In the Apps Script editor, click **Deploy > New deployment**.
2. Click the gear icon next to "Select type" and choose **Web app**.
3. Configure:
   - **Execute as:** Me
   - **Who has access:** Anyone
4. Click **Deploy**, authorize the requested permissions (it's your own
   script acting on your own sheet).
5. Copy the **Web app URL** shown — it looks like
   `https://script.google.com/macros/s/AKfycb.../exec`.

If you ever edit `Code.gs` again, use **Deploy > Manage deployments > Edit >
New version** so the changes go live on the same URL.

## 3. Point the site at your Web App URL

Open [`config.js`](config.js) and replace the placeholder:

```js
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycb.../exec";
```

## 4. Run it locally (optional)

Any static file server works, e.g.:

```bash
npx serve .
```

Then open the printed URL in your browser.

## 5. Publish to GitHub Pages

From this folder:

```bash
git init
git add .
git commit -m "CS2 activation leaderboard"
gh repo create cs2-leaderboard --public --source=. --remote=origin --push
gh api -X POST repos/:owner/cs2-leaderboard/pages -f "source[branch]=main" -f "source[path]=/"
```

GitHub Pages will publish at:

```
https://<your-github-username>.github.io/cs2-leaderboard/
```

(First deploy can take 1–2 minutes.)

## 6. Day-of setup

- On the **host device** (tablet/laptop): open the site, stay on the
  **Register Player** tab.
- On the **vertical 1080×1920 screen**: open
  `https://.../cs2-leaderboard/#leaderboard` — this deep link jumps straight
  to the Leaderboard tab. Put the browser in fullscreen/kiosk mode.
- The leaderboard polls every 4 seconds, so it updates on its own shortly
  after the host saves a score — no manual refresh needed.
- All registrations and scores accumulate in the `Players` sheet tab of your
  Google Sheet, which you can download anytime as `.xlsx` via
  **File > Download > Microsoft Excel (.xlsx)**.

## Notes

- Scores are numeric; the leaderboard only shows players who already have a
  score, ranked highest first, top 10.
- To reset the competition, just clear the rows in the `Players` sheet
  (keep the header row).
