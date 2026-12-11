# Functional Minimalism verification · 11 December 2026

The [11 December reference pilot](REFERENCE-PILOT.md) records eight fresh Before and After comparisons across rail, music, furniture and astronomy. The local demo includes the first direction, revisions, reference studies and blind voting.

[Visual judgment preview](JUDGMENT.md) · Compare actual model outputs, inspect three guided directions and rate anonymous pairs. Only independently reviewed improvements qualify for strict delivery. [Pilot evidence](benchmark-v3.json).

[Earlier model review](SELF-REVIEW.md) · The previous study covered six models. Fresh runs on three models cover a record player, eclipse reminder and rail ticket. Each trial keeps the original HTML and every revision. A working original wins ties in product review.

[Earlier freeform HTML study](FREEFORM.md) · Four open models generated 47 full documents. All 12 matched pairs, failed attempts and five model revisions are available for inspection. The renderer adds no product components.

[Earlier component comparisons](PAIRED.md) across seven products. Design instructions alone changed 19 of 63 pairs. With product-specific layout constraints, 25 of 27 additional runs differed from baseline. The demo keeps ties visible.

The earlier [paired experiment](SUBTRACTION.md) adds 81 fresh replies and a fourth condition with 27 more. Across 828 rendered cases, 15 standard drafts and 10 guided drafts needed scrolling at 320 pixels. Default, edited, controlled and reference screens passed. Real keyboard input passed in all 828 cases. [Rendered review](RENDERED-REVIEW.md) now checks repeated action identities and transparent controls in new setups.

## 7 December product studies

The [new product comparison](PRODUCT-STUDIES.md) covers nine model selections and all 24 available layouts across six widths. It records draft failures, recovery settings and the incomplete Llama task draft. The public lab and offline preview use the same renderers. The journal is an excerpt, the light is simulated and the task list resets on reload.

## Earlier local invoice trials

The [cross-model audit](MODEL-AUDIT.md) records fresh MLX outputs and the limits of the comparison. Chrome checked all 32 compositions at eight widths with both invoices. The audit measures visible text, amount size and overflow, action position and touch height. Generated markup stays in script-disabled, isolated frames. The authored study and trusted component viewer can receive same-origin keyboard listeners.

## Earlier archive review

[Rendered model audit](MODEL-AUDIT.md) covers the four recorded pairs and a separate design reference. The study was exercised with touch, keyboard, opening and closing the payment review, Escape from within the iframe, focus return and offline use. Generated frames retain opaque sandbox origins. Only the bundled, script-disabled study allows a same-origin keyboard listener.

## Release 1.0 checks

- Local tests cover 74 cases including 13 offline evaluation cases. The source check covers both packs and nine gallery components. The browser suite exercises 31 workshop assertions at 390 and 1440px and 24 demo assertions at 320, 390, 768, 1024, 1440 and 1920px. Discovery, invoice and project evidence passed.
- A separate Chrome pass exercised four model choices, three recorded states, the overview, full-size dialog, Escape and focus return, setup, About and connection dialogs at all six widths. The raw before and after condition objects match commit `4f65db1` for every recording.
- [Desktop](release/desktop.png) and [mobile](release/mobile.png) captures show the default stage. The first 320px pass left only 288px for the invoice. Removing the smallest viewport gutters restored the action and its right margin. The shell was also checked with reduced motion, keyboard switching and 2× CSS zoom.
- With network access disabled in Chrome, the standalone preview opened its embedded workshop and gallery. The downloaded archive was extracted and the invoice starter passed `doctor`. A simulated connector produced two successful pairs, one failure and a cancellation. Completed results opened at full size with synchronized switching, touch input at 390px and keyboard focus return at 1440px. No paid provider call was made.
- Follow-up review found blank overview thumbnails during loading, a missing selection for Reviewed and an overly short stage at 1366 × 768. The overview now preloads both raw captures per model and retains an HTML fallback. The revised stage is 576px high at that viewport. After stays selected alongside the review indicator.
- Chrome recovery exercises blocked the index, one recording and the preview images separately. Retry, partial results and opening the underlying HTML worked. Eight text samples from the comparison shell measured between 6.89:1 and 16.49:1. These checks exclude model-authored markup.
- The interactive workshop now distinguishes the paying account from the recipient in both review and confirmation. Film availability appears once above the gallery. A browser pass at 320, 390 and 1366px exercised the simulated payment, task checkbox and screen brief. Both brief download paths produced identical files with the installed component paths. A screen-specific decision appeared only in the selected screen.
- The original November benchmark looked for 4421 under the destination heading. That number identifies the paying account. New invoice fixtures distinguish it from the recipient. Historical scores do not establish destination visibility.
- The pre-merge review used no paid generation. No new model study, human comprehension study or assistive technology certification was performed. A responsive frame preserves the recorded source, including its own layout defects. Automated copy findings need human interpretation.

