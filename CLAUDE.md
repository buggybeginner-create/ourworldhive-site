# Notes for working on ourworldhive.com

- **My Diary (diary-app.html):** change `const APP_VER = '…'` on EVERY edit of the file (e.g. `2026-11-14.6`).
  Open apps (web and the Play Store app, which loads this page) compare it with the live file and show an
  "Update Available" pill. Without a new value, users are never told about the update.
- Android wrappers (android-*/) need a new .aab upload to Play only when Java, manifest, icons or other
  native files change. Changes to the web page reach the apps without an upload.
- **Nifty Pulse (nifty-pulse.html):** change `var APP_VER = '…'` on EVERY edit (e.g. `2026-11-17.2`), same
  "Update Available" pill as My Diary. Its Cloudflare worker code lives in cloudflare/nifty-pulse-worker.js and is
  sent to Cloudflare by .github/workflows/nifty-worker-deploy.yml once the secrets CLOUDFLARE_API_TOKEN,
  CLOUDFLARE_ACCOUNT_ID and NP_KV_ID are added (worker `nifty-pulse` on er-krushnananda.workers.dev); until then it is pasted by hand.
- **PM Tracker (pm.html):** change `var PM_VER = '…'` (written `var PM_VER='…'`) on EVERY edit (e.g. `2026-11-21.2`), same
  "Update Available" pill as My Diary. Without a new value, open apps are never told about the update.
- **Expense Tracker (expense-tracker.html):** change `var EX_VER='…'` on EVERY edit (e.g. `2026-11-22.2`), same "Update Available" pill.
  Its Android wrapper (android-expense/) is built by .github/workflows/expense-apk.yml when files there change.
- **Road Racer (road-racer.html):** change `const RR_VER='…'` on EVERY edit (e.g. `2026-12-06.5`), same "Update Available" pill.
- **Rally 3D (rally.html + rally-core.js):** change `const RL_VER='…'` on EVERY edit, and the `?v=` on the rally-core.js import to the same value, same "Update Available" pill.
  rally-core.js holds the stage builder and the car physics (no graphics); test it in node before touching the page.
  rally-city.js turns data/rally-shillong.json (real Shillong roads, heights, buildings, streets) into the two REAL MAP stages; keep its rally-core import `?v=` the same too.
  To refresh that map data: push tools/shillong-data.mjs to the `data-shillong` branch; .github/workflows/shillong-data.yml downloads it there (OSRM, AWS terrain tiles, Overpass).
- **CalcPad (calcpad.html):** change `var CP_VER='…'` on EVERY edit (e.g. `2026-12-07.6`) and the "Version …" text in More, same "Update Available" pill.
- **What's New notes (all apps):** every Update pill/card shows the newest lines for its page from `updates.json`
  (`{"page.html":[{"d":"YYYY-MM-DD","t":"few words"},…]}`, newest first, keep 3–5 per page). Add a line there with EVERY app update.
- **Plant Screens (screenshare.html):** change `var PS_VER='…'` on EVERY edit; update card comes from owh-pwa.js + updates.json. Firestore block "PLANT SCREENS" (ps_users, ps_plants) is in firestore.rules.
- **Raw Mill DCS Trainer (raw-mill-sim.html):** the page here is only the gate. The trainer itself (drawing data, logic, SCADA) is NOT in this public repo and must never be
  committed in readable form. data/raw-mill-trainer.enc is the AES-256-GCM locked copy; only the owner has the code (never commit or log it). When the owner opens the page, it is
  unlocked in the browser and stored in Firestore ho_apps/rawmill/parts. To release a new version: replace the .enc file and the value in data/raw-mill-trainer.json.
- **owh-gate.js:** reusable access gate (Firestore ho_access). Requests are approved in Studio > Access; one approval opens every trainer that uses the gate.
  The owner also sees a Requests button inside raw-mill-sim.html (owner account only). Android wrapper: android-rawmill/, built by .github/workflows/rawmill-app.yml into the release `rawmill-app`;
  it shows a notification on the owner's phone for new requests (Watch.java). Page changes reach the app without a new APK.
