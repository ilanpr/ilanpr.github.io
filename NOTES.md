# Project status

- Replaced the arcade cabinet landing page with a 3D signpost scene and a city flythrough.
- Added signpost chapters, an interactive portfolio wordmark, a 31-item design and motion archive, six code projects, and CV access.
- Reworked the interface to use text-only navigation and chapter copy, removing the floating chapter plaque and card carousel so the 3D scene stays visible.
- Standardized the type roles: Anton handles compact uppercase labels and the wordmark; Lilita One is bundled under the SIL Open Font License for chapter titles, the hero action, and sign lettering. Restored the wordmark spacing to the reference image. About, Projects, Design & Motion, and Experience & CV cameras now center on and face their signs on desktop and mobile.
- Verification: 9 tests pass; production build succeeds.
- Lint: no lint script is defined in `package.json`.
- Follow-up: review the 1.1 MB minified Three.js vendor chunk and consider splitting it if initial-load performance needs improvement.
- Publication: sign camera framing and bundled display font are published on `main` at `70f73af`; GitHub Pages deployment succeeded.