## Reviewed outputs · 28 November 2026

- The accepted results now live in a labelled `review` object. The provenance line says **model output + scoped review**, each card says **reviewed**, and the viewer says **With harness + review** with the review date.
- Corrections: Beam's body is wrapped in the `.page` shell its own CSS defined, and its VAT/email line is split; Claude's party metadata is 13px so the email stays whole; LongCat's account value is 13px so it stays on one line; Qwen was accepted without a layout change.
- The raw harness pass, measures and screenshot remain untouched in `conditions.after`. `npm run benchmark:lab` still measures that raw pass; the benchmark scores are not based on the review.
- 60 unit/CLI tests pass. `npm run test:browser` passes 26 workshop and 10 prompt-lab assertions at 390px and 1440px. The independent page audit passes 41 checks and the standalone preview 22, including the full-size viewer.
- A mocked OpenRouter run produced four live cards from eight calls; the shared switch changed all four iframes and the provenance changed to Live.

## Comparison update · 27 November 2026

- The landing keeps one shared Before/After control for the four recorded cards. `?view=before` opens the first drafts directly; the control flips every card and its visible state label together.
- The provenance line now names the recording date (18 November 2026), states that the designs are actual model output and names the OpenCode Go gateway. Live runs relabel it **Live · provider · date**. The information control states the one-run limit and that the page is not a benchmark, usability study or accessibility audit.
- Hidden screenshots use `visibility: hidden`, not only opacity, so assistive technology reads the visible state rather than both images. The card titles are `h3` under the comparison `h2`.
- Each recorded card is a button. It opens the stored HTML at 1280 by 800 in a sandboxed modal with its own Before/After switch, kept in sync with the page. Escape and the close control return focus to the card.
- The mobile setup dialog scrolls instead of clipping its final note; the 320px header and prompt remain within the viewport.
- The accepted results are stored in a labelled `review` object: Beam's page shell and VAT/email split, Claude's 13px party metadata, LongCat's 13px account line, and Qwen accepted unchanged. Raw `conditions.after` HTML, measures and screenshots remain untouched; the benchmark still measures the raw pass.
- The meta description no longer calls all four models free. Claude Haiku 5.5 is a frontier reference; Beam and LongCat 2.5 are free; Qwen 3.8 Flash is an open model.
- 60 unit/CLI tests pass. Static build and source checks pass. `npm run test:browser` passes 26 workshop assertions and 10 prompt-lab assertions at actual 390px and 1440px widths, with zero browser failures.
- The landing was inspected at 1440×1000, 390×844 and 320×800 in both states. The mobile prompt shows the full prefilled text, the switch and header remain readable, and the standalone preview still embeds the recorded runs. The full-size viewer was inspected at 1440 and 390 in both states.

## Prompt-lab update · 18 November 2026

- 59 unit/CLI tests pass, including prompt construction, provider wire formats, HTML extraction/sanitization, content-only outlines, the Atelier pack, the approved gallery, the craft heuristic, the local free-connector route and the public Worker health/auth boundary.
- Static build and source checks pass. `npm run test:browser` passes 26 workshop assertions and 5 prompt-lab assertions at actual 390px and 1440px widths, with zero browser exceptions. Lab evidence is stored in `artifacts/browser-results.json`.
- The recorded set contains four actual v1 model runs: Beam (free), LongCat 2.5 (free), Qwen 3.8 Flash (open model) and Claude Haiku 5.5 (frontier reference). The page shows all four as equal cards. Each run stores the first-draft HTML, the Atelier harness-pass HTML, rendered measurements at 1280px and 390px, and two screenshots.
- The v1 harness pass uses the Atelier pack, the real compact brief from `composeBrief`, invoice task guidance, the explicit visual system, the invoice fixture and a content-only outline of the first draft. The first draft has no harness context.
- The approved component gallery in `gallery/templates.json` is validated by the tests and rendered at `/gallery/`. The live pass includes it. A first LongCat 2.5 gallery pass was rejected because it duplicated the hero amount. A second pass with tightened rules fixed the duplication (136 words, amount repeated twice, page shell applied) but scored 92.7 against 96.3 for the v1 reference, so it was not promoted. The four-card page has no approved default. A full gallery benchmark is pending.
- `npm run benchmark:lab` measured four models at 1280 and 390px. The v1 after pass averaged 96.2/100 against 77.7 for v0, with 4/4 models improving on the transparent craft heuristic. This is not a beauty model or a human study.
- The local free connector was exercised with a real Beam generation through the local server: no browser key, two calls, approved gallery 1.0.0, 99 visible words in the harness result, 228 -> 99. The token stayed in the Node process. The public Worker was not deployed; anonymous keyless generation on GitHub Pages requires the host to deploy `worker/` and set `demo/lab-config.json`. No real OpenAI, Anthropic or OpenRouter key was used in automated verification.
- The recorded page and live flow are a demonstration. The craft benchmark is a transparent heuristic, not a usability study, full audit or coding-agent repair loop.

