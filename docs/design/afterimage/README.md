# Afterimage

A local study for Abdullah Ansari. Open [index.html](index.html) directly. This folder stands on its own, outside the portfolio’s routes and build inputs. Nothing here makes a network request beyond loading its own assets.

## Watch

Play runs for 15.5 seconds. Pause, scroll in either direction or use the left and right arrows to step through the cuts. Space toggles playback when the page itself has focus. The lower left control advances the sequence and returns to the print from the last scene. Reduced motion uses a series of held compositions.

At the opening, select Print, Pencil or Exposure. Keys 1, 2 and 3 do the same. Compare the lid and the white shape under it. The crop stays fixed.

- **Print** leads with the almost lost black ink and a narrow strip of sharp detail.
- **Pencil** recovers another drawing of the same fragment, with the abandoned lines left in.
- **Exposure** uses the first plate twice, shifting and softening the second impression along the line of flight.

The initially misplaced period, the eye and the index on the ring give the red pointer specific targets. The title is live type. The cursors use sampled letter outlines and the actual projected coordinates of the rotating parts.

## Motion storyboard

| Time in seconds | What to watch |
| --- | --- |
| 0–1.5 | The diagonal feather exposes a slip of the underdrawing. White arrows peel away from its edge. |
| 1.5–3.5 | Six groups take the handles. The remaining arrows take the letter contours. The line straightens. One red pointer stays for the period. |
| 3.5–6.0 | Nine spirals converge on the eye. The picture and navigation disappear completely. |
| 6.0–6.5 | Black. If manual scrolling stops here, the cut completes in the direction of travel. |
| 6.5–9.3 | A metal iris takes the place of the eyelid. The assembly separates along its tilted optical axis. |
| 9.3–12.1 | The diaphragm, glass and focus ring seat at different times. The index overshoots. The last pointer comes back to correct it. |
| 12.1–15.5 | A contour print appears through the aperture and spreads to the edges. The ring now controls the tide. |

## Terrain

Drag around the ring or adjust the slider. Turn counterclockwise to bring higher numbers under the fixed index. Try 50% and 58% to see the channel open. The selected level carries into replay while the page remains open.

The map uses seed 207 and a standalone copy of the portfolio’s 120 × 66 elevation calculation. The land and sea readouts count the entire field. The slider sets a height threshold. Its value is independent of the percentage of the map covered by water. The illustrated lines interpolate heights and lift the high ground slightly.

WebGL 2 draws the barrel, glass and mechanical rings. The iris leaves use a procedural shader. A simpler Canvas 2D drawing takes over without WebGL. The study uses a system book serif for the name and italic line, with a local copy of Geist Mono for measurements and controls. See [font license](FONT-LICENSE.txt).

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
