# Visual judgment preview

Use the comparison to answer one question. Would you keep this change?

The gallery shows actual model replies, including failures. **Before** is an independent generation with the same user brief, checkpoint, seed and sampling settings. **After** shows the selected guided draft, or an unapproved example for diagnosis when none passed. Open the information panel to select a direction or revision. When neither version qualifies, Needs review is shown. The original opens first unless only the guided version cleared all available technical checks. Each attempt includes its actual prompts and original reply. The renderer isolates generated markup and blocks scripts and external resources. The product UI comes from the model.

A held recording is available for study only. The live two-request experiment uses a single guided direction. It gets no automatic approval. Earlier recordings need their own independent recheck. See the [reference pilot results](REFERENCE-PILOT.md) and [earlier measurements](benchmark-v3.json).

## Applying the standard

Start with the person's decision, the object they need to recognize and the consequence of acting. Preserve the best feature of a strong existing design. A visually quieter screen that obscures a date, outcome or control is a failure. Give the brand room to differ through form, rhythm, typography and material. An empty screen earns no credit.

Use the package's judgment entry point for strict delivery. Supply the following to `runJudgment`.

- `contract` includes the project, goal, viewport widths and state names. Supply the brand and any explicitly accepted, scoped preferences and references.
- `generate(direction)` creates an independent draft for each of three directions. Its second argument supplies the intent, scoped context and prior attempts to avoid repeating. `inspect(draft)` returns the candidate, model identifier, functional result, defects and frames. Each frame includes width, state and a local image data URL. Verify all required content, actions, keyboard and touch behavior, recovery and responsive states in the host.
- `original` uses the same evidence format. Only mark it approved when a prior judgment applies to that exact screen. An unverified baseline cannot be delivered as a fallback.
- `reviewer` provides an independent id and review callback. An approval requires at least one higher score in each order. Use the vision entry point's `visionReviewer` for a compatible chat completions endpoint. An alias can conceal a shared model, so confirm reviewer independence at configuration time.
- `repair` receives the draft, observed defects, strengths to keep and attempt number. Each direction gets at most three revisions. Repeated drafts or a plateau in measured quality stop refinement early. An optional `rescue` from another generator is reported separately.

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

Omit the task and seed filters during generation to run all eight tasks at all three seeds. Repeat for each checkpoint. Repair one seed at a time. The pilot preserves earlier instructions alongside the current version. The current version separates the document from its disclosure in the writing brief. It keeps the baseline and user request fixed. The report refuses to certify a mixed-version pilot. Run a full release experiment into a new directory after choosing a version.

The benchmark prioritizes actionable visual feedback on a working draft, then the guided attempt with the fewest remaining findings. A technical pass goes to independent review. A repeated defect can receive one focused edit with the measured element and viewport. Each pair gets at most three revisions. The gallery includes all eight tasks at seed 42. Each product offers only the checkpoints with real, matched recordings. Retain the other raw batches and local screenshots with the experiment. Do not commit private evidence.

Set VISION_ENDPOINT to the full chat completions URL and VISION_MODEL to the reviewer identifier. VISION_KEY is optional. Local review is the default boundary. Remote use requires HTTPS and an explicit --share-screenshots flag. Sharing sends the task, brand, accepted context and images to that endpoint. Never send confidential content without permission. An offline run can verify behavior and layout, but cannot approve aesthetics. Use --refresh to rerender cached checks after changing the evaluator.

## Local vision review

Set VISION_MLX to a pinned local vision checkpoint directory and install mlx-vlm in the Python environment. This option takes precedence over the connected endpoint. Each order uses a fresh local process. Only embedded images are accepted. Checkpoint validation runs before inference. A second model name for the same weights is unsuitable as an independent judge.

To inspect an earlier recording in isolation, run the following command. It rerenders the original and selected revision at all three widths, tests the disclosure, and saves local evidence under the ignored artifacts directory. Without a reviewer configured this only collects evidence. Earlier rechecks stay outside the release report. To include a completed two-order review in the gallery, run `node scripts/attach-judgment.mjs eclipse qwen3-4b`. The importer checks the HTML and screenshot digests and reproduces the decision before attaching it. Pass the original review directory and a later interaction audit directory as the third and fourth arguments to include any subsequent functional veto.

