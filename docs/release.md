# Portfolio release rehearsal

**30 December 2026 · Day 10 passed locally.** The portfolio remains unpublished at the owner’s request. The [development preview](http://localhost:8787/) includes labelled samples. The two offline release builds exclude them. No public URL, deployment version or live rollback target exists.

## Day 10 local launch checks

The [launch report](evidence/launch.json) records the run from 14:32:21 to 14:32:37 UTC on 30 December 2026. The working tree includes uncommitted changes on top of `675b1e1`. The report identifies the tested assets, Worker sources, shared code and migrations by SHA-256. The release still needs a reviewed commit before publication.

| Request | Observed on the production candidate over loopback |
| --- | --- |
| `HEAD /` | 200 HTML |
| `HEAD /resume.pdf` | 200 PDF |
| `GET /api/health` | 200 JSON with `data.status` equal to `ok` and caching disabled |
| `HEAD /this-page-should-not-exist/` | 404 HTML |

### Verification after the controller fix

| Command | Day 10 result |
| --- | --- |
| `npm run check` and `npm test` | Both TypeScript projects and all 17 unit tests passed. |
| `npm run e2e` | All 48 tests passed in Chrome, including reuse of the controller tab after a rejected invitation. |
| `npm run check:launch` | All 11 checks passed. The saved report excludes message text, pairing links, codes and credentials. |
| `npm run check:browsers` | Chromium 159, Firefox 162 and WebKit 27.2 each passed 13 routes at six viewport sizes. They cleared both test invitation fragments during a simulated 429 response. |
| `npm run check:accessibility -- --candidate` | All 32 pages passed the automated check for serious and critical axe findings. |
| `npm run check:rollback` | Hire returned 200, 404 and 200 through the local failure and recovery drill. |
| `npm ci --offline --no-audit --no-fund` and `npm run rehearse` | A fresh local source copy installed 174 packages from cache. All 70 production files matched the tested build by path and SHA-256. |

### Launch scenarios

**Hiring and navigation.** Two signed-out Chrome sessions used a 1440 × 900 desktop viewport and a 390 × 844 touch viewport. Both showed the email link, downloaded a résumé identical to `public/resume.pdf`, and started and paused the 404 game. No email was sent. The résumé and contact details still need owner approval.

**Release controls.** The offline builds passed the page, link, canonical, sitemap, RSS, search and deck checks. Wrangler completed a local production dry run. The on-disk configuration kept both switches off. The test enabled them in memory and used the production API handlers with local D1, simulated edge headers and a simulated Turnstile widget and verifier. Cross-origin requests, wrong hostnames, wrong actions and failed challenges were rejected. Disabling writes again preserved the feedback draft, blocked pairing and left public reads available.

**Privacy and moderation.** The isolated database applied `0001_initial.sql`. The test verified pending feedback in D1 and checked that it never appeared in the guestbook or AMA feeds. A pending guest note became visible to the other browser only after approval. Removal cleared it from the feed. The test removed its own submissions and pairing sessions and checked that none remained.

**Pocket Remote.** The test decoded the QR displayed by the desktop browser and checked the reserved HTTPS origin, matching codes, host approval and touch selection. A second invitation opened in the same tab originally left the old status visible. The controller now reads and clears new URL fragments after a session ends. Repeating the test confirmed that a valid second invitation worked and that both a disconnected controller and an expired invitation received HTTP 410. The expiry test moved only the test session’s deadline into the past.

**Monitoring and recovery.** The browser recorded zero unexpected responses or errors. The 404 game, expired or disconnected sessions and disabled writes deliberately produced 404, 410 and 503 responses. The separate local rollback drill restored Hire from 404 to 200, preserved a pending D1 row and then removed it. Production traffic, provider usage, real Turnstile and a physical phone on mobile data remain unverified. See [the recovery procedure](../README.md#recovery).

## Day 9 baseline

The [Day 9 check results](evidence/checks.json) refer to the build before the controller fix. A clean installation from the lockfile produced identical assets for that earlier build. Use the [Day 10 report](evidence/launch.json) for the updated fingerprint.

### What changed

The home illustration’s lit window opens the responsive [room](http://localhost:8787/room/). The room and its text links work without JavaScript. The lamp, directional pad and cat prank are optional controls. Escape stops active effects. Appearance has a global opt-out, and Privacy clears local settings and badges. See [the Day 8 walkthrough](../README.md#start-here) for all nine triggers.

[Daylight room](evidence/studio.png) · [Night view on a 390 px viewport](evidence/phone.png)

The local authoring preview retains labelled samples. The two rehearsal builds exclude those samples. Room links use project material until personal content is approved. The public-content set includes the Pocket Remote debugging article, a pixel wall observation, two linked pathfinding notes and the 2026 project recap through 30 December. Unavailable activity counts remain untracked. Only released project archive entries count toward the shipped total. The résumé was rendered and checked as a single A4 page. It still needs owner review before publication.

### Test evidence

| Check | Observed result |
| --- | --- |
| Clean install | Node 24.15.0, `npm ci` in an isolated source copy, both TypeScript projects passed, 17 unit tests passed |
| Integration | 48 of 48 Playwright tests passed together in Chrome with local Wrangler and D1. Two browser sessions tested pairing, moderation, pixels and private feedback. |
| New interactions | All seven numbered links, lamp, keyboard and tap sequence, retro, badges, companion dismissal, terminal, 20-second game, card physics, idle opt-in, lights prank, reduced motion, Escape and data clearing passed. |
| Browser coverage | Chromium 159, Firefox 162 and WebKit 27.2 each passed 12 routes at six viewport sizes, including 360, 390, 768 and 1440 px widths, landscape and history navigation. |
| Accessibility | No serious or critical axe results on the 14 primary preview routes or the 32 production-candidate pages. Keyboard and touch workflows passed. Eight routes reflowed at 640 CSS pixels and device scale 2, equivalent to a 1280 px viewport at 200%. Physical assistive technology and native browser zoom still need manual review. |
| Outages | Simulated 429 responses, unavailable verification, dropped delivery, blocked storage and missing WebGL. The hiring path and PDF remained reachable. The community UI kept the draft and avoided a false success. |
| Packaging | Both offline builds passed internal links, anchors, canonical metadata, robots, RSS, excluded samples and deck parity checks. Production generated a sitemap. Staging used noindex. Both Worker dry runs bundled successfully at 6.83 KiB compressed. |
| Recovery | The normal staging build served Hire with 200. A deliberately incomplete local asset set returned 404. Restoring the intact build returned 200. A synthetic pending record survived the change and was then removed and checked. |

An earlier shortcut test raced page initialization. It now waits for the destination’s keyboard controls, then checks the dialog. Three isolated runs and the full suite passed. One Windows worker exited during the clean-copy moderation test. The other 47 tests in that run passed. The interrupted case passed on a separate rerun in that copy and in the final 48-test run. The temporary clean installation was used only for verification.

### Mobile performance

Lighthouse used its mobile profile against the local production candidate. Each score is the median of three runs. These are lab measurements. Field performance needs real visits.

| Route | Scores | Median | Transfer | Median LCP |
| --- | --- | ---: | ---: | ---: |
| Home | 99, 99, 99 | 99 | 134,448 bytes | 1.86 s |
| Hire | 99, 100, 100 | 100 | 96,287 bytes | 1.71 s |
| Portfolio case study | 99, 99, 99 | 99 | 103,929 bytes | 1.83 s |

Initial compressed homepage JavaScript measured 10,434 bytes. Both the 75 KiB script budget and 800 KiB transfer budget passed. The room illustration is present only on its own route.

## Repeat locally

Use a clean checkout with the lockfile. Chrome was available on this Windows machine. The Playwright Chromium download provides a fallback elsewhere.

```powershell
npm ci
npx playwright install chromium firefox webkit
npm run check
npm test
npm run e2e
npm run check:launch
npm run check:browsers
npm run check:accessibility -- --candidate
npm run check:performance
npm run check:rollback
npx wrangler deploy --dry-run --config .wrangler/rc/staging/offline.jsonc --outdir .wrangler/rc/staging/bundle
npx wrangler deploy --dry-run --config .wrangler/rc/production/offline.jsonc --outdir .wrangler/rc/production/bundle
```

`npm start` serves the local preview on [localhost:8787](http://localhost:8787/). In a second terminal, `npm run check:accessibility` scans the primary preview pages. The public test widget needs network access when a visitor initiates a write or creates a pairing. Automated API scenarios use isolated test verification. Day 6 separately exercised Cloudflare’s live test widget with local D1.

## Before any public release

1. Obtain approval for public staging, the résumé, contact details, writing, recap and any personal content. Keep sample records local.
2. Verify the intended free account and limits. Configure distinct HTTPS origins, D1 bindings, rate limit namespaces and Turnstile widgets. The real configuration files and secrets are absent here. The build guards were exercised against fixtures. Actual production settings remain unverified.
3. Use the [release runbook](../README.md#launch-and-rollback) for authorized staging. Recheck migrations, live verification, moderation and recovery against the correct target. Pair a real phone over mobile data with a laptop on another network. Verify expiry and disconnect.
4. Record the approved revision, exact deployment URL, Worker version, migration list, device results and last compatible version before promoting the candidate. Do not deploy the reserved `.invalid` rehearsal artifacts.
