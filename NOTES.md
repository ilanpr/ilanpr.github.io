# Project status

- Replaced the arcade cabinet landing page with a 3D signpost scene and a city flythrough.
- Added signpost chapters, an interactive portfolio wordmark, a 31-item design and motion archive, six code projects, and CV access.
- Reworked the interface to use text-only navigation and chapter copy, removing the floating chapter plaque and card carousel so the 3D scene stays visible.
- Standardized the type roles: Anton handles compact uppercase labels and the heavy wordmark; Holiday is assigned to chapter titles, the hero action, signpost name, and script lettering. Canvas textures redraw after Holiday loads so the signpost name uses the installed typeface. Tightened the wordmark spacing and lifted/enlarged the flower to keep it visible without covering the L. The supplied HolidayFree font file is not bundled because its readme prohibits redistribution/web embedding; visitors without a licensed or installed copy will see the fallback.
- Verification: 9 tests pass; production build succeeds.
- Lint: no lint script is defined in `package.json`.
- Follow-up: review the 1.1 MB minified Three.js vendor chunk and consider splitting it if initial-load performance needs improvement.
- Publication: typography-first redesign is local for preview; `main` has not been updated.
