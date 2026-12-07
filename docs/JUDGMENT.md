# Visual judgment preview

Use the comparison to answer one question. Would you keep this change?

The gallery shows actual model replies, including failures. **Before** is an independent generation with the same user brief, checkpoint, seed and sampling settings. **After** shows the selected guided draft, or an unapproved example for diagnosis when none passed. Select a direction or revision to inspect a different attempt. The information panel contains the prompts and original replies. The renderer isolates generated markup and blocks scripts and external resources. The product UI comes from the model.

A held recording is available for study only. The live two-request experiment and earlier recordings do not receive a new approval by association. See [the measured pilot](benchmark-v3.json).

## Applying the standard

Start with the person's decision, the object they need to recognize and the consequence of acting. Preserve the best feature of a strong existing design. A visually quieter screen that obscures a date, outcome or control is a failure. Give the brand room to differ through form, rhythm, typography and material. An empty screen earns no credit.

Use the package's judgment entry point for strict delivery. Supply the following to `runJudgment`.

- `contract` includes the project, goal, viewport widths and state names. Supply the brand and any explicitly accepted, scoped preferences and references.
- `generate(direction)` creates an independent draft for each of three directions. `inspect(draft)` returns the candidate, model identifier, functional result, defects and frames. Each frame includes width, state and a local image data URL. Verify all required content, actions, keyboard and touch behavior, recovery and responsive states in the host.
- `original` uses the same evidence format. Only mark it approved when a prior judgment applies to that exact screen. An unverified baseline cannot be delivered as a fallback.
- `reviewer` provides an independent id and review callback. Use the vision entry point's `visionReviewer` for a compatible chat completions endpoint. An alias can conceal a shared model, so confirm reviewer independence at configuration time.
- `repair` receives the draft, observed defects, strengths to keep and attempt number. Each direction gets at most three revisions. An optional `rescue` from another generator is reported separately.

Both anonymous presentation orders must favor the proposed design. Each review must give it at least 4 out of 5 for clarity, hierarchy, composition, restraint, character and function, with no critical issue or regression. Identical images, missing evidence, malformed scores or reviewer outages cannot approve a change. A retained original requires previous approval and fresh functional checks. A hold supplies no deliverable.

Existing `verifyDesign` hosts can opt in through `visual: {generator, reviewer, originalApproved}` and return frames in render evidence. The legacy path alone cannot establish visual approval.

## Local experiment

Use Node 20+, Python with mlx-lm on Apple silicon and Playwright with Chrome. Set PYTHON and PLAYWRIGHT_PATH for nondefault installations. Use a local checkpoint directory named for its repository basename, with adjacent metadata at the same path plus .json containing the Hugging Face id and sha. Generation and repair verify the pinned weight files against [the manifest](../examples/benchmark-models.json). Use a fresh evidence directory when changing the brief or generator.

```sh
npm run trials:v3 -- "$MODEL" artifacts/v3 record,eclipse,rail 42
npm run review:v3 -- artifacts/v3
npm run repair:v3 -- "$MODEL" artifacts/v3 record,eclipse,rail 42
npm run review:v3 -- artifacts/v3 --gallery
npm run report:v3 -- artifacts/v3
```

Omit the task and seed filters during generation to run all eight tasks at all three seeds. Repeat for each checkpoint. Repair one seed at a time. The benchmark revises the guided attempt with the fewest findings and stops on a plateau, a clean result or three revisions. The gallery uses the three shared tasks at seed 42. Retain the other raw batches and local screenshots with the experiment. Do not commit private evidence.

Set VISION_ENDPOINT to the full chat completions URL and VISION_MODEL to the reviewer identifier. VISION_KEY is optional. Local review is the default boundary. Remote use requires HTTPS and an explicit --share-screenshots flag. Sharing sends the task, brand, accepted context and images to that endpoint. Never send confidential content without permission. An offline run can verify behavior and layout, but cannot approve aesthetics. Use --refresh to rerender cached checks after changing the evaluator.

## Personal taste and release evidence

**Calibrate** offers 24 blind comparisons in the demo. View both, then choose A, B, Equal or Neither. A separate optional choice records an explicit preference for the matching product. Review, export or remove choices under **My choices**. Design studies offer 120 authored examples across 12 categories using a treatment per category and a written counterexample. Selecting a reference shares its principle with matching live requests. These examples have no automatic approval. Nothing is trained or synchronized.

Keep hotel and project trials out of personal calibration. After independent review, run the following commands to produce a separate local blind test, then export its human responses and check the release.

```sh
npm run report:v3 -- artifacts/v3 --blind
open artifacts/v3/blind.html
npm run report:v3 -- artifacts/v3 ratings.json --require-pass
```

The gate requires 240 matched trials, no unsafe selection, at least 70% approved guided coverage excluding rescue, at least 24 distinct held-out pairs and 24 decisive judgments, 80% guided preference among decisive votes and 85% agreement with both reviewer orders. Report ties and neither separately. Human exports require trusted collection. The software cannot authenticate a human observer from a JSON file.

Do not train on unlicensed screenshots or implicit clicks. Revisit training after collecting at least 1,000 distinct, explicitly labeled, consented comparisons with rights to the underlying examples. Reserve unseen tasks and brands for evaluation. No threshold establishes universal taste or accessibility certification.