```sh
VISION_MLX="$REVIEWER" node scripts/review-recording.mjs eclipse qwen3-4b
```

## Personal taste and release evidence

**Calibrate** offers eight blind comparisons in the reference pilot. The earlier recording series has a separate calibration deck. View both, then choose A, B, Equal or Neither. A separate optional choice records an explicit preference for the matching product. Review, export or remove choices under **My choices**. Design studies offer 120 authored examples across 12 categories using a treatment per category and a written counterexample. Selecting a reference shares its principle with matching live requests. These examples have no automatic approval. Nothing is trained or synchronized.

The calibration deck excludes hotel and project trials. After independent review, run the following commands to produce a separate local blind test, then export its human responses and check the release.

```sh
npm run report:v3 -- artifacts/v3 --blind
open artifacts/v3/blind.html
npm run report:v3 -- artifacts/v3 ratings.json --require-pass
```

The gate requires a single instruction version across the full matrix (264 matched trials with the eleven pinned checkpoints), no unsafe selection, at least 70% approved guided coverage excluding rescue, at least 24 distinct held-out pairs and 24 decisive judgments, 80% guided preference among decisive votes and 85% agreement with both reviewer orders. Report ties and neither separately. Human exports require trusted collection. The software cannot authenticate a human observer from a JSON file.

Do not train on unlicensed screenshots or implicit clicks. Revisit training after collecting at least 1,000 distinct, explicitly labeled, consented comparisons with rights to the underlying examples. Reserve unseen tasks and brands for evaluation. No threshold establishes universal taste or accessibility certification.

## Reference pilot

Recipe 4 compares the same user request, checkpoint, batch seed, sampling settings and supplied product imagery in both conditions. Inspect the first direction and later revisions in the information panel. Open the reference there to inspect the original composition study and its research sources. Calibrate presents all eight pilot pairs, including unsuccessful outcomes. These local judgments belong to development. Hotel and project handoff remain reserved for release evaluation.

The four [reference studies](../references/pilot/README.md) include a written principle for text models and a local image for vision models. The new benchmark keeps typography and composition observations in the recording. A missing required fact, missing supplied image or broken interaction still blocks delivery. Each eligible design faces an independent visual assessment at three widths and two states.

Hosts can import `scopedPilotReferences` and `loadPilotMedia` from the package’s `/references` export for the fictional demo. A consuming project supplies its own approved `{scope, brand, principle, image}` objects with `approved: true` in the pack’s source references or the visual host options. Use the project ID for scope and the pack ID for brand. An optional screen ID limits a reference to that task and gives it priority within the three available reference slots. The compact and full briefs include matching principles. The compose and repair callbacks in visual mode receive matching image context, as does the reviewer. String references in existing packs continue to identify local files.

The live lab passes bundled images to compatible models when the provider advertises image input, and to its documented GPT-5.4 mini and nano targets. Other connections use the written direction and offline image filenames. Provider payloads have local tests. The recorded pilot made no hosted generation calls. [Claude model capabilities](https://platform.claude.com/docs/en/api/models/list) · [Claude image messages](https://platform.claude.com/docs/en/api/http/messages) · [OpenAI image inputs](https://developers.openai.com/api/docs/guides/images-vision?api-mode=chat) · [Mini capabilities](https://developers.openai.com/api/docs/models/gpt-5.4-mini) · [Nano capabilities](https://developers.openai.com/api/docs/models/gpt-5.4-nano)

For a repeatable visual decision, first run the browser checks with `--refresh` and no reviewer. Then configure the independent reviewer and use `--from-captures`. This checks the saved PNGs against the hashes from the browser pass before grading those exact images. Refresh after changing a draft, asset or evaluator.

Use a new evidence directory and run both pilot checkpoints on `rail,record,shop,eclipse` at seed 42. Run the existing repair and independent review commands against that directory. Use `--pilot-gallery` on the final review to rebuild the pilot recordings. Earlier recordings retain their original prompts and verdicts.