## Foundation update · 15 November 2026

- 37 unit/CLI tests pass, including all 13 adapter declaration matchers, UI selection, selective context, manifest preservation, config drift, symlink refusal and surface-policy failures.
- Static build and source checks pass. New source adds no npm/runtime dependency.
- Preinstalled Chromium/Playwright ran 25 workshop assertions at actual 390px and 1440px, with zero browser exceptions. Invoice confirmation preserves supplier, amount, destination and consequence. A DOM fixture verifies feature/control collection and excludes a hidden feature. See [captured summary](verification-source-2026-11-15.json).
- The React adapters provide declared-stack context. Real consuming applications for every library/version have not been compiled or browser-certified. The appliance is a planning contract, not a running fourth demo.
- No model/token benchmark or participant usability study has been run. Publication/access restrictions from the 14 November record below remain unresolved.

## Prior release evidence · 14 November 2026

## Verified source

- 28 unit and CLI integration tests pass. Static build and source checks pass: ten mapped components, three contracts, zero findings.
- Chromium in GitHub Actions: **26 browser assertions pass at actual 390px and 1440px viewports**, including all three flows and every contracted state. Browser exceptions: zero. The dialog focus regression has a source-level test and was also checked through the live invoice flow.
- A new regression proves native modal dialogs escape ancestor clipping, while genuinely clipped controls inside a modal still fail. The collector now follows the browser's top-layer behavior.
- Additional browser interaction checks pass at both sizes: Why and modal focus restoration, setup selectors and generated commands, clipboard-denied fallback, actual source ZIP download, embedded workshop open/close, portable brief download, and accepted screen-memory isolation.
- Reduced-motion preference prevents autoplay. Landing and workshop screenshots were inspected on mobile and desktop. The mobile transport no longer covers the example, and Try the harness appears in the hero.
- Starter export tests match the CLI-installed START_HERE.md for discovery, invoice and project, with scoped decisions and installed component paths.
- Source archive extraction, setup and doctor are checked independently of the presentation.

These are automated browser checks of the source served over HTTP. They are not a human usability study.

## Deployment and access

- Public source: https://github.com/Automatron-workflows/functional-minimalism
- Public demo: https://automatron-workflows.github.io/functional-minimalism/
- Pages returns HTTP 200 anonymously and redirects to the runnable `/demo/` landing page.
- The [latest main workflow](https://github.com/Automatron-workflows/functional-minimalism/actions/runs/43698444174) passes both build and deploy jobs. The required PR workflow passes 26 browser assertions at each actual viewport, 390px and 1440px.
- The prior [failed workflow](https://github.com/Automatron-workflows/functional-minimalism/actions/runs/43431360772) correctly rejected a 500px browser window mislabeled as 390px; that runner was fixed rather than weakened.

## Reproduction and remaining checks

```sh
npm test
npm run build
npm run check
npm run test:browser
```

The dependency-free browser runner requires an installed, permitted Chrome.

Open dist/Functional_Minimalism_Preview.html for the complete offline demo. Open dist/Functional_Minimalism_Workshop.html for the standalone workshop.

Remaining evidence limits: no human usability study, assistive-technology review, or paired model comparison has been run. Time and token savings remain unmeasured. Live Figma import and an Alps source pack remain unimplemented.

### Design judgment pilot, 7 December

The [pilot report](benchmark-v3.json) covers 20 matched trials, six generating checkpoints, eight products and one seed. The gallery also includes earlier work from four other checkpoints. Every pilot document had at least one recorded finding. Two of ten repairs reduced the finding count, seven had the same count, and one increased it. This is a diagnostic sample with two instruction versions. It cannot establish an improvement in preference.

A separate local Qwen3 VL 8B check of the earlier Qwen3 4B Eclipse recording favored the guided revision in both anonymous orders. A first incomplete reply with a numeric strength was rejected. The subsequent review supplied explicit matching preferences on the two rating objects. The adapter preserves those judgments and rejects conflicting preferences. Resizing a single touch-enabled browser session produced false negatives at 320 and 390 pixels. The actual demo passed at 320, 390 and 1280 pixels. The isolated replay also passed after creating a fresh browser context at each size. The recording initially qualified for visual approval. On 11 December the project owner rejected its centered composition. The demo now marks it Needs review and preserves the earlier assessment. It is outside the fresh pilot and has no human preference rating. Browser emulation does not establish physical-device behavior.

No external screenshot sharing, model training or human votes were used. The full benchmark, blind human preference and agreement requirements are outstanding.
