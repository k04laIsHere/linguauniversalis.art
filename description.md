# Lingua Universalis · implementation notes

Updated 13 December 2026. See the [exhibition roadmap](ROADMAP.md) for the creative direction, audit and field work.

## Run locally

Run `npm ci` on a fresh checkout, then `npm run dev`. The development server uses port 5174. `npm run build` type-checks the source and builds the static site into `dist/`. Serve it with `npm run preview`. Paths assume the website is at the domain root. No external services are required to browse the collection. The film player connects to YouTube only on request.

## Routes and interaction

React, TypeScript and Vite provide one app with two modes. The shared language provider starts in Russian and supports English and Spanish. Language selection stays in memory. `ViewModeContext.tsx` reads the URL, and `src/utils/scroll.ts` handles section jumps and history restoration.

| Entry | Visitor experience |
| --- | --- |
| `#archive` or no fragment | Gallery, with a manually browsable selection of seven works and the manifesto. |
| `#works`, `#artist-joslen-orsini` | Artist filter and seven walls. Desktop has one large print per wall, four thumbnails, chevrons, swipe and keyboard controls. At 760 CSS px or less, every work is visible in a two-column catalogue. Vertical scroll remains native. |
| `#immersive`, `#cave`, `#ancient` | A beam reveals the stone. Tap a mark to draw its contemporary counterpart out from behind the rock. Tap the mark again to reverse the motion. The four pairings imply no historical influence. |
| `#exitFlight`, `#team`, `#natureUrban`, `#gallery` | Forest to sky, artists, events, sky to city, seven rooms with depth. An explicit play button follows the same path as scrolling. A gesture, keypress or navigation can interrupt playback. |
| `#manifesto`, `#events`, `#movie`, `#contact` | Shared chapter names. Append `?mode=immersive` for the journey. The same convention applies to named artist anchors. |
| `#archive?work=andreyvaganov-theunityoftheuniverse` | Direct link to a work. The viewer can also open an artist biography or project declaration. |

The URL tracks explicit navigation. The header highlights the current section on ordinary scroll. The viewer keeps the artist, artwork and declaration screens inside one native dialog. Moving between an artist and a work adds a history entry. Paging through works replaces just that entry. Close, Escape and browser Back restore the preceding screen, its reading position and focus. Covered screens remain mounted and inert. Zoom uses pointer capture, a clipped viewport and a clamped two-axis translation. Arrow keys pan while zoomed and select adjacent works otherwise. Pinch-to-zoom remains a browser gesture outside the zoomed artwork.

## Content and media

- `src/content/galleryManifest.ts`, `teamData.ts` and `eventsData.ts` hold the catalogue, artists and events. `src/content/exhibition.ts` joins artists by name, preserves existing anchors, localizes labels and curates the cover selection. Keep identifiers stable when changing titles. The four pairings live in `src/sections/Cave.tsx`.
- `src/content/{ru,en,es}.ts` and `src/i18n/exhibition.ts` supply narrative and control text. Inter, Cinzel and variable Cormorant Garamond are served locally.
- `Picture.tsx` reserves image geometry and attaches responsive sources near the viewport. The cover loads immediately. The viewer loads the original over a smaller copy. The editions under `public/assets/editions/` and index `src/content/editions.json` travel with the site.
- Run `npm run media` after changing source assets. This optional authoring step needs Node 24, FFmpeg with libwebp and FFprobe. It writes exhibition copies, stone texture, preview sheets and motion strips. The normal site build needs none of the codec tools. Changes to frame counts, grid dimensions and sampling intervals must stay synchronized with `src/motion/linguaSequences.ts` and `FrameRepository.ts`.
- Windows cannot distinguish both tracked spellings of `ArchiveEntrance3.webp`. Avoid staging this file incidentally. The new cover does not depend on it.

## Motion and fallbacks

- `openArtwork` in `src/utils/panels.ts` captures the originating image before the dialog changes the layout. On close the viewer freezes the displayed work and measures the visible destination once. The return starts from the current transform, even mid-opening. The thumbnail appears beneath the moving image just before it settles. A scrolled article, zoomed image, interrupted change of work or missing destination uses a short fade. The underlying city or stone remains in place.
- `TurningPrint.tsx` holds the current image and caption while its replacement decodes. The cover, desktop walls, event photographs and artwork viewer use the same two-image transition. On touch devices with scroll timeline support, portraits and floating works respond subtly to their position in the viewport. Reduced motion disables this treatment.
- The Gallery manifesto and the end of the last cave dialogue lead to the full project declaration. Only external website links use blue. `ArtistPicker.tsx` provides portrait selection with keyboard navigation on desktop and a bottom sheet on narrow screens.
- `Cave.tsx` uses an expanding grid row and reversible transforms for each pair. Desktop works travel sideways and phone works travel down. The verse stays in reading order and the rest of the page moves with it. Opening an individual print preserves the expanded pairing. The city exposure is applied directly to the canvas during descent. The entire city remains at that exposure while browsing. Event previews fill their frames with a centred crop. The photograph viewer keeps the entire original visible.

