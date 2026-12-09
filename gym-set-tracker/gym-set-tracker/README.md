# IronLog — Black Gym Set Tracker (iPhone PWA)

A lightweight, pure-black (`#000000`) iPhone Progressive Web App for tracking gym sets offline.

## Features
- **Custom Workout Name**: Type any workout name freely, with 1-tap recent workout chips so logging consecutive sets is fast.
- **Weight & Unit Toggle**: Decimal weight input with quick `-` / `+` stepper buttons (`2.5 kg` / `5 lb`) and instant `kg` / `lb` toggle.
- **Set Type**: Tap **Normal**, **Top Set** (amber badge), or **Backoff** (cyan badge).
- **Reps & Remark**: Quick rep stepper and optional remark field (e.g., RPE, tempo, rest, form cues).
- **Workout Templates & Follow Mode**: Save today's (or any past day's) workout as a reusable template, or tap **Follow** directly on any past day in History. While following, tap any set to load & freely edit weight, reps, set type, workout name, or remark before logging, or tap ✓ to log as-is.
- **History & Search**: Browse past workouts by date, search by workout name or remark, and filter by set type.
- **Progress Tracking**: View Best Weight, Top Set PR, Estimated 1RM, and a weight progression chart for any workout.
- **100% Offline & Private**: Data is stored locally on your iPhone (`localStorage`) with JSON export/import backup.

## Install on Your iPhone (No Mac or Xcode Needed)

1. **Host the folder once for free (takes ~1 minute):**
   - **Option A — Netlify Drop (easiest):** Go to https://app.netlify.com/drop and drag-and-drop this `gym-set-tracker` folder onto the page to get an `https://...` link.
   - **Option B — GitHub Pages:** Upload these files to a GitHub repository and enable GitHub Pages in repository settings.
2. **Add to iPhone Home Screen:**
   - Open your `https://...` link in **Safari** on your iPhone.
   - Tap the **Share** button (square with up arrow).
   - Scroll down and tap **Add to Home Screen**, then tap **Add**.
3. **Use Offline at the Gym:**
   - Open **IronLog** from your Home Screen. Once loaded once, it is cached for offline use and saves all logs directly on your phone.

## Test Locally on Windows
Run any static server in this folder, for example:
```powershell
python -m http.server 8080
```
Then open `http://localhost:8080` in your browser.
