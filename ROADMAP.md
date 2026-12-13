# Lingua Universalis · exhibition roadmap

13 December 2026 · local baseline `e160a48`

## Curatorial direction

A hand on stone, a hand filled with hundreds of lives. Start with Andrey Vaganov’s *The Unity of the Universe*. Let visitors see the faces, the field of writing and the disc above the fingers before asking them to read an explanation. In Immersion, let the same gesture reappear in the hand stencils of Carnarvon Gorge. The cave opens onto the forest, the sky gives the artists room, and the flight ends among buildings where people live and make art together.

The two ways of seeing should be clear from the first screen. Gallery is a daylight exhibition on warm paper, typeset like a printed catalogue, with a direct route to every artist and work. Immersion brings the light into the visitor’s hand. The disc, line weight, names and language controls should carry across. Let paintings keep their own palettes and proportions. Use light and motion to direct attention, then let the image stand still.

This takes its bearings from the supplied project overview, especially the three levels of shared creation, the artist’s description of the print and the problem of two journeys both called “back to the source”. The film treatment and proposals for 360° viewing, sound and participation are development material. Keep public biographies, credits and works grounded in the existing trilingual manifests. Preserve the Russian default, English and Spanish, and the choice to play the documentary.

## What the audit found

- The live entrance and local build both lead with text and two invitations to leave the default mode. On a phone, the work itself is several screens away. The local desktop document was 31,135 px high at 1440 × 900, including 25,200 px of pinned collection. Nine groups of superimposed works depended on scroll position. The visible work, click target and index could change at different times.
- The project has seven participating artists, 28 exhibited works, one extended work story, two events with five photographs, a click-to-play film and an email contact. A file in an asset directory does not by itself put a work in the exhibition.
- Vite builds React and TypeScript into a static GitHub Pages site. The original entry included GSAP, both modes, the canvas and all styles. The archive alone created pins for the artists, groups and events, and killed every ScrollTrigger on exit. Some older notes still describe two languages, local storage, multiple fixed backdrops, a contact form and a different development port.
- The single canvas and matching sky boundary are valuable. The original loader waited for 121 + 172 sequence positions (292 distinct URLs) plus portraits, events and ancient images. A fully expanded RGBA copy of each distinct source would be about 1.48 GiB. This is a pixel calculation, not a measured browser memory footprint. The previous repository reported zero bytes per image and retained every image object after leaving the mode.
- The flashlight wrote random values to the root on every frame, including offscreen. The event scene rendered React on each tween tick. The desktop Immersion header overlapped at 1440 px and the menu was partly offscreen at 390 px. Reduced motion, focus return, touch controls and history need the same care as the flight.
- The checkout has a case collision between `ArchiveEntrance3.webp` and `archiveEntrance3.webp`. Preserve both Git entries until the originals can be compared on a case-sensitive checkout. Do not stage an incidental Windows change.

## Implemented in the local build

The latest design pass draws on Orsini’s remarks in section 1.3 about the dividing line, and the way the figures in *Awakening* share a silhouette. Carry that idea through the journey with an unbroken contour, softly eroded stone edges, curved portraits and light around the artists. Keep each work intact. The daylight gallery gives one large print a wall of its own, with native vertical scroll and four choices. On phones the two-column artist catalogue remains in place. Chevrons change works. A plus opens details in place. Diagonal arrows are reserved for destinations outside the exhibition.

In the city each of the seven artists appears among their four works. The two near works move against the farther pair. A phone places the artist between the upper and lower pairs, keeping a clear area for reading and touch. The artist’s position stays steady. The phone flashlight can follow tilt after opt-in. Direct touch remains available. The artwork viewer pans diagonally with one finger or the mouse and supports arrow keys.