`loadImmersion.ts` defers the journey, including GSAP, until needed. A supported browser can open the journey through a circular view transition. A slow import can show the small loading view. The remaining sequence assets never block access to the cave.

- `useViewportFlashlight` interpolates a translated gradient. Secure touch devices can opt into orientation, with gravity readings as a fallback. Permission is requested from the button when required. The first reading calibrates the beam. Both tilt axes are inverted in screen coordinates. Turning the screen recalibrates it. Hidden and offscreen scenes suspend sensing. Denial or absent readings leave touch available. No readings are transmitted. Mouse and pen pointers can tilt portraits and event photographs and move the virtual room. Touch retains native scroll.
- `SequenceCanvas` drives both flights with one fixed canvas. ResizeObserver measures scene bounds. Scrolling schedules one update per animation frame. The final nature frame supplies the sky at the beginning of the next flight. A failed endpoint can fall back to its own poster.
- `FrameRepository` first prepares a small 192 or 288 px preview for arbitrary jumps. The current and adjacent strips each contain up to six samples, one every third source frame. Samples are 672 px square in the forest and 768 px square in the city. Intermediate positions blend adjacent samples. Fast links also prepare individual frames. On constrained links, pausing for 140 ms requests the exact frame. Data Saver skips the larger strips.
- Each repository budgets 80 MiB on narrow or coarse-pointer devices and 144 MiB otherwise. These estimates include retained decoded images. Browser caches, in-flight decodes and GPU allocations are additional. Handover trims the previous repository to boundary frames. Leaving Immersion disposes the player.
- `VirtualGallery.tsx` observes each artist’s room. Visible rooms alone track scroll and fine-pointer movement. Choose the four works around each portrait by placing them first for that artist in `galleryManifest.ts`. With more than four works, the portrait offers “All works” and a count. The artist screen shows the full grid. Opening any of the four works also lets visitors swipe or step through the full artist collection.
- Short screens can read event records without the sticky slideshow. Reduced motion removes the flight canvas, sensing, parallax and automatic flight controls.
- The film uses a local poster until play. The contact link opens an email client. Neither mode submits data to a backend.

## Verification

### Android previews

An ordinary HTTP address on the LAN can preview touch and pen input. Chrome restricts motion sensors to a [secure context](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Secure_Contexts). Use a trusted HTTPS origin or [Chrome USB port forwarding](https://developer.chrome.com/docs/devtools/remote-debugging/local-server) for tilt.

1. Start the local Vite server. Connect an Android device with USB debugging enabled to the development computer and approve that computer on the device.
2. In desktop Chrome open `chrome://inspect/#devices`. Choose **Port forwarding**, enable it, map device port `5174` to `localhost:5174` and finish the setup.
3. On Android open `http://localhost:5174/#cave`. Tap the tilt control while holding the device at a comfortable angle. Check both axes, rotation and switching back to touch. With reduced motion enabled the cave stays still.
4. On a pen-capable tablet, hover across a sky portrait, a photograph and the city works. Check that lifting the pen resets the motion. After testing, disable forwarding and USB debugging if no longer needed.

### Automated checks

After `npm ci`, install the needed test engines with `npx playwright install chromium webkit firefox`. Run `npm test` to build and check Chromium. Run `npx playwright test` after a build to include all three engines. If needed, `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` selects a local Chromium executable. The suite starts a private preview on port 4197 and writes failure evidence under `test-results/playwright/`. It covers navigation, all prints, localization, comparisons, motion, touch dragging, mocked orientation and an automated accessibility scan on entry.

Run `npm run profile` after building. Add `-- --slow` for the 1.6 Mbps case. The script measures fresh Chromium contexts on local Vite preview, then simulates a phone at 5 Mbps with 70 ms latency. Each flight has a 1.7 second approach and 4.8 seconds of scroll. Draw counts classify opaque source calls, counting one layer of each interpolated pair. They do not measure displayed frames or GPU memory. Compare several runs on the same device before changing budgets.
