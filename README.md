# Fitness

**Level up your real life.**

A free, source-available, independent fitness and habit tracker inspired by character progression in games. Turn your own workout targets into four levels, track progress, and build routines that fit your life.

![Fitness app icon](icon.png)

## Open the app

**Web app:** [Open Fitness](https://sayphe404.github.io/fitness-app/). You don't need an account to use Fitness.

**Source code:** [Sayphe404/fitness-app](https://github.com/Sayphe404/fitness-app).

- **Strength & cardio:** set four personalized level targets, record workouts, and compare progress and trends. Optional free-text rep schemes. A brief level-up animation highlights real milestones, without permanently changing the dashboard.
- **Focus:** track multiple habits, choose a weekly frequency and goal duration, pause routines, and check in daily.
- **Body & nutrition:** record measurements and simple subjective nutrition check-ins. No calorie counting.
- **Dashboard:** choose which sections and profile elements you want to show. Tap your avatar to crop, zoom or replace your photo. Reset restores the uncropped image after saving. Your data stays on your device.

## Install on your phone

- **iPhone:** open the website in Safari. Tap Share → Add to Home Screen → enable Open as Web App if offered → Add.
- **Android:** open the website in Chrome. Open the menu and choose Install app or Add to Home screen.
- **Desktop:** use the web app in your browser.

This is an installable web app (PWA), not a native APK or App Store download. Once opened online successfully, the core app can work offline.

## Try it with fictional data

The app starts with an empty profile. To explore what a filled dashboard looks like, download the optional [Squatward demo backup](demo/Squatward-demo.json). For a direct download, open the [demo page](https://sayphe404.github.io/fitness-app/demo/).

1. Save the JSON file to your device.
2. Open Fitness and tap your profile name to open settings.
3. Choose **Restore backup**, select the file, and confirm.
4. Explore three years of sample records, including workouts, body measurements and nutrition, plus multiple habits.

**Restoring replaces your current local profile. Export your own backup first if you already have data**, then restore it when you're finished exploring. The sample contains fictional records through December 29, 2026; it includes no real person's information or third-party character image. It is not automatically loaded.

## Your data

All fitness records, habit check-ins, settings and optional avatar are stored locally in the browser or installed web app, not in an app-operated server database. There is no login, analytics or tracking code. There is no automatic cloud sync. Browser data can be cleared or evicted, and a new device, browser, installation or site origin may have a separate profile.

Download a backup regularly in **Profile & settings → Download backup**. Use **Restore backup** on another installation when moving your profile. Backups are plain JSON and may contain private information, including a compressed uncropped copy of your chosen avatar. Keep personal backups somewhere safe and do not share them. The hosting service can still process normal website-access information (including IP addresses; see [GitHub Pages data collection](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection)). Fitness is free to use. The optional **Buck the Dev** support banner opens the developer’s PayPal.Me page only when you follow the link. PayPal has its own privacy and payment terms. You can hide the banner permanently in Dashboard visibility; all app features remain available without payment.

## Develop or self-host

Fitness uses plain HTML, CSS and JavaScript. No build step, backend or external runtime dependencies.

Serve the files using a local HTTP server, for example:

```sh
python -m http.server 8000
```

Open http://localhost:8000. Use HTTPS for the service worker and installable offline app. The static assets are `index.html`, `Fitness.html` (identical), `fitness.webmanifest`, `icon.png` and `sw.js`. The optional demo files live in `demo/`. All application paths are relative to the repository's website subpath.

Run the automated regression suite with Node.js 22+:

```sh
node tests/run.cjs
```

Tests use synthetic records and simulated browser/storage/service-worker behavior. They supplement rather than replace physical device testing.

The GitHub Actions workflow runs tests on changes. For an approved Pages release, configure Pages to use GitHub Actions and manually run **Fitness regression and release gate** on main. The deployment job packages only the app's static files and fictional demo after the regression job passes. Increment the cache version in `sw.js` when changing the app shell.

## Feedback

Suggestions, questions and bug reports are welcome via [GitHub Issues](https://github.com/Sayphe404/fitness-app/issues). Avoid posting personal backups or health information in public bug reports; use fictional examples instead.

This is an unofficial independent fan project and is not affiliated with any game developer or publisher.

## License

The code is available under the [PolyForm Noncommercial License 1.0.0](LICENSE). Personal use, modifications, and noncommercial redistribution are permitted under its terms. Commercial use is not authorized by this license. Retain the required [notice](NOTICE) and license terms. Copyright (c) 2026 Sayphe404.

The default profile image depicts SpongeBob SquarePants. The character and image are third-party material, not covered by the software license; their rights remain with their respective owners.
