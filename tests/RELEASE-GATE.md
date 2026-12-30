# Release acceptance / quality gate

## Required for every release
1. Freeze the exact candidate (Git commit or app hashes). No unrelated features after acceptance starts. Keep old deployed version available as rollback.
2. Run `node tests/run.cjs` with Node.js 22+ and `TZ=Europe/Berlin`; all assertions must pass. Check both app entry points are byte-identical; verify the service-worker syntax. If a fix changes the app, rerun the entire suite.
3. Check one real browser from blank state: profile name/Mood, create Strength with increasing targets and first log, edit reps without losing history, create timed Cardio with decreasing targets and log minutes/seconds, set Focus and answer daily check-in, Body/Nutrition, show/hide, reload and verify all data, export and restore a synthetic backup. Test the changed feature with realistic data.
4. Test history with a populated profile and compare 30/90/All time. Check an existing backup survives an update and invalid imports leave data untouched. Never use private records in public demos.
5. On the final HTTPS test URL, test actual iPhone Safari / Home Screen: install, open online, airplane mode, enter/reopen, reconnect. Repeat on Android if available; state device limits. A simulated test is not a physical-device test. On iOS, import real backup from the actual new Home Screen icon, not the browser tab. Keep the existing private installation until the owner verifies migration.
6. Owner confirms release, then publish the exact tested commit. Test the public link as a logged-out user and profile-link path from social apps before sharing. After publication do the short smoke test again.

## CI / hosted releases
The included GitHub Actions workflow runs the whole portable suite on each push and pull request. Set GitHub Pages source to **GitHub Actions**, not automatic branch publishing. Manually run the workflow on main only after the owner has accepted the candidate. A failing regression job prevents packaging and deployment. The deploy job publishes only the known static app files, not private fixtures, docs, personal backups or tests; the separately labeled fictional demo is included. Configure main branch protection and required status checks where supported by the repository plan. The workflow is ready for first setup but has not yet been executed on GitHub.

Automated tests reduce risk; they do not prove absence of all bugs. Explicitly document any skipped browser or device check and new or known defects before release.
