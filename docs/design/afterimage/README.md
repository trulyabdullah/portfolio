# Afterimage, fifth study

A local title sequence for Abdullah Ansari. Open [index.html](index.html) directly. This folder stands on its own outside the portfolio’s routes and build inputs. It uses local assets only.

The first two projects are [SolveSideUp](index.html#solvesideup) and [LinkVault](index.html#linkvault). The [storyboard](PROJECTS.md) also covers the planned RELAY chapter. Terrain and Pathfinding are Lab experiments.

## Watch

On a fresh visit the cursors build the opening in eight seconds. The sequence waits on the finished print. Scroll or press Play for the remaining 47.7 seconds. An early scroll speeds up the remaining cursor work, then catches up to the requested scroll position. Clicking the name repeats just the opening. Replay at the end plays the entire sequence.

Start at [Terrain](index.html#terrain) and press **SolveSideUp**, or start at [SolveSideUp](index.html#solvesideup) and press **LinkVault**. The shorter cuts can still end at [Terrain](index.html?cut=terrain) or [SolveSideUp](index.html?cut=solvesideup).

Drag any letter in *yesterday* on the settled print. A pair of cursors grips it and pulls it back into register when released. On a phone, drag sideways to leave vertical scrolling free.

Use the left and right arrows to step through held frames, including the opening. Escape skips the opening or pauses playback. Space toggles playback when the page has focus. Reduced motion starts on the finished print and uses held compositions. At the opening, keys 1, 2 and 3 select Print, Pencil and Exposure.

## Motion storyboard

| Opening | What to watch |
| --- | --- |
| 0–1.1 s | Two cursor teams lay down the capital A’s from opposite sides, one strip at a time. |
| 1.1–2.4 s | The names fill out. One pointer pulls the second l out of the first. The two baselines straighten. |
| 2.4–3.9 s | The type contracts into the byline. A red cursor carries the dot of the i to the future centre of the eye. |
| 3.3–6.0 s | The dot becomes a registration mark. The tips of 1,152 cursors set the actual edges of the exposed ink. |
| 5.0–8.0 s | One cursor types the first line. Others pull the italic letters into place. The red cursor sets the period last. |

| After Play | What to watch |
| --- | --- |
| 0–2.8 s | Keep the n from “finished”, the o from “looked” and the t from “It”. Pull y, e and t out of “yesterday” and keep the period. |
| 2.8–4.8 s | The swarm strips the print to pencil. A red cursor underlines *not yet.* In Pencil mode the same gesture uncovers ink. |
| 4.8–8.2 s | The first plate returns. Each letter is lifted, compressed and drawn into the pupil. The period returns to the red point. |
| 8.2–11.2 s | The mechanical iris is visible through the printed eyelids. Both share a centre and scale as the blades close. |
| 11.2–13.5 s | Pull back and hold. Two cursors stretch a blue selection across the stationary lens. The red cursor closes on the rotation handle. |
| 13.5–15.9 s | The red cursor turns the assembly. The selection separates into two planes. Smaller pointers hold the pins as the glass and carrier move apart. |
| 15.9–20.7 s | The vanes turn on brass pivots. The guide posts extend and the copper ribbon flexes between sockets. Close the gap, release the selection and nudge the index into place. |
| 20.7–25.0 s | The aperture opens on a contour print. The ring now controls the tide. |
| 25.0–27.2 s | The cursors pin the current shoreline and grip the collar at six o’clock. |
| 27.2–31.6 s | The engraved scale opens out into a 30-day ruler. The iris takes up position above it. The ink lifts into a twisting ribbon and cools into the graph. |
| 31.6–35.7 s | The index travels to day one. Cursors carry the letters of *yesterday.* back to the page. The last one brings the period. |
| 35.7–39.8 s | Hold the review. Eight cursors grab both edges of the plotted lines and raise them into a strip. |
| 39.8–43.6 s | Fold the outer thirds across the centre. The dial shrinks into an eyelet and the ruler closes over the bookmark. |
| 43.6–47.7 s | The engraved rollers align. Two Sum is now a saved link on the laptop and a fragment of an encrypted snapshot on the phone. |

The blue handles are part of the choreography. Scrub the turn with the scroll wheel or the arrow keys. The tide ring and day dial both accept direct input.

## Materials

Print uses the broken ink plate. Pencil shows a separate drawing of the same crop. Exposure shifts and softens a second impression along the line of flight. The name and headline use a procedural ink mask. The pencil and ink source files are unchanged from the first study.

## Terrain

Drag around the ring or adjust the slider. Turn counterclockwise to bring higher numbers under the fixed index. Try 50% and 58% to see the channel open. The selected level carries into replay while the page remains open.

The map uses seed 207 and a standalone copy of the portfolio’s 120 × 66 elevation calculation. The land and sea readouts count the entire field. The slider sets a height threshold. Its value is independent of the percentage of the map covered by water. The illustrated lines interpolate heights and lift the high ground slightly.

WebGL 2 draws the barrel, glass and mechanical rings. The iris leaves use a procedural shader. A simpler Canvas 2D drawing takes over without WebGL. The study uses a system book serif for the name and italic line, with a local copy of Geist Mono for measurements and controls. See [font license](FONT-LICENSE.txt).

## SolveSideUp

Drag the curve, turn the small dial clockwise or focus the graph and use the arrow keys. The horizontal position represents time since a solve. Heat is an estimate based on elapsed days and the review interval. An interval of seven days gives about 91 at day one, 50 at day seven and 25 at day fourteen.

The separate Two Sum example grades the **day seven** review. Hover or focus a choice for a preview. **Recalled** (1) returns the problem fourteen days later, on day 21. **Needed help** (2) schedules a retry on day 8. Both keep day seven in place. Press Escape or the reset arrow to return to *yesterday.* These are local illustrations and never access an account.

The longest visible run of the last shoreline supplies the starting line. A fully submerged map uses the red engraving. The two edges of the collar follow the same projection as their cursor grips. The fine strokes use WebGL triangle strips with a Canvas 2D fallback. The day marker and letters share the opening’s cursor layer.

## LinkVault

Pull the bookmark down or click it to unlock the sample phone. Push it back or press Escape to lock it. The bookmark also accepts the up and down arrows. Drag the phone cable loose or select **Go offline**, change a favorite on the laptop, and search for *design* on the phone. Cycle the two matches. Clear the search and reconnect to see the new revision arrive.

This single-page simulation uses a temporary, non-exportable Web Crypto key. It encrypts the four sample records together with AES-GCM and a new IV on each edit. The hex is a real ciphertext fragment. The receiving view holds the last encrypted snapshot in memory and decrypts it on unlock. The cable controls a simulated connection. No accounts, passphrases, persistent storage or remote writes are involved. Reload to reset the library.

The product’s [vault encryption](https://github.com/trulyabdullah/LinkVault/blob/4ffdbc9/src/services/vaultCrypto.ts) and [cloud store](https://github.com/trulyabdullah/LinkVault/blob/4ffdbc9/src/services/cloudStore.ts) informed this example. The production app also handles credential wrapping, real cloud revisions and persistent caching.

## Playback checks

The pencil wipe reuses a torn edge for each direction. The drawing moves by the opposite amount inside its mask to keep the eye in register. Resizing recalculates both edges and the cursor positions.

A worker prepares the contour drawings for nearby water levels while the main thread draws the red shoreline at the exact tide. Browsers without worker canvas support draw the contours on the main thread. The ring, readouts and selected water level work in both modes.

From the repository root, run `npx playwright test tests/afterimage.spec.ts` to check alignment, reverse scrolling, resizing, rapid tide changes, touch and review decisions. For a visual comparison, play the sequence at normal speed and watch the paper edge around 2–7 seconds after Play, the optical match at 8–11 seconds, the moving coast at 21–24 seconds and the folds at 39–43 seconds.

## Artwork sources

The built-in image generator made two plates for this proof. The first uses supplied references 6, 3 and 5, in that order. The pencil pass uses the print and supplied reference 3. Both remain separate files. The exposure treatment and motion run in the browser. The plates are independently rendered and have minor line differences.

### [Print](print.png)

```text
Use case: illustration-story. Wordless, brutally cropped landscape 16:9 scan from an experimental monochrome gekiga art zine. Full bleed raw artwork ONLY. No typography anywhere. 
Reference 1 dominates: study its savage simplification into solid BLACK and blasted white, the dry swipe of a broad brush, scumbled charcoal, the obscure half-erased expression. Reference 2 is only for the rare remaining strokes of quick searching graphite at the eyelid. Reference 3 gives one idea only, that the passing wing of a white bird occludes a glance. Invent entirely new anonymous fragments, no identifiable person or character.
A sudden blink seen from centimeters away. One very tightly cropped human eye, quiet, a little weary, looking sideways out of frame rather than at us, caught BY ACCIDENT in the narrow irregular tear of black negative space between two white, wind-cut primary flight feathers. Its matte black pupil at about 63 percent across and 43 percent down. Only the eyelid, a dead simple dark iris, and a sliver of paper-white sclera. Emotionally distant. Hide everything else. Let heavy solid black shadow consume the rest of the face. Absolutely NO head shape, silhouette, nose, mouth, hairdo, portrait or body. No bird head or complete bird.
Shape language: ONE monumental gestural diagonal in white ink runs from the bottom edge left of center and flies off the high right edge, passing just under the eye. It is a passing seabird's wing at impossibly close range. A few extraordinarily long asymmetric primary feathers, mostly obliterated in white. Just two or three ghost strokes where the barbs should be. At the lower edge lose them in directional blur and broken streaks of dry gouache. A second smaller torn flash of white from above. Nearly the entire left third is uninterrupted deep ink-black breathing room. Think in THREE BOLD SHAPES, with the eye discovered second. Asymmetry. Nearly two thirds of the whole print is near-solid black.
Fourth-generation photocopy, flatbed scan. Blacks choke closed, scattered coarse toner rosettes cling to half-tones and die in the paper, cheap copier blowout, dirty pencil residue, areas printed too hard beside areas where the ink barely bit. Unfinished with real variation in pressure. Graphic, ALMOST ABSTRACT, austere. Strictly bone white and lamp black. No accent color at all. No highlights or stars in pupil. No ornamental detail, no wallpaper noise effect, no paint splatters, no separate particles, no film frame, no writing, no logo, no border. Avoid academic anatomical rendering, lush lashes, pretty face, digital airbrush, engraved feathers, uniform hatching, tidy outlines, scratched grunge overlay. Let most information be missing.
```

### [Pencil](pencil.png)

```text
Use case: style-transfer. Reconstruct the first image's lost pencil underdrawing. Asset for a registered print comparison, wide 16:9 clean edge-to-edge scanned paper. Input 1 is the exact image to edit. Input 2 suggests only the life in the first few unfinished pencil strokes. Do not borrow its hair, features or clothing.
Lock the composition of input 1 strictly. Same single oblique half-lidded eye with the pupil centered 69% across, 40% down. Exactly the same gaze, scale, angle, silhouette, crop and positions of the two huge white shapes above and below. Change only material and value balance. Take away almost all the solid black printing ink to expose what those shapes looked like before inking. The unworked left third now almost bare warm white paper. Let a few faint diagonal strokes describe the two immense close-up primary feathers passing in front of the eye. Spare, unfinished. A few tiny delicate groups of feather barbs disappear into absence. 
Imagine a real creased animator's pencil test recovered from the wastebasket. A hard thin 2H barely skates along the outlines of feather shafts. It hesitates, overshoots and tries again in nearly the same place. Friction smears the graphite. Touch of lost blue-grey construction pencil. One or two visible rubbed erasures, faint ghosts of abandoned alternatives, searching tick marks where lid meets eye. A single very dark, swift, greasy 6B upper eyelid and a flat dark roughly blocked-in pupil. Quick gestural economy, no academic smooth gradient shading. Leave large areas of the page simply untouched. No identifying features or human parts added. Do not draw a face or a head or a bird. No other imagery, words, borders, markings, diagrams or numbers. This is the same exact fragment as image one in a raw first draft.
```