| Priority | Work | Acceptance |
| --- | --- | --- |
| 1 · The entrance | Replace the invitation box with a curated work from each artist, clear mode names and a way straight to the collection. Keep typography and media local. | A real work is visible on phone and desktop. All seven can be viewed without waiting for a timed carousel. No film iframe or flight requests on Gallery entry. |
| 2 · The catalogue | Replace pinned flips with native scrolling, artist navigation, full works and readable captions. Connect biographies, story, declaration and a shared full-screen viewer. | Every work can be selected using touch and keyboard. A shared link reopens the right work. Back, Escape and closing a panel leave a usable page. Original aspect ratios survive. |
| 3 · The journey | Isolate the Immersion bundle, open on the cave, prepare the passages progressively and keep a bounded working set. Replace the always-running flashlight and avoid per-frame React updates. | A slow later image cannot block the cave. Fast jumps, reverse scrolling, re-entry, orientation changes and missing frames never clear a good image. Hold the same sky between flights. |
| 4 · The human connection | Carry the hand motif from the opening into the cave. Make portraits lead to the artists, retain the event sequence, film and contact, and simplify the skyline collection. | A visitor can get from an ancient image to a living artist’s work. Reduced motion remains fully navigable. RU, EN and ES work at narrow and wide sizes. |
| 5 · Guardrails | Make the checks repeatable and document what actually ships. | Production build, functional checks and cold-load measurements. Aim for < 1.5 MB Gallery and < 2 MB cave entry on the test profile, no visible layout jump, no silent background media. Report frame pacing separately. |

### Interaction refinement

The viewer now approaches each work from its place on the wall and returns to that spot on close. The actual city stays behind it. The city exposure changes across the entire canvas during descent, with no moving rectangle behind the chapter title. The four ancient pairings unfold directly inside the page. A second tap reverses the displacement. The event stack fills a consistent frame with each image. Full photographs remain accessible in the event record.

The input pass covers pen hover, gravity as an alternate source for tilt, and guidance for a local HTTP connection. See [Android previews](description.md#android-previews) for the device setup and checks.

## Local verification · 13 December 2026

The production build and all 66 browser checks passed across Chromium, WebKit and Firefox. The suite covers delayed images, reversing direction, repeated Escape, returning to the same place in a biography, declaration access in both modes, inline comparisons, simulated pen input, tilt fallback and event framing. Real phone sensors, pen hardware, thermal behaviour and mobile browser chrome still need field testing.

| Cold entry before the interaction refinement, local Chromium 143 | Original | Revised | Sequence requests after optimization |
| --- | ---: | ---: | ---: |
| Gallery · 1440 × 900 | 9.06 MB | 0.70 MB | 0 |
| Gallery · 390 × 844 | 9.06 MB | 0.31 MB | 0 |
| Cave · either profile | 42.18 MB | 0.81 MB | 1 |

These figures sum encoded resource bodies, excluding HTML, at device pixel ratio 1. They describe entry cost only. Travelling farther loads additional images. The new copies occupy approximately 12 MB in the repository.

In a 390 × 844 test at device pixel ratio 2 and 5 Mbps, 113 of 123 recorded forest draws and 170 of 172 city draws used the new motion strips or individual sources. The longest gaps between counted draws were 52 and 36 ms respectively. At 1.6 Mbps only 36 of 120 forest draws and 6 of 171 city draws used those sources. The lower-resolution overview protects continuity in these conditions. Draw counts include upgrades and sky blending. They are distinct from display refresh rates. Reproduce with `npm run profile -- --slow` after building.

## Next curatorial and field work

1. **Observe on hardware.** Test mobile Safari and midrange Android with the address bar moving, low-power mode, a cold connection and repeated direction changes. Record entrance latency, frame intervals and visual continuity over three runs. Compare against the desktop lab profile. Revisit frame size or encoding only where the results justify it.
2. **Give the rooms a sense of place.** Pilot a faint Venezuelan landscape behind Orsini, chosen with the artist. Let it surface through the shared skyline as the portrait approaches the centre. Load only near that room. Check legibility at 320 px, preserve the four works and allow reduced motion. Compare with the current light alone before commissioning six more.
3. **Commission dialogues.** Invite each artist to choose a single work and a detail in another work that answers it. Ask for a short first-person passage in their own words. Obtain approval for translations, dates, dimensions, credits and image descriptions. Publish only reviewed material through the same story and biography views.
4. **Build a listening room.** Find approved timecodes and rights for the November discussion. Pair a short exchange with its work and an accessible transcript. Any sound should be opt-in, captioned and loaded on demand. Keep screenplay material separate from the released film.
5. **Pilot co-creation.** Test one paired response at an exhibition before designing a public contribution service. Decide attribution, consent, accessibility and moderation with the curators. Keep submissions outside the static build.
6. **Consolidate the archive.** Audit incoming links and masters before removing unused video encodes, alternate backgrounds, orphaned images or case-colliding files. Keep an offline master inventory separate from deployment assets.

See [implementation notes](description.md) for the running system and verification instructions.
