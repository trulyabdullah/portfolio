# Abdullah Ansari · Personal portfolio

**Build a portfolio someone can understand in 30 seconds and enjoy exploring for 15 minutes.** A hiring manager should find proof of Abdullah’s work, a résumé and a way to reach him immediately. A curious visitor should be able to try a project, inspect how it works, use a phone as a controller and discover the person who built it.

| Decision | Launch target |
| --- | --- |
| Visual direction | Minimal with hidden depth. Professional by default, personal through exploration. |
| Delivery | 10 focused days for one experienced developer with substantial coding assistance. Feature complete on day 8, release candidate on day 9, publicly verified on day 10. |
| Operating budget | **$0 per month** on free plans, including a provider subdomain. No subscription, custom domain, paid API or paid hosting dependency. |
| Implementation | Static HTML built with Vite and TypeScript, CSS, a Cloudflare Worker and D1. Turnstile verifies pairing and community writes. |
| Current state | Day 10 launch checks passed locally. The site remains unpublished. See [launch results and outstanding checks](docs/release.md#day-10-local-launch-checks). |

[Start here](#start-here) · [10-day plan](#ten-day-build-plan) · [Design](#design-and-navigation) · [Features](#feature-contracts) · [Data](#content-and-data) · [API](#worker-and-database) · [Budget](#zero-cost-boundaries) · [Setup](#implementation-runbook) · [Release](#launch-and-rollback) · [Acceptance](#definition-of-done) · [Maintenance](#operating-the-site)

## Start here

**Local start.** With Node 24.15 or newer, run `npm ci` once after cloning. Use `npm start` to build, apply local D1 migrations and serve the portfolio at [localhost:8787](http://localhost:8787/). For CSS and HTML edits, `npm run dev` runs the frontend alone with hot reload.

**Day 2 handoff.** The homepage has an interactive postcard, light and dark themes, a motion toggle and the owner’s “More projects on the way” cat. Work shows one FILO internship. About links skills to examples and has a filterable timeline. Hire includes email, copy, print and a local one-page résumé draft. Review or replace `public/resume.pdf` before launch. Keep the owner’s original private PDF outside the site.

**Add work.** Run `npm run project -- "Project Name"` to create an unpublished record. Follow [the project workflow](#adding-a-project) to publish it locally. The deck and controller include the same visible projects and Lab experiments.

**Day 3 handoff.** Open `/personal/` or `/blog/` to explore the new sections. Vite renders these pages from JSON using `src/layouts/`. For examples, filters, draft handling and the recap command see [editing the journal](#editing-the-journal). The local build deliberately includes sample data. Do not deploy its `dist/` folder.

**Day 4 handoff · D1–D9.** Open the magnifying glass or press Ctrl+K / ⌘K. Search for a page or action, move with the arrow keys and press Enter. Escape restores focus. Press `?` for the shortcut guide and opt-out. The footer has Appearance, Shortcuts and Under the hood controls. Long articles and notes show progress through the prose. System, light and dark themes support blue, forest and plum. The motion switch and device preference also cover navigation and demo playback.

**Search and history.** Try `/search/?q=postcard`. Vite serves and builds `/search-index.json` from the visible routes and filtered writing in `src/data/search.ts`. Only opening the palette or running a search requests the index. The palette remembers up to eight distinct page paths on this browser. It skips queries, fragments, search, the remote and missing pages. Choose Clear history to remove them.

**Try the demos · A6, B1, L5.** At `/projects/portfolio/` inspect the Window Seat card, preview plum ink and an easing curve, reset, then press Escape. The inspector uses reviewed snippets in `src/data/inspections.ts`. At `/lab/pathfinding/` move walls with a tap or arrow keys and Space. Compare breadth-first search with A*, step through visits, open the link to a grid and reset it. Both algorithms take 14 steps on the starting grid. Breadth-first visits 48 cells and A* visits 31.

**Day 4 checks.** The Vite build, TypeScript checks, 9 unit tests and 24 Playwright tests passed locally with Chrome and Wrangler. Layout checks covered 320–1440 px. Staging and production builds excluded fixtures, and their search indexes omitted private routes. Physical devices and other browser engines still need testing.

**Day 5 handoff · B2.** Open [Pocket Remote](http://localhost:8787/lab/pocket-remote/) through `npm start`. Choose **Use my phone**, then **Open controller** on the same computer. Compare the six digits and approve in the original tab. Select a project, step forward or back, and toggle details. Return to the original tab to see changes. Hidden tabs pause reads. Disconnect from either screen or let the two-minute session expire. The deck also works without pairing.

**Day 5 checks.** TypeScript, the build, 9 unit tests and 30 Playwright tests passed locally. The automated pairing tests use a test-only Siteverify response and real local D1. They decode the QR into an isolated browser, race two claims, test approval and rejection, and check credentials, order, expiry, throttling, retry timing and disconnect. A separate two-tab run used Cloudflare’s live test widget and Siteverify. A local cleanup check removed 505 expired records in two batches and retained a live pair. Staging and production builds had matching deck lists and excluded local fixtures. The local QR points to localhost. Physical pairing across networks still needs an approved HTTPS test deployment and a real widget.

**Day 6 handoff · E1–E6.** Open [Community](http://localhost:8787/community/), [Guestbook](http://localhost:8787/guestbook/) and [Privacy](http://localhost:8787/privacy/) from More. Reactions appear below each project and experiment. Each write loads Turnstile on demand. Use `npm start` for API access. Static preview alone shows unavailable states. A local map contribution can fail when the edge supplies no usable country. The browser tests supply a country only in their isolated Worker. See [Owner moderation](#owner-moderation) for publication and takedown.

**Day 7 handoff · B4 and L1–L7.** Open the [Lab](http://localhost:8787/lab/). Try the same seed with both sorts, move the particle ring with arrow keys, flood an island, change the shader preset, block the cat’s route, reveal the optical guides and increase the title weight for “orbit”. Open the preset link to share the settings. The animated tools start paused. With reduced motion, use Step. To repeat the phone-width measurements, run `node scripts/profile-lab.mjs` while the local preview is running.

**Day 6 and 7 checks.** The local build, TypeScript checks, 14 unit tests and 42 Playwright tests passed. Two browser sessions checked moderation, feedback isolation and wall updates. Tests exercised pagination, failed delivery, the map threshold, duplicate votes, cleanup and the emergency switches. A separate test used Cloudflare’s live test widget with the isolated local database. Staging and production builds excluded local samples and matched the deck on both screens. The Cloudflare CLI login was available. Remote configuration, quotas, production verification and real devices still need checking.

**Phone simulation.** Chrome used a 390 × 844 touch viewport and 4× CPU throttling. A local run measured 95th-percentile animation callback times of 8.4–25.4 ms and slider handler times of 8.7–19.6 ms across the seven tools. The terrain uses a 120 × 66 height grid. These are short JavaScript measurements on this computer. They exclude presentation time and vary with load. The layout checks also covered 320 px. Run the same walkthrough on a physical phone before release.

**Day 8 handoff · B3 and F1–F9.** Open the lit window in the home illustration or choose [Room](http://localhost:8787/room/) under More. The seven objects also have ordinary links below the scene. The lamp changes the light. Try **Do not press**, or focus the pad and enter ↑ ↑ → ↓ ← ↑ within eight seconds. Escape exits retro and stops active effects. The cat can visit after the room is found. Dismiss it or manage effects in Appearance.

Type `terminal` or `badges` in the command palette and press Enter. The terminal only recognizes its six built-in commands. Badges stay on this device. In the [Lab](http://localhost:8787/lab/), try Gravity or opt in to the monogram, then leave the page idle for 90 seconds. The [404 game](http://localhost:8787/missing-page/) lasts 20 seconds. Use arrows or touch. The Privacy page clears saved preferences, badges, unlocks and cat visits.

**Day 9 handoff · Local rehearsal.** Use `npm run rehearse` to generate isolated staging and production builds under `.wrangler/rc/`. These use reserved hostnames, disabled writes and no live widget keys. The public-content builds omit samples and include a debugging article, a thought, two linked notes and a 2026 project recap. The room opens project-based alternatives when the personal collection is absent. Local sample pages remain available with `npm start`. See [the release record](docs/release.md) for the checks, commands and scope.

**Day 10 handoff · Local launch checks.** The [Pocket Remote](http://localhost:8787/lab/pocket-remote/) controller now handles another invitation in the same tab after a session ends. The [launch rehearsal](#local-launch-rehearsal) covers both release switches, the four HTTP checks, downloads, moderation, private feedback, QR pairing and expiry. The [release record](docs/release.md#day-10-local-launch-checks) identifies the tested build.

**Next task.** Keep the candidate local until the owner approves publication. Verify the résumé, public contact and project-based copy. Add reviewed personal material when supplied. The next release step requires separate Cloudflare targets, real widget credentials, an approved HTTPS rehearsal and physical laptop-to-phone pairing across networks. Preserve the working tree, keep one lockfile and keep personal data and secrets out of logs. Do not force-push, publish a new repository, purchase a domain or enable billing.

The owner chose the feature list and design direction. The architecture, visual details, interaction limits and estimates below are proposed implementation decisions. Keep every listed feature in the release. A smaller working interaction is acceptable. A decorative button, fake live counter, empty page or “coming soon” card fails acceptance.

### Inputs to collect on day 1

| Owner input | What the builder can do while waiting |
| --- | --- |
| Public name spelling, concise role and bio, preferred public email, confirmed profile links, availability and public résumé PDF | Use a local fixture and a deliberately invalid example address. Keep the public résumé free of unnecessary personal details. |
| Education and work history with dates, real skills, projects, contribution, links, images and results | Build the timeline and evidence templates. Prepare the portfolio itself and a working Lab tool as honest case studies if other work is unavailable. |
| Personal picks, dated updates, original or licensed images, a post, short notes, annual numbers and reflections | Develop against excluded fixtures. Draft technical writing from the actual build. Never invent favourites, experience, numbers or reviews. |
| Access to a Cloudflare Free account, permission to publish the approved content, and a phone plus a laptop | Build and test locally with local D1, two isolated browser contexts and Turnstile test keys. Use owner sign-in when required. Never ask for passwords in Git or chat. |

Get launch content by day 3 and the final résumé, publishable media and account access by day 6. These are schedule dependencies. A missing private asset can be replaced with an original illustration. A missing public contact, working résumé or deployment authorization blocks a complete public launch. Report it immediately and continue independent work.

### What makes ten days plausible

Seven days leaves too little time for cross-device failures, public write security, content review and accessibility. Plan for about **76 focused hours** including integration and fixes, with prompt owner decisions and materials. The estimate assumes a developer comfortable with TypeScript and SQL. It is ambitious. If a release check fails, record the failure and revise the date instead of reporting an incomplete site as live.

Use an original 2D room, a shared Lab interface, one reusable demo framework, static editorial content and a narrowly scoped phone remote. All seven Lab tools must work. The full Relay application, a 3D engine, a CMS, visitor accounts, paid AI, automatic streaming-service imports and a custom admin dashboard are outside this portfolio brief. Relay is an idea until there is verified work to show.

## Ten-day build plan

Each day includes a working build, a phone-width check and a short progress entry. Test features as they land. Reserve days 9 and 10 for integration, fixes and release.

| Day | Hours | Build in order | Exit test |
| --- | ---: | --- | --- |
| 1 · Foundation | 8 | Gather inputs, check account and quotas, follow the [runbook](#implementation-runbook), lock packages, create content schemas, tokens, layouts, route registry, API health check and local D1 migration. Spike a phone-to-host state update early. | A fresh install builds HTML. Local Wrangler serves the hero, a true 404 and a health response. Two clients can exchange one test selection locally. |
| 2 · Hiring path | 8 | Build the hero, project index and details, skills evidence, shared journey timeline, hire page, PDF access and email controls. Add metadata and keyboard focus styles. | From the homepage a tester reaches work, résumé and contact without opening a menu on desktop. The same links work on a phone and without JavaScript. |
| 3 · Writing and personal content | 8 | Load real content, build the personal hub, Now, shelves, setup, apps, gallery, bucket list, blog, thoughts, garden, backlinks and annual recap generator. | Publishable content renders from files. A fixture year produces ten recap sections. Drafts are absent from links, search and feeds. |
| 4 · Discovery and demos | 8 | Implement command palette, search, themes, shortcuts, reading progress, recents and transitions. Add Developer Mode and two playable project demos. | Each demo changes a result and resets. A keyboard user can search, inspect a component, change theme and return to the original focus. |
| 5 · Cross-device feature | 8 | Finish QR pairing, host approval, state sequencing, expiry, disconnect and phone controls. Add challenge verification, rate limits and local integration tests. | A second browser controls the host. A second claimant, bad token and expired pair fail. Conduct a first physical phone test over HTTPS as soon as an approved test deployment exists. |
| 6 · Community | 8 | Implement submissions, moderation, question answers, private feedback, reactions, pixel wall and opt-in map. Add privacy copy, cleanup job, feature switches and failure states. | Two browsers see the same saved pixel and approved post. Rejected, pending and feedback text never reach public responses. Check real account access now. |
| 7 · Lab | 8 | Reuse the demo controls and renderer lifecycle. Finish sorting, pathfinding, particles, terrain, shader, illusions and search. Profile phone performance. | Each tool has a meaningful input, observable result, reset and accessible explanation. Verify that leaving stops the work. |
| 8 · Personality | 7 | Finish room artwork and linked hotspots. Wire all nine Easter eggs through one effects controller. Review mobile typography, artwork, writing and data. Freeze features. | All routes and effects work via their intended trigger. Every navigation destination also has a standard link. No placeholders remain. |
| 9 · Release candidate | 7 | Run the full suite, fix blockers, verify production config and rehearse the [release](#launch-and-rollback) on a separate free test Worker with isolated data. Test the real phone and laptop on separate networks. | A public-safe candidate passes core journeys, Turnstile, devices, moderation, quota failure simulation, accessibility and rollback rehearsal. Save evidence and remove test content. |
| 10 · Launch | 6 | Recheck authorization, deploy approved assets and migrations, activate production keys, verify from a signed-out phone and desktop, monitor errors and document recovery. | Record the actual HTTPS URL, commit, deployment version, smoke results and outstanding issues. Announce completion only after every required gate passes. |

**If time slips**, simplify artwork and motion first. Reuse the same two interactive modules on project pages and in the Lab, use text-first media cards, merge related personal sections into the same page and keep one excellent preset per experiment. Preserve functional controls, accessibility, security, approvals, all seven experiments and the real-device test.

## Design and navigation

Use a restrained editorial layout. Start with warm paper `#F8F7F3`, ink `#191A1C` and a deep blue accent `#2547B8`. In dark mode use `#141518`, `#F4F3ED` and `#AFC1FF`. Offer blue, forest and plum using independent light and dark tokens. Verify contrast for every state. Use one system sans family, a mono stack for data and a consistent hand-drawn window motif. Avoid splash screens, forced introductions, scroll hijacking and decorative motion on the hiring path.

- **First screen.** Name, precise role, one sentence about the work, visible “View work”, “Résumé” and “Hire me” links, and a small original illustration. A lit window in the illustration links to the digital room. Defer the room artwork until the visitor opens it.
- **Below the fold.** Two featured projects with one clear action each, a short timeline preview, the latest writing, a dated Now excerpt and email. Keep the main content within about 1120 px and article measure near 68 characters.
- **Navigation.** Work, Lab, Writing, About, More and Hire me. More contains the personal and community pages. On mobile keep work and hiring actions visible and put secondary destinations in an accessible disclosure.
- **Recurring detail.** The same window appears in the digital room, the Developer Mode annotation marker and the 404 game. Keep optional play away from the résumé and contact controls.

| Canonical routes | Responsibility |
| --- | --- |
| `/`, `/about/`, `/hire/`, `/resume.pdf` | Introduction, interactive journey, hiring summary and direct file |
| `/projects/`, `/projects/[slug]/`, `/lab/`, `/lab/[slug]/` | Evidence, interactive project walkthroughs and experiments |
| `/room/`, `/personal/`, `/now/`, `/shelf/`, `/uses/`, `/gallery/` | Bedroom, personal hub, current interests, collections, equipment and pictures |
| `/blog/`, `/blog/[slug]/`, `/thoughts/`, `/garden/`, `/garden/[slug]/` | Long writing, short posts and linked notes |
| `/wrapped/`, `/wrapped/[year]/` | Year in review, interactive Wrapped and historical archive |
| `/community/`, `/guestbook/`, `/privacy/` | Wall, map, AMA, feedback, moderated messages and data controls |
| `/remote/`, `/search/`, `/404.html` | Phone controller, full search and real missing-page response |

Brackets describe build-time parameters. Register stable slugs, discoverable labels and aliases once in `src/data/navigation.ts`. Link the bucket list as `/personal/#bucket-list`, skills as `/about/#skills` and journey as `/about/#journey`. Use the same IDs in search, room hotspots and shortcuts. Filter timeline items by role or study without hiding other milestones from the unfiltered view. Every normal page needs a direct URL and a way back home.

## Feature contracts

Use the IDs below in progress notes and tests. Each contract describes what a visitor can do and what must work before the feature counts as finished.

### A · Professional experience

| ID | Feature | Implementation and completion test |
| --- | --- | --- |
| A1 | Hero and hiring page | Render real content as HTML. The hire page summarizes target roles, availability, strengths backed by links, two relevant projects, experience, education and contact in one short scroll. Give it a clean print stylesheet. |
| A2 | One-click email and résumé | Keep a visible address and `mailto:` link. On click call `navigator.clipboard.writeText` and announce success only after it resolves. On failure select the address and offer manual copy. Link the same-origin PDF with a download attribute and a second open-in-browser link. Signed-out GET must return a valid PDF without a redirect to login. |
| A3 | Interactive education and experience timeline | Store dated education, work, project and learning milestones in one sorted list. Use native details for expandable outcomes, evidence links and date ranges. Add All, Education, Experience and Projects filters. Allow deep links to specific events. Show a vertical list on phones. |
| A4 | Clickable skills | Generate a reverse index from skill slug to shipped projects, related experiments and notes. Selecting a skill filters the evidence and updates `?skill=`. Show the result count, undo filter and use browser Back correctly. Avoid arbitrary proficiency scores. |
| A5 | Project pages | Give each project a lead visual, concise problem, status, date, personal role, constraints, stack, architectural data flow, hardest decision, failed approach, solution, measured or qualitative outcome, lessons and working source or live links where public. “Show me the hardest part” jumps to that section. Clearly label prototypes and group work. |
| A6 | Interactive demos | Each featured project includes a focused 20–60 second task with input, live output, reset and an explanation. Use one local module per demo. Include a still and plain-language explanation when unsupported. A screenshot by itself does not pass. |

**Two launch-ready examples using work created here.** For this portfolio, let the visitor toggle the real annotated component inspector on a sample project card. For the Lab’s pathfinding tool, let them place walls and compare two search methods using visited-cell counts. Give both a standalone case study with real observations. If Relay exists later, label any simulated device frames and latency accurately. Never present a simulation as an established connection.

### B · Signature interactions

**B1 · Developer Mode.** A visible “Under the hood” switch and palette action enable an optional overlay. Explicitly mark at least the hero, project card, timeline and demo with `data-inspect` IDs. Join those IDs to a build-time manifest of component names, actual repository paths, implementation choices, design tokens and selected public snippets. On focus or click show the bounding box, implementation note and measured dimensions. Include a live CSS token and easing preview with Reset. Provide a browsable list on touch devices. Report browser timings only where measured, label local measurements and use “unavailable” when missing. Escape closes the panel. Disabling restores the page. Never ship environment data, arbitrary source lookup or a code execution endpoint.

**B2 · Cross-device project remote.** The visitor opens a project deck, chooses “Use my phone”, scans a local QR code and approves the connection on the laptop. Tapping a project on the phone selects it on the laptop. Next, Previous and Show details operate the deck in place. Keep the host page mounted and its own controls usable. Pairing uses HTTPS and short-lived state, so a phone on cellular can control a laptop on Wi-Fi. Implement the [pairing contract](#pairing-contract). Two tabs are useful for development. Only a successful physical two-device test counts for launch.

**B3 · Digital bedroom.** Draw one original responsive SVG of a personal workspace with a window, desk, bookshelf, console, headphones, pinboard and camera. Use normal focusable HTML links positioned over the illustration, with matching visible text links below. Connect the desk to projects and setup, books to the bookshelf, console to games, headphones to music, pinboard to the bucket list and camera to gallery. A desk lamp toggles day and night in the illustration. Give items clear focus outlines, large touch targets and a short personal caption. Preserve the scene’s aspect ratio and test narrow portrait screens. No camera access, model downloads or WebGL dependency.

**B4 · Live playground.** All seven tools share a `PlaygroundShell` with a short prompt, labelled controls, result area, play/pause where applicable, reset, explanation and shareable validated preset parameters. Export `mount(container, options)` returning a cleanup function. Load the specific module on demand via a fixed registry. Limit work per frame and release observers, timers, GPU resources and animation frames on exit.

| ID and route under `/lab/` | What to implement | Proof it works |
| --- | --- | --- |
| L1 · `sorting/` | Seeded bars, insertion sort and merge sort, speed, step, comparison count and pause. Generate operations separately from rendering. | Both produce the same ordered array, including duplicates. Replay the same seed. |
| L2 · `particles/` | Canvas 2D particles, attraction or repulsion, pointer and touch input, density and trail controls. Limit the count and avoid all-pairs work. | Changing force reverses motion. Pause freezes the scene. Keyboard controls move a virtual pointer. |
| L3 · `terrain/` | Generate a seeded height grid with layered value noise, elevation colours and a water-level slider. Render top-down Canvas 2D. | A seed reproduces a landscape. Raising the waterline visibly reduces land area. |
| L4 · `shader/` | Write one original WebGL fragment shader. Expose time, scale and colour uniforms with safe ranges, a pause control and a second preset. | Inputs change pixels. On context loss or absent WebGL, offer a labelled CPU-rendered approximation with the same controls. |
| L5 · `pathfinding/` | Editable grid with start, goal and barriers. Animate breadth-first search and A* on four-way unit-cost moves. Use Manhattan distance. | The two shortest path lengths agree. A blocked target produces a clear “No path” result. |
| L6 · `illusions/` | Two original static optical illusions with a reveal slider or alignment guide and an explanation of perception. | The guide demonstrates equal lengths or colours. Avoid flashing effects. |
| L7 · `search/` | Tokenize a small public corpus, build a term-to-document index and expose ranked results, match highlights and score contributions. | Changing a title weight changes ranking on a known sample. Show no-results and clear states. |

### C · Personal pages and publishing

| ID | Feature | Data and behaviour |
| --- | --- | --- |
| C1 | Now and personal hub | Show a genuine dated snapshot of building, learning, playing, watching and reading. Make earlier snapshots browsable. Link every personal section and show last updated dates. |
| C2 | Anime and bookshelf | Use filterable shelf tabs with favourites, status, optional score, progress, year and a personal one-line recommendation. Support books, manga, manhwa and light novels. Add spoiler disclosures. |
| C3 | Gaming and music | List current games, completions, favourites, platforms, artists, albums and playlist links. Use plain links to official listening destinations. Keep playback user-initiated. Text and original artwork must work without remote APIs or embeds. |
| C4 | Apps and setup | Separate hardware, desk, editor, extensions and daily apps. Describe why each earns a place. Include a labelled setup illustration or owner-approved image and an update date. |
| C5 | Bucket list and gallery | Group goals by planned, underway and done, with dates and evidence when public. Present a responsive gallery with descriptive alt text, captions, keyboard lightbox, focus return and swipe alternatives. Strip location metadata and check images for exposed personal details. |
| C6 | Blog and thoughts | Generate a paginated blog, article pages, tags, date, reading time, linked headings, accessible code blocks and RSS. Render thoughts as dated short entries with stable anchors. Provide a copy-link control on both. |
| C7 | Digital garden | Give each note a stable slug, maturity, topics, update date and related note IDs. Validate targets on build and derive reverse backlinks. Support “What links here?” and an index by topic. No graph library required. |
| C8 | Year in review and Wrapped | Generate a readable page and an interactive story from one reviewed file per year. Add Previous, Next, swipe, keyboard, progress, shareable slide anchors, plain-list mode and a permanent year selector. |

#### Wrapped data contract

Store years as `src/data/years/YYYY.json`. Use `Asia/Kolkata` for local calendar boundaries unless the owner specifies otherwise. Treat published historical files as snapshots. Generate routes at build time for every published year. Make “Year in review” and “Wrapped” two views of the same record.

| Story | Source and calculation |
| --- | --- |
| 1. Projects shipped | Distinct public project IDs whose first release fell in that year, linked to the work. |
| 2. GitHub contributions | Owner-verified annual count with source URL and capture date. State whether it represents the public profile or the owner’s private-inclusive view. |
| 3. Anime episodes watched | Sum dated viewing increments or import an owner-verified year total. Avoid summing lifetime progress. |
| 4. Manga chapters read | Sum dated chapter increments using the same rule. Record rereads consistently. |
| 5. Games completed | Count distinct game IDs with a completion date that year. Display selected titles. |
| 6. Technologies learned | Curate a list and link each item to a project, post or learning note. |
| 7. Personal milestones | Dated highlights chosen for publication. |
| 8. Favourite discoveries | Short original recommendations with optional links. |
| 9. Biggest mistakes | One or more concrete lessons, what happened and what changed. |
| 10. Next year’s goals | Specific goals linked to public bucket-list items when relevant. |

Implement `scripts/year.mjs` so the owner can run `npm run year -- 2026` for the chosen year. Accept a year, refuse to overwrite an existing file, calculate available totals from dated records, scaffold the remaining fields as `null` and set `draft: true`. On review distinguish an unknown count from zero. Require a source for numbers, show “Not tracked” for genuine gaps and label an unfinished year “Year so far” with a cutoff date. Never fabricate past years. Test archive navigation with two local fixtures even when only one year is publishable. No scheduled API scraping is needed.

### D · Navigation and comfort

| ID | Feature | Behaviour |
| --- | --- | --- |
| D1 | Command palette | Open with Ctrl+K, Cmd+K or a visible button. Use a native dialog, labelled search input, arrow navigation, Enter, Escape and focus restoration. Include pages, actions and recent visits. |
| D2 | Shortcuts | Show a help sheet with `?`. Support `g` then `p` for projects, `g` then `l` for Lab and `g` then `h` for home. Ignore typing, composition, interactive widgets and unexpected modifiers. Allow single-key shortcuts to be disabled. |
| D3 | Light, dark and system | Use CSS custom properties, the device preference and a saved override. React to system changes in system mode. Apply the choice before paint with a tiny same-origin script. |
| D4 | Accent colours | Offer three named swatches plus reset. Show the selected state with a checkmark and text, never colour alone. Keep the secret theme independent. |
| D5 | Smooth transitions | Opt into brief native same-origin page transitions where supported. Ordinary links still navigate without animation. Preserve expected Back, scrolling and focus behaviour. |
| D6 | Reading progress | On articles and long notes measure the article body, clamp to 0–100%, recalculate on resize and hide when everything fits. Avoid constant spoken updates. |
| D7 | Recently visited | Remember the last eight distinct public routes locally. Strip queries and fragments, exclude private interactions and remote pages. Provide clear history and tolerate unavailable storage. |
| D8 | Global search | Generate a compact public index for project pages, experiments, blog articles, thoughts and notes. Load on demand. Rank title matches above tags and body, return excerpts and support `/search/?q=`. Render highlights as text nodes. |
| D9 | Reduced motion | Honour device settings and an additional site-level motion-off switch. Suppress idle, physics, automatic transitions and ambient animation. Provide deliberate step controls for educational visuals. |

### E · Community

| ID | Feature | Experience and safety |
| --- | --- | --- |
| E1 | Guestbook | Optional display name, plain-text message and preview. Show “Awaiting review” after successful submission. Publish only approved entries, newest first, 20 per page. |
| E2 | Pixel wall | A 32 × 32 shared board, eight colours, zoom, arrow selection and tap-to-confirm. Save one cell per action. Show the last accepted result and refresh on demand. Support removing abusive pixels. |
| E3 | World map | A visitor can opt in to contribute an approximate country. Show only aggregates meeting the threshold, a local simplified world SVG and an accessible country list. Label the values “Country contributions”. A visitor can contribute again. |
| E4 | Ask me anything | Submit a question privately. The owner selects and answers it. Only approved questions with answers enter the public archive. |
| E5 | Reactions | On project detail pages choose Useful, Clever or Inspiring. Show shared totals after server success. Treat counts as informal feedback. |
| E6 | Anonymous feedback | Offer a private, no-name text form with a clear disclosure about provider processing. Acknowledge receipt without echoing the text. Never expose it through a public read endpoint. |

### F · Hidden discoveries

Use one small controller with explicit opt-outs. All effects must stop on Escape, route change or the effects-off switch. Never take over a form, cover essential links or trap navigation. No visitor account is required.

| ID | Trigger | Result and boundary |
| --- | --- | --- |
| F1 | Type `terminal` in the palette | Open a local command dialog with allowlisted `help`, `about`, `projects`, `theme`, `clear` and `exit`. Never evaluate input or execute a shell. |
| F2 | Unlock retro | Apply an original pixel-inspired theme using tokens. Keep readable fonts and a visible return to normal. |
| F3 | Explore the room | A small original pixel companion occasionally visits eligible pages. Respect cooldowns, dismissal and motion preferences. |
| F4 | Visit an unknown URL | Offer a tiny original 404 game. Move a window to catch falling stars with arrows or touch for 20 seconds. Include start, pause, restart, score and unobstructed Home and Search links. |
| F5 | Discover milestones | Award local badges for first inspection, visiting each Lab and finding the room. Include a hidden badge drawer, reset and duplicate prevention. |
| F6 | Choose “Gravity” in the Lab | Drop visual copies of selected cards using gravity, bounce and floor collisions. Keep real controls in place. Restore within eight seconds or instantly on Escape. |
| F7 | Enter `↑ ↑ → ↓ ← ↑` in the focused room play area | Unlock F2 using a small timed sequence detector with an equivalent tap pad. Do not monitor typing elsewhere. |
| F8 | Opt into idle play and leave the Lab idle for 90 seconds | Bounce a DVD-style original monogram within the viewport. Cancel on any activity, hidden tab or focus in a form. |
| F9 | Press “Do not press” in the room | Let the companion briefly turn off the illustrated lights and leave a comic note. Restore automatically and provide a static joke when motion is off. |

## Content and data

### How the pieces fit

1. **Build once.** Vite combines the page templates with a shared layout, validated content and lightweight browser scripts. It emits the search index, `/project-deck.json` and, when posts exist, an RSS feed. The Worker checks the deck’s target and allowed slugs against this build. The sitemap is still to come.
2. **Serve the work directly.** Cloudflare Workers Static Assets handles the HTML, images, fonts, CSS, scripts and PDF. A normal visit to a hiring page requires zero API requests. Missing routes get an actual HTTP 404.
3. **Add interactivity on demand.** TypeScript handles local settings, overlays, QR generation, Canvas and WebGL. Lazy-load the current tool only. Use CSS and native browser APIs for transitions and dialogs. No global application framework is necessary.
4. **Keep public writes separate.** A small Worker handles `/api/*`, validates inputs and calls D1 through a binding. Only the server can write to D1. Use Turnstile on public submissions. Moderation happens via the owner’s authenticated Cloudflare dashboard.

### Proposed repository layout

| Path | Owns |
| --- | --- |
| `index.html`, `404.html`, `remote/index.html`, `src/layouts/` | Page templates and shared shell. Register entries in `src/data/navigation.ts` for the Vite build. |
| `src/data/schema.ts`, `src/data/content.ts`, `src/data/journal.ts`, `src/data/years.ts` | Validated profile, project, writing, personal and annual data. |
| `src/data/`, `src/assets/` | Public profile, timeline, shelves, Now, gear, goals, Wrapped, navigation, artwork and optimized image sources |
| `src/components/`, `src/styles/` | Accessible UI, theme tokens, typography, focus rules, responsive layouts and print styles |
| `src/scripts/`, `src/lab/`, `src/demos/` | Browser enhancements, experiments, project demos and effect cleanup |
| `shared/` | Typed API contracts, fixed IDs, request validation and generated public project allowlist used by the Worker |
| `public/` | Approved PDF, favicon, static policy files and `_headers`. Everything here is public. |
| `worker/index.ts`, `worker/routes/`, `worker/lib/` | Fetch router, scheduled cleanup, handlers, error responses, abuse controls, pairing and SQL |
| `migrations/`, `scripts/` | Numbered SQL files, content checks, release validation and year generation |
| `tests/` | Unit tests, local Worker checks and browser journeys |
| Existing README | Current status, operating instructions and release gates |

### Content contracts

Validate content with Zod before rendering static HTML. Derive one published set and use it everywhere. Draft filtering must also cover feeds, homepage previews, related entries, backlinks, generated JSON and scripts. Material in a public repository remains visible even if excluded from a build. Keep confidential drafts outside Git.

| Entity | Required fields and invariants |
| --- | --- |
| Profile | `name, role, bio, email, availability, links, resumePath`. Validate protocols. Use the owner’s preferred public address. |
| Project | The JSON filename gives the slug. Each record has `title, date, summary, status, role, skills[], draft` and at least one of `caseStudy`, `source` or `live`. Reserve `demoId` for built-in demos and the `portfolio` slug for the inspector case study. |
| Timeline | `id, kind, title, organization, start, end, summary, evidence[]`. Ongoing end may be null. Validate date order. |
| Blog, garden, thought | `slug, title, publishedAt, updatedAt, tags[], draft` and body. Garden adds `related[]` and `maturity`. Short thoughts may use a generated title from their opening words. |
| Shelf and personal | Stable ID, category, display name, status, personal note, optional progress, dates, allowed image and external link. Store Now snapshots by date. Record setup, gallery and goals in separate small arrays. |
| Year | `year, through, draft, projects[], contributions, episodes, chapters, games[], technologies[], milestones[], discoveries[], mistakes[], goals[], sources`. Use unique IDs and non-negative integers for counts. |

### Editing the journal

- **Personal.** Replace the sample entries in `src/data/personal.json`. The sections share one `sample` flag. Review all entries, including activity, before setting it to `false`. Use stable IDs. Gallery entries take either an original `scene` or a `src` under `/images/` with alt text and a caption. Remove location metadata before adding any real photos to `public/images/`. Files under `public/` are always copied to the build.
- **Writing.** In `src/data/writing.json` add a `post`, `thought` or `note` with a unique slug, tags, ISO dates and body. Set `draft` to `true` while editing. The article renderer supports blank lines between paragraphs, `## ` headings and fenced code. It escapes raw HTML. Notes use `related` for outgoing links and generate backlinks automatically. A public note must reference public notes. Set both `draft` and `sample` to `false` for a finished entry.
- **Wrapped.** Run `npm run year -- 2026` to create `src/data/years/2026.json` once. The command leaves existing files alone. It counts released projects and dated activity, ignores sample activity and uses the India calendar. Log increments rather than lifetime totals. A completion uses a Games shelf ID. Add sources and reflections, leave untracked fields as `null`, then set `draft` to `false`. An owner file takes precedence over a matching local fixture in `src/data/years/samples/`, even while it is a draft.
- **Preview.** Restart `npm start` to refresh generated pages. Drafts are excluded everywhere. Local sample content is omitted when `SITE_TARGET` is set to `staging` or `production`. For either target, set `SITE_ORIGIN` to the correct HTTPS origin if publishing posts. The RSS feed lives at `/rss.xml` when posts exist. Navigation hides sections with no visible entries.

### Adding a project

The sample in `src/data/projects/my-project.json` is fictional. The default local preview shows it with a Sample project label. Builds with `SITE_TARGET=staging` or `SITE_TARGET=production` omit it. Set `"draft": true` to hide it locally too, or replace the example and remove `"sample": true` once the details are yours.

1. Run `npm run project -- "Reading Log"` from the repo root. This creates `src/data/projects/reading-log.json` with `"draft": true`. Use a different title for each project.
2. Edit the title, summary, role, skills and date (`YYYY-MM-DD`). Pick `in progress`, `prototype` or `released` for the status. Use the first release date for released work.
3. Complete the case study, including at least two steps in `flow`. You can remove the entire `caseStudy` property when you have a `source` or `live` URL. Both URLs accept HTTP or HTTPS. Add `"featured": true` with a working `live` demo to prioritize a project on the homepage.
4. Optionally save a cover under `public/images/` and add `"cover": "/images/reading-log.webp"`. PNG, JPEG, WebP and AVIF are supported.
5. Set `"draft": false` and restart `npm start`. Check `/projects/reading-log/`, Work, About and the timeline. The homepage and Hire show up to two samples. There is no separate registration step or automatic deployment.

Reject duplicate slugs, missing demo IDs, broken note references, unapproved external protocols and malformed media metadata. Generate a small JSON allowlist of published project slugs for the Worker during the same build. Check the actual output for missing PDFs, accidental test data, dead internal links and exposed keys. Never bundle raw repository folders into client scripts.

## Worker and database

### Initial migration

Save the following as `migrations/0001_initial.sql`. Use server-generated UUIDs for submission and session IDs, UTC Unix seconds for timestamps and bound values for all inputs. The small board stores one current value per coordinate. The reaction trigger updates totals only on a successfully inserted vote.

```sql
CREATE TABLE submissions (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('guest', 'ama', 'feedback')),
  alias TEXT CHECK (alias IS NULL OR length(alias) BETWEEN 1 AND 40),
  body TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 1000),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  answer TEXT CHECK (answer IS NULL OR length(answer) BETWEEN 1 AND 2000),
  created_at INTEGER NOT NULL,
  CHECK (kind <> 'feedback' OR (status <> 'approved' AND alias IS NULL)),
  CHECK (kind <> 'ama' OR status <> 'approved'
    OR (answer IS NOT NULL AND length(trim(answer)) > 0))
);
CREATE INDEX submission_feed ON submissions(kind, status, created_at DESC, id DESC);
CREATE INDEX submission_age ON submissions(status, created_at);

CREATE TABLE pixels (
  x INTEGER NOT NULL CHECK (x BETWEEN 0 AND 31),
  y INTEGER NOT NULL CHECK (y BETWEEN 0 AND 31),
  color INTEGER NOT NULL CHECK (color BETWEEN 0 AND 7),
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (x, y)
);

CREATE TABLE reaction_votes (
  project TEXT NOT NULL,
  voter_day TEXT NOT NULL,
  reaction TEXT NOT NULL CHECK (reaction IN ('useful', 'clever', 'inspiring')),
  created_at INTEGER NOT NULL,
  PRIMARY KEY (project, voter_day)
);
CREATE INDEX vote_age ON reaction_votes(created_at);
CREATE TABLE reaction_totals (
  project TEXT NOT NULL,
  reaction TEXT NOT NULL,
  total INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (project, reaction)
);
CREATE TRIGGER count_vote AFTER INSERT ON reaction_votes
BEGIN
  INSERT INTO reaction_totals(project, reaction, total)
  VALUES (NEW.project, NEW.reaction, 1)
  ON CONFLICT(project, reaction) DO UPDATE SET total = total + 1;
END;

CREATE TABLE countries (
  code TEXT PRIMARY KEY CHECK (length(code) = 2),
  total INTEGER NOT NULL CHECK (total >= 0)
);
CREATE TABLE pairs (
  id TEXT PRIMARY KEY,
  host_hash TEXT NOT NULL,
  invite_hash TEXT UNIQUE,
  phone_hash TEXT,
  state TEXT NOT NULL CHECK (state IN ('open', 'waiting', 'active', 'closed')),
  selected TEXT NOT NULL,
  details INTEGER NOT NULL DEFAULT 0 CHECK (details IN (0, 1)),
  seq INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER NOT NULL
);
CREATE INDEX pair_expiry ON pairs(expires_at);
```

### API contract

Use same-origin JSON. Return `{ "data": ... }` on success and `{ "error": { "code": "...", "message": "..." } }` on failure. Never include stack traces, SQL text, submission bodies or credentials in errors. Public reads must project explicit fields. Use HTTP 400 for invalid input, 403 for failed verification, 404 for unknown paths, 405 for wrong methods, 409 for conflicts, 410 for expired sessions, 413 for oversized bodies, 429 with `Retry-After` for throttling and 503 for temporary feature outages.

| Method and route | Input and server behaviour |
| --- | --- |
| `GET /api/health` | Return a minimal status. Keep database and secret checks internal. Verify DB separately with a real read. |
| `POST /api/submissions` | Accept `kind, body, alias?, token`. Trim, limit guest messages and questions to 500 characters and feedback to 1000. Require no alias for feedback. Insert pending only. Return 202 and a random receipt ID. |
| `GET /api/guestbook`, `GET /api/ama` | Bind fixed kind, approved status and a validated `(created_at,id)` cursor. Select only public fields and answered AMA entries. No generic lookup by receipt ID. |
| `GET /api/pixels`, `POST /api/pixels` | Read occupied cells. Validate integer `x, y, color` and token. Upsert on the cell key. Last accepted edit wins. Refresh after save, on manual request and when the visible board regains focus. |
| `GET /api/reactions?project=...`, `POST /api/reactions` | Validate published slug and fixed reaction. On POST accept a locally generated random daily nonce and token. Derive a server-keyed project/day digest and use `INSERT OR IGNORE`. Return totals. Duplicate requests cannot increment twice with the same nonce. |
| `GET /api/map`, `POST /api/map` | Require explicit opt-in and token on POST. Derive a valid country from `request.cf?.country` on the server. Ignore missing or unknown codes. Increment the country counter. GET returns only totals of five or more. Never trust a supplied location. |
| `POST /api/pair/{create,claim,approve,select,close}`, `GET /api/pair/state` | Apply the session protocol below. Keep responses `no-store`. Authenticate every operation after creation. |

Cap incoming JSON at 8 KiB while reading, enforce the expected content type, reject extra control fields such as `status`, and use allowlisted request schemas. Use D1 `prepare().bind()` and indexed queries. Use `batch()` for coupled statements or a single conditional update. Never retry a submission blindly after a timeout. Keep an unsent draft in memory, explain uncertain delivery and allow deliberate retry.

### Pairing contract

1. **Create.** A challenged host requests a pair with a published project slug. Generate a random session ID and independent 32-byte host and invite secrets with Web Crypto. Store only SHA-256 digests. Return the host credential to the host and include the one-use invitation in `/remote/#<id>.<invite>`. Generate the QR locally with `qrcode`. Also provide Copy pairing link. Keep credentials in memory and out of analytics, query strings and logs. The pair ID is public but insufficient to control a deck.
2. **Claim.** The phone extracts and clears the fragment immediately using `history.replaceState`. POST with the invite as a bearer credential and the ID in a header. Atomically consume the invitation using `WHERE state='open' AND invite_hash=? AND expires_at>?`. Set `invite_hash=NULL`, save a new phone credential digest and return the raw phone credential only to that claimant. A second claim fails.
3. **Confirm.** After the claim, show the same short confirmation code to the authenticated host and successful claimant. Derive it on the server from the new phone credential digest. Never include it in the QR. The host approves or rejects the connection. Only the host can change `waiting` to `active`. An unapproved phone cannot select projects. The phrase is a visual check, never the credential.
4. **Synchronize.** Send the ID in `X-Pair-ID` and the role-specific credential in `Authorization: Bearer …`. Only the host polls once per second while visible, with at most one request in flight. The phone checks once per two seconds while waiting and stops polling once approved. Give it the published deck order locally. Each action submits the absolute selected slug, details flag and increasing integer sequence. Authorize the phone and update only where `state='active' AND seq < ? AND expires_at > ?`. Reject invalid slugs and stale actions. The host renders the newest state. Never send remote HTML, URLs, keyboard events or arbitrary commands.
5. **End.** Close on explicit disconnect, enforce a 120-second lifetime from creation on every request and reject stale credentials even before cleanup. On hidden tabs pause reads. On connection loss back off to 2, 4 and 8 seconds, stop at expiry and offer a fresh QR. Keep the local project deck usable. Do not depend on unload events to invalidate a session.

### Owner moderation

Use the authenticated D1 console for the intended database. Keep the queue private. Query metadata first and open one record at a time. Treat all visitor input as plain text. Never copy it into SQL commands, logs or public issue reports. The receipt is the row ID. Use the matching ID in place of `RECEIPT` and run only the statement for the intended action.

```sql
SELECT id, kind, datetime(created_at,'unixepoch') AS submitted
FROM submissions WHERE status='pending' ORDER BY created_at LIMIT 20;
SELECT kind, alias, body FROM submissions WHERE id='RECEIPT' AND status='pending';

-- Publish a guest note after reviewing the name and body.
UPDATE submissions SET status='approved'
WHERE id='RECEIPT' AND kind='guest' AND status='pending';

-- Replace the sample answer with your own plain text, doubling apostrophes.
UPDATE submissions SET answer='Your answer', status='approved'
WHERE id='RECEIPT' AND kind='ama' AND status='pending';

-- Reject a pending item or remove one reported record.
UPDATE submissions SET status='rejected' WHERE id='RECEIPT' AND status='pending';
DELETE FROM submissions WHERE id='RECEIPT';

-- Example only. Replace both coordinates with the reported square, from 0 to 31.
DELETE FROM pixels WHERE x=16 AND y=15;
```

Feedback stays private. Leave it pending for automatic cleanup or delete it sooner. Check the affected row count, then refresh the public page. The hourly job processes up to 500 rows per category per run. Its age limits start at submission. Large backlogs can take multiple runs. Aggregate votes survive digest cleanup.

The [Natural Earth source](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_50m_admin_0_countries.geojson) is version 5.1.2 at 1:50m. To rebuild the checked-in SVG, pass that local GeoJSON file to `node scripts/map.mjs`. The country list also covers territories too small to appear on the simplified map.

### Security, moderation and privacy

- Match POST `Origin` exactly against the configured origin. Serve APIs on the same origin with no wildcard CORS. Fail closed if required secrets or bindings are missing. Allow only expected HTTP verbs.
- Load Turnstile on deliberate interaction with a submission, vote, pixel, map contribution or pair creation. Validate each token server-side via [Siteverify](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/). Check success, production hostname and expected action. Tokens expire after five minutes and are single use. Reset on failure. Pair actions after creation use short-lived role credentials.
- Start with a [Workers rate limit binding](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) for six public writes per route per minute and a separate limit for pair traffic of 120 requests per minute per role and session. For each route, compute an HMAC with `RATE_SALT` over the UTC date, trusted edge IP and route to key the limiter. Key the pair limiter separately by session and authenticated role. Never persist the IP or log these keys. Limits are approximate per location. Include an address-based limit for failed claims. The vote nonce reduces accidental duplicates. A determined visitor can still manipulate informal counts.
- Render public text using escaped templates or `textContent`. Do not allow HTML, clickable user URLs, embeds, attachments or scripts in submissions. Treat public form contents as untrusted even in moderation. See [OWASP XSS guidance](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html) and [SQL parameterization](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html).
- Use `public/_headers` for static security headers and set equivalent applicable headers on Worker responses. Start with `default-src 'self'`, `base-uri 'none'`, `object-src 'none'`, `frame-ancestors 'none'`, `form-action 'self'`, `img-src 'self' data:`, `connect-src 'self'` and explicitly permit `https://challenges.cloudflare.com` in `script-src` and `frame-src`. Extract inline scripts or generate matching CSP hashes during the build. Account for generated CSS, including dynamic style variables. Verify the final page and Turnstile in a browser. Set `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff` and disable unneeded camera, microphone and geolocation permissions.
- Use a locally simplified [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) map. Record only country totals after opt-in. No GPS, city, raw IP, visitor trail, external map tiles or tracking pixels. Limit repeat clicks locally. Provide “No countries above the privacy threshold yet” without fake dots. Geography may reflect a VPN or network exit point.
- Disclose Cloudflare processing, browser storage, provider logs, visibility, retention, reporting and a removal address in `/privacy/`. Include Clear local data. Hide all submission bodies and pairing credentials from logs and telemetry. Test private feedback isolation on the rendered site and in the raw API.
- **Owner moderation.** In the authenticated D1 console review pending submissions by ID. Change a guest entry to approved after review, add the answer while approving an AMA, and reject or remove spam. Feedback remains private. Test removal of a pixel by coordinate. Avoid public moderation routes. Use immediate reads or short cache lifetimes so removals propagate.
- **Retention.** Run an hourly [scheduled handler](https://developers.cloudflare.com/workers/configuration/cron-triggers/) for expired pairs and vote digests older than 48 hours. Remove rejected submissions after seven days and pending messages or private feedback after 30 days. Use indexed, bounded batches. Keep approved entries until removal and retain aggregate counts. Document provider backup retention separately. Deleting a vote digest must not change the aggregate.

## Zero-cost boundaries

The design targets **$0 incremental infrastructure and API spend** for a hobby portfolio. The developer’s computer, internet and any existing coding assistant are outside hosting costs. The running site must never call a paid AI service. Use a free Cloudflare Workers account and the included `workers.dev` HTTPS address. Keep it on Free. Decline paid upgrades, custom-domain purchases and usage-based add-ons. If an existing account is already paid, verify a genuinely free deployment destination before provisioning. Free-tier terms can change. Recheck the linked pages before launch.

| Service | Free boundary checked 26 Dec 2026 | How the design stays within it |
| --- | --- | --- |
| [Worker static assets](https://developers.cloudflare.com/workers/platform/pricing/) and [limits](https://developers.cloudflare.com/workers/platform/limits/) | Direct static requests are free and unlimited. Up to 20,000 files per version, 25 MiB each. | Serve normal pages asset-first. Leave optional Workers Caching off. Avoid Worker middleware on every route. Process images locally, prefer short interactive demos to videos and aim below 2 MiB for the résumé. |
| [Worker execution](https://developers.cloudflare.com/workers/platform/pricing/) | 100,000 requests per day and 10 ms CPU per invocation on Free. | Scope dynamic requests to APIs. Build indexes offline. Bound input sizes, use small SQL operations and prohibit permanent polling. |
| [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/) and [D1 limits](https://developers.cloudflare.com/d1/platform/limits/) | 5 million rows read and 100,000 rows written per day. 500 MB per database, 5 GB total storage and 10 databases on Free. | Use production and staging databases only. Fetch small pages, index queries, store no images or downloads, and clean up expired data. Index updates and triggers also cost rows. |
| [Turnstile](https://developers.cloudflare.com/turnstile/plans/) | Free tier with up to 20 widgets. | Separate real staging and production widgets. Use local test keys only during development. |
| [Provider URL](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/) | Free subdomain intended for personal or hobby projects. | Use the exact URL printed by Wrangler. No registrar, email delivery service, VPS or separate API host. |
| Code, build, media and data | No required paid tool or API. | Existing Git repository, local npm build, local Playwright, owner content files, system fonts, original assets, local QR generation and direct outbound links. No hosted CI minutes required. |

**Example daily budget.** With 1,000 community visits loading three API reads each, 500 public writes and 100 paired sessions each using 120 host polls, 60 waiting polls and 20 other requests, the estimate is `3,000 + 500 + 100 × 200 = 23,500` Worker requests before retries, misses, bots and maintenance. A full 1,024-cell board read 1,000 times could scan about 1.024 million rows alone. Do not refresh it every second. Inspect actual `rows_read`, `rows_written`, CPU, storage and account-wide usage after launch. These estimates do not reserve capacity.

**At 70% of a daily allowance**, investigate the highest-volume route, slow optional polling and disable pairing first if needed. At 90%, temporarily set writes off, show the unavailable state and preserve the static site. Free-plan limits can cause errors until reset. D1 daily counters reset at midnight UTC. A full database needs cleanup. Treat network failures, HTML error pages and 429/5xx responses as expected failures. Never show a vote or message as saved without confirmation. Do not switch to a paid plan or rotate accounts to evade quotas.

### Practical limits and fallbacks

| Constraint | Reliable implementation |
| --- | --- |
| Browser security blocks clipboard access or a PDF opens inline | Use HTTPS and an explicit gesture. Offer selectable email and an ordinary PDF link. The browser controls download handling. [Clipboard API](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText) |
| An external demo forbids framing or a third-party API needs paid access | Build a safe local interaction from owned code or a truthful labelled model. Offer an external link for the real project. Respect embedding policies and content rights. |
| No WebGL, small screen, slow device or hidden tab | Use SVG for the room, cap canvas pixel ratio at 2, reduce counts on slow frames, supply the shader fallback and pause via [Page Visibility](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API). |
| Browser blocks storage or page transitions | Wrap storage access in try/catch and keep session state in memory. Feature-detect transitions. Normal HTML navigation, focus and reading continue. |
| Real-time connections add infrastructure and failure modes | A bounded two-minute remote sends selected state once per action. Expect about a polling interval plus network latency. Avoid routing files, screen video or a shared clipboard. |
| Free historical media and GitHub data are incomplete | Commit dated, reviewed summaries. Mark gaps, cite the chosen scope and retain previous annual files. No background OAuth service required. |
| No paid moderation or mailbox service | Check D1 privately, approve before publishing text, throttle writes and expose a direct removal address. Hide the pixel wall during abuse. Use contact links and copy email for hiring. |
| No public visitors yet | Use honest empty states with a working invitation to participate. No sample comments, votes or fabricated locations in production. |
| Static pages do not reflect edits instantly | Rebuild and deploy for owner-authored content. Shared community data updates through D1 independently. Document the publication workflow below. |

## Implementation runbook

### 1. Set up the project

Use the tested Node version from `.nvmrc` and npm. Run commands from the repository root. The application and dependencies are already configured in `package.json` and `package-lock.json`. Do not scaffold over existing work.

```powershell
npm ci
npm start
```

Follow the Day 5 walkthrough above. Pairing needs the local Worker and an internet connection for the Turnstile test widget. Stop the server with Ctrl+C. Restart after editing the static pages or use `npm run dev` for frontend work.

- Keep schemas and route metadata in `src/data/`. The shared layout is `src/layouts/site.html`. `vite.config.ts` inserts escaped data and build-time SVG into the pages.
- `npm run check` checks the browser and Worker projects separately. `npm test` uses Node’s built-in test runner. `npm run e2e` builds the site, migrates a separate local database and starts an isolated Worker for Playwright. If no compatible Chrome installation is present, run `npx playwright install chromium` first.
- Keep Worker routes and scheduled tasks in `worker/`. See [asset routing](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/) and [static 404 handling](https://developers.cloudflare.com/workers/static-assets/routing/static-site-generation/). Local migrations live under `migrations/`.
- **Build checks.** `npm run build:staging` and `npm run build:production` require both real target configurations, validate their separation and build into `dist/`. Use `npm run rehearse` for local-only checks. It keeps its output separate from `dist/`. Never deploy a local or offline build.


### 2. Configure the Worker and targets

Use this local `wrangler.jsonc` template. The zero UUID is local-only. The local origin is deliberately fixed to `http://localhost:8787`. Use that exact address for tests because an IP address changes the origin. Pin a supported compatibility date and test upgrades deliberately. Use strict JSON within the files so the build script can also read the public settings.

```json
{
  "$schema": "./node_modules/wrangler/config-schema.json",
  "name": "portfolio-local",
  "main": "worker/index.ts",
  "compatibility_date": "2026-06-01",
  "workers_dev": false,
  "assets": {
    "directory": "./dist",
    "binding": "ASSETS",
    "run_worker_first": ["/api", "/api/*"],
    "not_found_handling": "404-page",
    "html_handling": "auto-trailing-slash"
  },
  "vars": {
    "APP_ENV": "local",
    "SITE_ORIGIN": "http://localhost:8787",
    "TURNSTILE_SITEKEY": "1x00000000000000000000AA",
    "WRITES_ENABLED": "true",
    "COMMUNITY_ENABLED": "true",
    "PIXELS_ENABLED": "true",
    "MAP_ENABLED": "true",
    "PAIR_ENABLED": "true"
  },
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "portfolio-local",
      "database_id": "00000000-0000-0000-0000-000000000000",
      "migrations_dir": "migrations"
    }
  ],
  "ratelimits": [
    { "name": "WRITE_LIMIT", "namespace_id": "5101", "simple": { "limit": 6, "period": 60 } },
    { "name": "PAIR_LIMIT", "namespace_id": "5102", "simple": { "limit": 120, "period": 60 } }
  ],
  "triggers": { "crons": ["17 * * * *"] }
}
```

- Keep local `.dev.vars` untracked. Before `npm run preview`, `scripts/local-pair.mjs` creates the file if absent, using Cloudflare’s [local testing secret](https://developers.cloudflare.com/turnstile/troubleshooting/testing/) and a random 32-byte salt. If the file already exists, keep it and supply `TURNSTILE_SECRET` and `RATE_SALT` there. Only local loopback requests can use the test hostname response with a missing action. Use real widgets for staging and production hostname and action checks.
- Create separate `wrangler.staging.jsonc` and `wrangler.production.jsonc` from this template. Use unique Worker names, `workers_dev: true`, different real D1 IDs and names, separate rate-limit namespace IDs, the correct `APP_ENV`, exact HTTPS origin without trailing slash and distinct public widget sitekeys. Initially set both switches to the string `"false"`. Compare strings explicitly. Keep staging public-safe, unlinked and `noindex`. Set `preview_urls` to false if preview deployments are unnecessary.
- In `vite.config.ts` select one configuration using an allowlist of `SITE_TARGET` values defaulting to local. Expose only the origin and public sitekey to browser code. Never import an entire configuration object into a client bundle. The Worker should type-check both secret bindings explicitly even when `.dev.vars` is absent on a fresh machine. Validate target, canonical URLs and all bindings before remote commands. Never deploy the local config.
- [Turnstile hostname management](https://developers.cloudflare.com/turnstile/additional-configuration/hostname-management/) takes the hostname alone. Register the actual Worker hostname without scheme or path. Keep the corresponding secret in the correct Worker. Review [CSP instructions](https://developers.cloudflare.com/turnstile/reference/content-security-policy/) and [secret handling](https://developers.cloudflare.com/workers/configuration/secrets/).

### 3. Prove the local build

```powershell
npm run build
npm run db:local
npm run check
npm test
npm run e2e
npm run preview
```

While developing static pages, `npm run dev` provides fast refresh. Use the Wrangler preview for the combined HTML, headers, Worker endpoints, pairing and D1. Rebuild after static content changes. The plain Vite server alone does not simulate the API. Run the following from another terminal while preview is open.

```powershell
curl.exe -I http://localhost:8787/
curl.exe -I http://localhost:8787/resume.pdf
curl.exe -i http://localhost:8787/api/health
curl.exe -I http://localhost:8787/this-page-should-not-exist/
```

Expect 200 HTML, 200 PDF, 200 JSON and 404 HTML respectively after implementation. Inspect `dist/`, verify the generated search index excludes drafts and make sure a fresh clone succeeds with `npm ci` followed by the same build and tests.

## Launch and rollback

### Local launch rehearsal

Run these commands from the project root with the dependencies and Chrome or Playwright Chromium installed.

```powershell
npm run check:launch
npm run check:rollback
```

The first command rebuilds both offline targets, applies migrations to an isolated local D1 database and tests the production candidate. It uses a loopback server and two signed-out browser sessions. It simulates the HTTPS origin, edge headers and Turnstile, and changes feature switches only in memory. The saved builds keep writes and pairing disabled. Check the exit code and the timestamp in `.wrangler/rc/launch/checks.json`. The second command exercises recovery with a separate local staging database.

### First deployment

Do this with authorization for the target account and public content. Keep staging and production assets, secrets, data and origins separate. The same `dist/` directory is reused, so rebuild for the correct target immediately before every deploy.

1. Sign into Cloudflare Free, select the correct account, reserve the included `workers.dev` subdomain and verify that Workers, D1 and Turnstile are available on Free. If the names below are taken, choose available names and update the corresponding configuration. Do not publish anything unapproved.
2. Create databases once. Inspect existing databases first. If Wrangler offers automatic configuration, keep each binding in its matching remote file only. Do not overwrite the local binding.

```powershell
npx wrangler login
npx wrangler whoami
npx wrangler d1 list
npx wrangler d1 create portfolio-stage
npx wrangler d1 create portfolio-prod
```

3. Put the returned IDs into the corresponding configs. Use `portfolio-stage` and `portfolio-prod` as the database names. Set the public origins from the Worker names and assigned account subdomain. Create the two Turnstile widgets. Confirm both remote switches remain off. Review [D1 migration behaviour](https://developers.cloudflare.com/d1/reference/migrations/) before applying any changes.
4. Run a local clean build and test suite, then deploy the staging candidate. Use the commands below once for staging. Stop on any failure. Inspect each migration list and confirm the database name before applying it.

```powershell
npm ci
npm run build
npm run db:local
npm run check
npm test
npm run e2e
npm run build:staging
npx wrangler deploy --dry-run --config wrangler.staging.jsonc
npx wrangler d1 migrations list portfolio-stage --remote --config wrangler.staging.jsonc
npx wrangler d1 migrations apply portfolio-stage --remote --config wrangler.staging.jsonc
npx wrangler deploy --config wrangler.staging.jsonc
npx wrangler secret put TURNSTILE_SECRET --config wrangler.staging.jsonc
npx wrangler secret put RATE_SALT --config wrangler.staging.jsonc
```

5. Enter the staging widget secret and a separate random salt through the prompts. Each [secret update](https://developers.cloudflare.com/workers/wrangler/commands/workers/) can deploy a version immediately. Confirm the printed URL, set the two staging switches to `"true"` after credentials exist, rebuild staging, redeploy it and complete the [acceptance checks](#definition-of-done). Never copy the staging database to production.
6. On day 10, confirm the exact tested revision and intended production account. Build the production assets, apply reviewed migrations and publish with writes still disabled. On a first deployment only, enter production secrets. For later releases reuse existing secrets unless rotating them.

```powershell
git status --short --branch
git rev-parse HEAD
npm run build:production
npx wrangler deploy --dry-run --config wrangler.production.jsonc
npx wrangler d1 migrations list portfolio-prod --remote --config wrangler.production.jsonc
npx wrangler d1 migrations apply portfolio-prod --remote --config wrangler.production.jsonc
npx wrangler deploy --config wrangler.production.jsonc
npx wrangler secret put TURNSTILE_SECRET --config wrangler.production.jsonc
npx wrangler secret put RATE_SALT --config wrangler.production.jsonc
```

7. Verify that the printed HTTPS address matches `SITE_ORIGIN`, canonical tags, sitemap, QR destination and Turnstile hostname. Enable both production switches, record the change in the release revision and deploy again. Confirm the expected version is active.

```powershell
npm run build:production
npx wrangler deploy --config wrangler.production.jsonc
npx wrangler deployments list --config wrangler.production.jsonc
```

8. Use the actual printed URL for the four HTTP smoke checks from the local section. Test from a signed-out laptop and a phone with Wi-Fi disabled. Submit one private, identifiable release check, verify it in the correct D1 database and remove only that test entry. Verify real QR pairing, approved-message visibility, contact, résumé and the 404 game. Keep testing data out of public feeds. Review errors and usage before marking the site live.
9. Record the URL, timestamp, commit, Worker version, applied migrations, browser and device results and known limitations in `docs/release.md`. Add the URL to this document. Leave the staging site disabled or access-restricted between rehearsals. A passing local build or a deployment command alone is insufficient evidence of launch.

### Recovery

- **Abuse or service trouble.** Set `PIXELS_ENABLED` or `MAP_ENABLED` to `"false"` to suspend that feature’s reads and writes. `COMMUNITY_ENABLED` controls all six features. `PAIR_ENABLED` controls pairing. `WRITES_ENABLED` disables public writes and pairing while keeping community reads available. Rebuild and deploy for the affected target with authorization. Verify the hiring pages, résumé and email remain usable during the outage.
- **Bad code or broken assets.** Use [Worker rollback](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/) in the dashboard or `npx wrangler rollback <known-good-version-id> --config wrangler.production.jsonc` with the recorded compatible version. If the platform cannot restore that version, rebuild and redeploy the last compatible commit. Recheck assets, keys, bindings and the hiring path.
- **Database error.** A Worker rollback does not undo D1 changes. Prefer additive migrations and a reviewed forward repair. Retain old columns until the rollback window closes. Stop writes and preserve a private backup before any destructive repair. Free D1 offers a seven-day [Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/) window. Restoring overwrites data and can lose subsequent messages. Require owner approval for a restore and verify records afterward.
- **Exposed secret.** Disable affected actions, rotate the secret on the correct target, remove it from accessible builds or history as appropriate and retest. Never include secret values in the incident log.

## Definition of done

Treat the following as release gates. Record a result, device or command and evidence for each. Leave the box unchecked until the implementation passes.

### Product and content

- [ ] **A1–A6.** A new visitor can state Abdullah’s role, try two working demos, inspect a real decision, filter skills, navigate the education and experience timeline, open the résumé and contact him without signing in.
- [ ] **B1–B4.** The inspector reports real information. The room links are usable on touch and keyboard. A physical phone pairs, changes a laptop project, disconnects and loses access after expiry.
- [ ] **L1–L7.** Every experiment works independently, has a predictable test, handles reset and stops when hidden or unmounted. No experimental code is required to view the homepage.
- [ ] **C1–C8.** All personal sections contain reviewed material. Publish at least one genuine article, a thought, two connected notes and an honest year or year-to-date recap. All ten recap topics have a meaningful state. Earlier years stay reachable when added.
- [ ] **D1–D9.** Search finds projects, posts and notes. Check command palette, shortcuts, light/dark/system, all accents, smooth navigation, reading progress, recents, data clearing, disabled storage and reduced motion.
- [ ] **E1–E6.** Verify submissions across browsers, publish and remove approved content, exercise a declined challenge, check map suppression at four and display at five in test data, deduplicate a vote and verify privacy of feedback.
- [ ] **F1–F9.** Exercise each trigger, touch alternative, dismissal and reset. Verify that shortcuts and hidden controls cannot fire while typing in a form.

### Engineering checks

| Check | Minimum evidence |
| --- | --- |
| Unit tests | Sorting and path length correctness, terrain reproducibility, search ranking, date boundaries, zero vs unknown counts, backlinks, unsafe URL rejection and timer cleanup. |
| Local integration | Apply migration to a clean local D1. Test duplicate votes, invalid pixels, private reads, forged approval fields, expired tokens, rejected origins, oversized input, throttling, timed cleanup and cross-session isolation. Exercise two simultaneous QR claims and stale sequence numbers. |
| Browser and device | Playwright Chromium, Firefox and WebKit. Test 360, 390, 768 and 1440 px layouts, a real Android phone and a desktop browser. Check portrait, landscape, zoom and back navigation. Record any real device that was unavailable. |
| Accessibility | Target [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/). No unresolved serious or critical axe findings on primary routes. Manually test tab order, skip link, visible focus, dialogs, screen-reader labels, 200% zoom, keyboard-only use and contrast. Aim for 44 px interactive targets. |
| Performance | Keep the initial homepage JS under 75 KiB compressed and first page transfer under 800 KiB as project budgets. Measure a production build. Target median mobile Lighthouse performance ≥90 over three comparable runs on home, hire and a project. Defer heavy demos and load images with dimensions. |
| Real-world speed | Target [Core Web Vitals](https://web.dev/articles/vitals) at the 75th percentile of LCP ≤2.5 s, INP ≤200 ms and CLS ≤0.1. On launch record lab tests separately. Do not claim field results without enough real visits. |
| Resilience | Block all APIs and third-party scripts. Check résumé, email, core pages, content links and graceful failure notices. Simulate slow network, offline retry, missing WebGL and quota exhaustion. Confirm no API errors appear as fake successes. |
| Discoverability | Unique titles and descriptions, canonical URLs, social previews using approved artwork, favicon, sitemap, robots, RSS, semantic headings and working internal anchors. Exclude staging, remote, search query results and 404 from indexing. |
| Release proof | No secrets, misleading metrics, draft links, fake public records, unfinished buttons, severe console errors or required paid services. Correct HTTPS origin, real status codes, working public features, rollback reference and current operating notes. |

## Operating the site

| When | Owner workflow |
| --- | --- |
| Publish an article or project | Add [writing](#editing-the-journal) or [project JSON](#adding-a-project) and approved media, preview locally, switch off draft, validate links and evidence, run tests, build for production and deploy the tested revision. |
| Update personal pages | Edit the relevant JSON, add a date and rebuild. Reuse stable IDs to preserve links and historical records. No database migration is needed for editorial updates. |
| Review community data | Check the authenticated D1 console regularly, especially after sharing the site. Process guestbook and AMA entries, remove spam, read private feedback and review abuse reports. |
| Check costs and health | Inspect Cloudflare usage and error rates after launches, weekly during the first month and monthly thereafter. Recheck free-plan terms, backups, retention, contact links, PDF and dependency updates. |
| Close a year | Run the annual generator once, verify totals, fill reflections, check accessible story mode, publish and link the new year from the archive. Never overwrite an earlier year automatically. |

**Handoff rule.** A future agent should be able to open the latest progress entry, reproduce the build and identify exactly which release checks are verified. If deployment is blocked, hand back the specific missing access, failed check or content item, the last verified state and the next action. Keep the live URL field empty until it has actually been tested.
