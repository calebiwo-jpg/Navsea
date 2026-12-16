# NAVSEA — MVP

A responsive maritime route-planning and student-learning prototype.

## Run locally
1. Install Node.js 18+.
2. In this folder run `npm install`.
3. Run `npm run dev`.
4. Open the local URL printed by Vite.

## GitHub Pages deployment
This project is a Vite app. For GitHub Pages:
1. Create a new GitHub repository and upload these project files.
2. In `vite.config.js`, set `base` to `'/YOUR-REPOSITORY-NAME/'`.
3. Add the GitHub Actions workflow below at `.github/workflows/deploy.yml`.
4. In GitHub, open Settings → Pages and select GitHub Actions as the source.

## Important limitations
- Port coordinates are approximate reference points.
- Route distance is a great-circle estimate; the line is not a navigable sea lane.
- ETA assumes constant speed and excludes routing, currents, weather, traffic, restrictions, and port time.
- Basemap tiles are general OpenStreetMap data, not official nautical charts.
- Weather and AIS are not connected; no live vessel or weather data is represented.
- Do not use this prototype for real-world navigation or safety-critical decisions.

##Website Link
-https://calebiwo-jpg.github.io/Navsea/