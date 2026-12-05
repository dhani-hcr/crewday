# Crewday · team clock

A free, self-hosted attendance app for small teams:

- Clock in / switch task / clock out with a **live selfie** and **GPS geofence**
- Role-based activities with quantities (kg, packs, batches…)
- Weekly **checklists** with rotating person-in-charge and supervisor sign-off
- **Logs** for readings and production data with target ranges (out-of-range values are flagged)
- Dashboard, timesheets and weekly/monthly reports

Data lives in **your own Google Sheet** and selfies in **your own Google Drive** (via a small Apps Script).

## Use it

Open the app and follow [setup.html](setup.html): create a Google Sheet, paste `apps-script/Code.gs` into Extensions → Apps Script, deploy it as a Web app, and paste the URL into the app.

The starter template (coffee roastery & café) is in `templates.js`; everything is editable from **Settings** in the app.
