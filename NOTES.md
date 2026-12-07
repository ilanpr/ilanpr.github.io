# Project status

- Replaced the arcade cabinet landing page with a 3D signpost scene and a city flythrough.
- Added signpost chapters, an interactive portfolio wordmark, a 31-item design and motion archive, six code projects, and CV access.
- Reworked the interface to use text-only navigation and chapter copy, removing the floating chapter plaque and card carousel so the 3D scene stays visible.
- Standardized the type roles: Anton handles compact labels; Lilita One supplies the heavy display; bundled Caveat adds hand lettering to the About sign and copy. The About name clears the sticker details, the portfolio flower sits lower, and the text overlay has no panel or outline. About, Projects, Design & Motion, and Experience & CV views look upward from below their signs to keep the city in view and hide the road. The About plaque finial is raised with its support.
- The hero sky gradient now eases toward the pointer. The P accent sits inside its bowl beside the counter; the smiley face and i sparkle are gold, and the vinyl disc overlaps the i slightly. The Projects sign uses a larger SYSTEMS & CODE label.
- The archive loads as it approaches the viewport or when selected; the CV and media viewers load on demand. Reduced 3D pixel ratio, shadow-map size, environment resolution, postprocessing samples, and depth-of-field resolution for smoother rendering, especially on mobile.
- A CSS sky backdrop paints outside the lazy WebGL boundary, and the archive waits until it is within 450px of the viewport.
- Anton sign lettering uses its native weight with a scaled-down outline, keeping the condensed style while separating letter counters and stems.
- Verification: production build succeeds; local preview shows the adjusted wordmark and larger sign label, with archive content absent on the initial hero view.
- Lint: no lint script is defined in `package.json`.
- Follow-up: the Three.js vendor chunk remains about 1.1 MB minified; profile the 3D module split if network load time remains the main bottleneck.
- Publication: cursor-reactive sky and wordmark refinements are published on `main` at `d344378`; GitHub Pages deployment succeeded.
- Chapter copy now uses a hand-lettered Caveat heading with a clear system-font description; its background stays fully transparent. The portfolio wordmark fades out as the signpost camera leaves the opening view. The original pixel-grid backing and contour on the wordmark are retained.
- Verification: production build succeeds after the chapter typography and wordmark visibility updates.
- Main navigation labels now read Overview, Featured, and Archive.
- Signpost pole accents use muted brass and terracotta instead of saturated cyan and pink; chrome reflections are softened.
- Signboards sit closer together vertically; Projects, Experience & CV, and the contact signal are raised, with focused camera targets shifted to keep each selected sign centered.
- Featured opens on a continuously turning React Bits Infinite Spiral; hover does not stop it, and wider spacing keeps the project frames separate. Scrolling, touch swipes, or scroll keys while a Reflective Card is open return to the spiral. Scroll progress now drives the bottom-up Overview-to-Featured reveal. The Featured track is shorter, and the opaque Archive rises over it from the bottom; the stage stays behind the Archive until it fills the viewport. AEROSENSE preview values remain clearly marked as sample data. React Bits component sources and license are in `src/components/reactbits/`.
