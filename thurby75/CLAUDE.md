# The Thurby 75

A family habit-challenge app for the Thurber family: Dad, Mom, Halsey and Hattie. 75 days, Dec 7, 2026 to Feb 19, 2027. It was built as a Claude artifact and is moving to GitHub Pages with Firebase as the backend.

## Goal for this repo

1. Host the app as a static site on GitHub Pages.
2. Replace the Claude artifact database with Firebase (Google sign-in plus Cloud Firestore) so both parents' phones stay in sync.
3. Keep the app working exactly as it does today. Don't redesign it.

## Files

- `index.html`: the whole app. HTML, CSS and one script. No build step.
- `firebase-shim.js`: a draft bridge that gives the app the `claude.use("db")` and `claude.use("user")` surface it already calls, backed by Firebase. Written without a live project, so test it before relying on it.
- `firestore.rules`: security rules. Only the family's Google accounts (Dad, Mom, Halsey, Hattie) can read or write. Kept local only (gitignored) so the emails are not in the public repo; it is deployed to Firebase project `thurby75-41a4d` with `npx firebase-tools deploy --only firestore:rules` from this folder.
- `.nojekyll`: stops GitHub Pages from running Jekyll.

## How the app works

- Everyone signs in with their own Google account (only the four listed in the rules get in). Each account is one person: Today, Journal and the workout timer are always that person's own. Nobody can check off or write in someone else's tracker (the app has no way to switch, and the rules refuse it). The Family board is view-only for everyone; On Check-in you can only fill in your own notes; everyone else's show read-only. Water goals stay shared.
- The account-to-person map lives only in `firestore.rules`. On first sign-in the shim claims `members/{uid}` by trying each person; the rules accept only the right one. The result is cached in localStorage (`t75-pid-<uid>`).
- A static splash (`#gate` in index.html) shows "Loading" from first paint and hides only once a signed-in person is known, so the app never flashes before the sign-in screen.
- Tabs are hash routes: `#today`, `#workouts`, `#workout-<id>`, `#family`, `#checkin`, `#journal`.
- Daily habits (5): Move 30+ min, Read 5+ min, Fuel plan, Water goal, 8,000 steps. Journal is weekly.
- Rest day: once per Mon to Sun week, covers Move only. Sick day: the day is skipped and nothing resets.
- A day is complete when all five are done (rest counts for Move). Day 1 is Mon, Dec 7, 2026. Weeks run Mon to Sun.
- Water goals default to 48 oz for everyone, editable on the Family tab (stored under `settings/family.goals`; the older `water` field is ignored).
- Check-ins: Day 14 (winner picks movie night), 28 (new gear), 42 (Halsey picks an adventure), 56 (Dad picks an adventure), 70 (dinner out, Mom picks), 75 (Mom and Dad choose the big family reward).
- Workouts: 8 plans (Back & Biceps, Chest & Triceps, Shoulders, Legs, Cardio intervals, Incline walk, Stretching, Mobility). Each is 5 min warm-up, 20 min work, 5 min cool-down. The weekly plan is Mon Cardio, Tue Back & Biceps, Wed Incline walk, Thu Chest & Triceps, Fri Legs, Sat Shoulders, Sun Stretching. The timer runs every segment and checks off Move for the selected person when it finishes.

## Data model (Firestore paths, same as the artifact used)

- `logs/{pid}_d{day}`: `{pid, day, move, moveNote, rest, sick, read, fuel, water, steps}`. pid is `dad`, `mom`, `halsey` or `hattie`.
- `journal/{pid}_w{week}`: `{pid, week, done}`.
- `checkins/day-{N}`: `{done}`. Shared, anyone can finish or reopen.
- `checkins/day-{N}_{pid}`: `{pid, day, win, struggle, tweak}`. Each person writes only their own; others see it read-only.
- `settings/family`: `{goals: {pid: oz}}`.
- `members/{uid}`: `{pid}`. Which person a Google account is.
- `family/cheer`: `{from, at, msg}`.
- `data/users/{uid}/j_{pid}_w{week}`: `{win, hard, proud}`. Private journal text, readable only by that signed-in account.

The app writes whole documents with `set`, one write at a time per document, and listens with `onSnapshot` on the collections above. `firebase-shim.js` maps those calls to the Firebase modular SDK.

## Setup tasks

Firebase project `thurby75-41a4d` (owned by Dad's Google account) exists, the web app is registered and its config is in `firebase-shim.js`.

1. Create a Firebase project (free Spark plan). Enable Authentication > Google. Create a Firestore database in production mode.
2. Register a web app and paste its config into `firebase-shim.js`.
3. Put the two parent emails into `firestore.rules` and deploy the rules (`npx firebase-tools deploy --only firestore:rules`, after `firebase init firestore`).
4. Serve locally (`npx serve .`), sign in, and test every tab: logging, water, steps, rest and sick limits, the timer finishing, check-in notes, journal save. Test on two browsers signed in to different parent accounts to confirm live sync and that journal text stays private.
5. Create a GitHub repo, push, and enable Pages: Settings > Pages > Deploy from a branch > `main` / root.
6. Add `www.thurby-labs.com` to Firebase Authentication > Settings > Authorized domains.
7. Open the Pages URL on both phones and Add to Home Screen.

## Nice to have, after it works

- A web app manifest and icons so the home-screen icon and splash look right.
- Daily reminder notifications (would need a service worker and Firebase Cloud Messaging).

## Things to keep in mind

- A public repo exposes the kids' first names and the app code. Data stays protected by the Firestore rules. A private repo with Pages needs a paid GitHub plan.
- The Firebase web config is safe to commit. Security comes from the rules.
- Data logged in the Claude artifact version does not carry over. It started Dec 7, so re-entering a day or two by hand is enough.
- House style: plain language in UI copy, no em dashes.
