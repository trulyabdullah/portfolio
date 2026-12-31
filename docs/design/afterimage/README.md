# Afterimage, third study

A local title sequence for Abdullah Ansari. Open [index.html](index.html) directly. This folder stands on its own outside the portfolio’s routes and build inputs. It uses local assets only.

The [project storyboard](PROJECTS.md) picks up after this study. SolveSideUp, LinkVault and RELAY are the three project chapters. Terrain and Pathfinding belong to the Lab.

## Watch

On a fresh visit the cursors build the opening in eight seconds. The sequence waits on the finished print. Scroll or press Play for the remaining 20.6 seconds. Clicking the name repeats just the opening. Replay at the end plays both sections together.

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
| 0–2.0 s | Keep the n from “finished”, the o from “looked” and the t from “It”. Pull y, e and t out of “yesterday” and keep the period. |
| 2.0–3.3 s | The swarm strips the print to pencil. A red cursor underlines *not yet.* In Pencil mode the same gesture uncovers ink. |
| 3.3–5.5 s | The first plate returns. Each letter is lifted, compressed and drawn into the pupil. The period returns to the red point. |
| 5.5–7.7 s | The mechanical iris is visible through the printed eyelids. Both share a centre and scale as the blades close. |
| 7.7–10.0 s | Pull back and hold. Two cursors stretch a blue selection across the stationary lens. The red cursor closes on the rotation handle. |
| 10.0–12.4 s | The red cursor turns the assembly. The selection separates into two planes. Smaller pointers hold the pins as the six parts move apart. |
| 12.4–16.3 s | Hold the exploded view. Close the gap, release the selection and nudge the index into place. |
| 16.3–20.6 s | The aperture opens on a contour print. The ring now controls the tide. |

The blue handles are part of the choreography. Scrub the turn with the scroll wheel or the arrow keys. The final tide ring accepts direct input.

## Materials

Print uses the broken ink plate. Pencil shows a separate drawing of the same crop. Exposure shifts and softens a second impression along the line of flight. The name and headline use a procedural ink mask. The pencil and ink source files are unchanged from the first study.

## Terrain

Drag around the ring or adjust the slider. Turn counterclockwise to bring higher numbers under the fixed index. Try 50% and 58% to see the channel open. The selected level carries into replay while the page remains open.

The map uses seed 207 and a standalone copy of the portfolio’s 120 × 66 elevation calculation. The land and sea readouts count the entire field. The slider sets a height threshold. Its value is independent of the percentage of the map covered by water. The illustrated lines interpolate heights and lift the high ground slightly.

WebGL 2 draws the barrel, glass and mechanical rings. The iris leaves use a procedural shader. A simpler Canvas 2D drawing takes over without WebGL. The study uses a system book serif for the name and italic line, with a local copy of Geist Mono for measurements and controls. See [font license](FONT-LICENSE.txt).

## Playback checks

The pencil wipe reuses a torn edge for each direction. The drawing moves by the opposite amount inside its mask to keep the eye in register. Resizing recalculates both edges and the cursor positions.

A worker prepares the contour drawings for nearby water levels while the main thread draws the red shoreline at the exact tide. Browsers without worker canvas support draw the contours on the main thread. The ring, readouts and selected water level work in both modes.

From the repository root, run `npx playwright test tests/afterimage.spec.ts` to check alignment, reverse scrolling, resizing and rapid tide changes. For a visual comparison, play the sequence at normal speed and watch the paper edge around 1–4 seconds after Play and the moving coast around 16–19 seconds.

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
