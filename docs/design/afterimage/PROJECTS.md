# Afterimage / Project sequence

## Design reviews

Stop after Stage 1 for Abdullah to review the full sequence before starting camera navigation (Stage 2).
Before Stage 3, remind Abdullah to review the individual design direction of **each** personal page.
Show the composition, material, entry, signature interaction and return for each page separately.
Wait for his direction on that page before implementing it. RELAY stays on hold while it is in testing.

The [fifth local study](index.html) runs through [Terrain](index.html#terrain), a [SolveSideUp review](index.html#solvesideup) and [LinkVault](index.html#linkvault). RELAY is planned.

## Running order

**Opening → SolveSideUp → LinkVault → RELAY → signature**

Terrain is the image that develops through the aperture. Keep the water dial in the existing study. In the longer cut, let the visitor turn it or scroll straight through. Move its title and extended controls into the Lab with Pathfinding and the other experiments. The cat and paper plane can have their own game there.

The three chapters ask different things of a visitor. Remember one problem. Inspect one private bookmark. Pass one drawing between hands. Keep a direct link to each chapter and let the visitor pass through without completing any of the interactions.

## 01 / SolveSideUp

**The word we spent the entire opening taking apart is the first answer.**

The product's own cooling curve asks *When did you last solve it?* Its first preset is *Yesterday*. Use the exact italic letter shapes, spacing and ink damage from the opening. Hold the answer long enough for someone to recognise it.

| Beat | Picture and action | What changes |
| --- | --- | --- |
| 1 · Hold | Keep the eye, lens grab, mechanical separation and first glimpse of the contour print. A cursor catches the red coast at the edge of the glass. | The viewer can still change the tide. On exit, hold the actual last coastline. |
| 2 · Lift | Three cursors pin a bend, lift its neighbour and pull the last point sideways. The engraved collar separates from the barrel. Its lower arc unfurls across the page. | A loop becomes an open stroke. Tick marks settle into a horizontal scale from 0 to 30 days. Water percentages leave before the new units appear. |
| 3 · Register | The stroke settles onto SolveSideUp's cooling curve. A red index lands at day one. The product name sits in the narrow upper margin. In the empty paper below, set the question, then return *yesterday.* | The curve now comes from the product's heat calculation. The coastline only supplies the starting shape. |
| 4 · Wind | Turn the collar or drag the index. Fine ink lines thin behind the moving point. The exact curve and the day remain readable. | With a seven-day interval, estimated heat falls from about 91 at day one to 50 at day seven and 25 at day fourteen. Label this an estimate. |
| 5 · Review | At the seven-day review, offer **Recalled** and **Needed help**. The cursor resets the heat and pulls a new arc from day seven. | Recalled advances to a fourteen-day gap. Needed help keeps the current stage and returns tomorrow by default. Let the visitor replay the other outcome. |

**The detail worth testing.** On **Needed help**, leave the seven-day tick where it was. Advance the marker just one day. The difference between those two distances should explain the scheduling decision before anyone reads the text.

Use the local SolveSideUp implementation as the reference. At `45b7376`, `src/components/Heat.tsx` supplies the prompt, presets and example interval. `src/domain/heat.ts` estimates heat as `100 × 0.5^(elapsed days / interval)`. `src/domain/review.ts` and its tests define the default 1, 3, 7 and 14 day gaps and retry behaviour. Draw the estimate separately from the rule that schedules the next review.

Offer [live practice](https://solvesideup.pages.dev/) and [source](https://github.com/trulyabdullah/SolveSideUp) in the margin. A short expandable note can follow one duplicate submission through the database. Leave the library size, coverage and other changing figures for a dated project note.

## 02 / LinkVault

**One bookmark, seen from three places.** The cursor catches the edge of the plotted sheet and folds it into a narrow bookmark. The page turns to a mostly empty, dark spread. Let the paper grain disappear for a beat.

1. Save a sample link on the left. Its title, URL and tag sit on a single line. Keep the original legible there the whole time.
2. Pull a second impression through a narrow vertical slit. The middle of the page shows what travels through sync. Show only the data fields the implementation actually sends. Keep a clear distinction between encrypted content and visible metadata.
3. The copy arrives on the right, still unreadable. Unlock the receiving device to recover the line in its original typography. Pull the connection apart and search the copy locally.

The fifth study uses four sample bookmarks. The unfolded chart becomes an orange bookmark with a sliding lock. Its rollers and the phone display use bytes from an encrypted local snapshot. The revision remains visible. The receiver can search the last copy offline while edits wait on the laptop. See the [interaction notes](README.md#linkvault) for the differences from the product.

[Open LinkVault](https://linkvault-736.pages.dev/). [Browse the source](https://github.com/trulyabdullah/LinkVault). A follow-up note can show how imports handle the same bookmark twice.

## 03 / RELAY

**The cursors finally meet.** One of the cursors tries to carry the bookmark past the right edge. Its tip emerges from the left edge of a second, differently sized piece of paper. The first remains visible. As the pieces separate, one continuous ink drawing spans the gaps.

Start with two surfaces. Pull in the other two only when they have something to carry. Use the tips' shared position to continue a pen stroke across a seam. When two cursors grab one mark at once, only the owner moves it. The second tip waits on the paper until release. Keep the physical offset under the grabbing tip when the object crosses a boundary.

The first version is a single-browser simulation. Keep a live two-device experiment separate until cross-screen handoff is working in the target build. The local RELAY checkout currently documents room and connection work in progress. Confirm release status and public links against the intended build.

End when the last four strokes align to form the two capital A's from the opening. One cursor goes back for a tiny adjustment, hesitates, then leaves it alone.

## What persists

Remember an unfinished chapter and the visitor's chosen example locally. On a return visit, let a small mark on the index take them back. Keep the full opening replayable. Never infer a real solve or a memory score from visiting the portfolio.

Give each future project a stable address, a specific action, a release status and a way to enter or leave the scene directly. Keep the résumé and contact links quiet and independent of the animation. The current résumé is still a draft.

## SolveSideUp checks

- Keep the existing study available for a side-by-side comparison. Prototype only the coastline, day scale, returning word and one review decision.
- Try it at the minimum and maximum tide as well as the default. A fully submerged map needs a starting stroke too. Use the engraved red index when no shoreline remains.
- Check the reverse scroll, keyboard steps, touch and reduced motion. A visitor who jumps straight to SolveSideUp gets the question and working example immediately.
- Measure frame times on the same laptop used for the pencil and Terrain checks. Reuse prepared contours and animate only the selected stroke.
- Watch once without explanatory copy. The next review should visibly come back sooner after **Needed help**. If that distinction is lost, simplify the movement before adding the next chapter.
