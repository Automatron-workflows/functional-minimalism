# What changes when a model draws the entire screen?

[Open the freeform demo](https://automatron-workflows.github.io/functional-minimalism/demo/). The model writes the entire document, including its illustration, type, layout, CSS and controls. The surrounding viewer is shared. It never inserts styling, facts, controls or replacement artwork into a result.

**Before** is the original task with a neutral request for a self-contained responsive HTML document. **First pass** adds a written brief of essentials, a primary verb and a visual direction. The brief is human-authored from the task. It supplies no layout choices, components or reference implementation. Each call starts with a fresh conversation. Both sides use the identical user message. **Revision** adds specific review feedback to the brief and asks the same model to regenerate the document. Revisions include human art direction. They are a separate intervention.

Use the information button for the original prompts, feedback, unedited responses and detected issues. Use the pass selector to inspect all Qwen3 4B attempts. [Open the first-pass comparison](https://automatron-workflows.github.io/functional-minimalism/demo/?product=record&model=qwen3-4b&pass=first). **Systems** opens the earlier component-based studies.

## Evidence from 7 December 2026

Four locally run MLX checkpoints each designed a music player, an eclipse reminder and a train ticket. The published [dataset](../demo/freeform.json) includes checkpoint IDs and revisions, seed 42, temperature 0.35, a 2,400-token budget and completion reasons. The model repositories identify these 4-bit distributions as Apache 2.0. No weights are bundled.

| Checkpoint | Before | First guided pass | Earlier guidance trials | Further revisions |
| --- | ---: | ---: | ---: | ---: |
| Qwen3 4B Instruct 2507 | 3 | 3 | 0 | 5 |
| Qwen3 1.7B | 3 | 3 | 6 | 0 |
| Granite 3.3 2B Instruct | 3 | 3 | 6 | 0 |
| Qwen3.5 0.8B | 3 | 3 | 6 | 0 |

All 47 replies are preserved, including 13 that reached the token limit. Some terminate inside CSS. The first three smaller checkpoints tested the existing rules and a revision with explicit checks for artwork and scale. Both produced errors on every tested screen. Qwen3 4B was added after the pilots. It uses a repetition penalty of 1.08 over 64 tokens on both sides. The others use no penalty. Compare within each pair. This is a single seed per task, with no claim of cross-model ranking or statistical reliability.

### Rendered review

Each reply was rendered at 320 × 460, 390 × 620 and 1280 × 760 in Chrome, for 141 captures. The following counts are viewport cases across the same 12 tasks. The last row uses only the recorded revisions available for that task.

| Condition | Cases missing a checked fact or action | Repetition or extra controls | No automated finding |
| --- | ---: | ---: | ---: |
| Before | 27 / 36 | 18 / 36 | 0 / 36 |
| First guided pass | 15 / 36 | 15 / 36 | 6 / 36 |
| Selected guided attempt | 15 / 36 | 15 / 36 | 10 / 36 |

On first opening a task the viewer uses the findings for 320px through 360px browser width, 390px through 840px, then 1280px. A pinned pass takes precedence. An incomplete generation costs 100, each missing fact or action 10, text collisions or possible occlusion 6, horizontal overflow 4 and other findings 1. Lowest cost wins, with the latest attempt breaking a tie. Before is fixed. These are explicit editorial priorities, not a beauty score. A pass switch reloads the original document. The selected recording stays stable during resizing.

The second player revision creates a stronger graphic on desktop. It overflows on a phone, where the earlier revision is more complete but has weak time contrast. The eclipse’s second revision obscures text. The first revision preserves the controls but overflows at narrow widths. A rail revision lost the date. The original guided ticket retains a repeated coach and seat. Some smaller outputs lose artwork or invent controls. No model consistently solved every task.

Text checks approximate visibility. They can miss illegible contrast, absent artwork, incorrect relationships and semantic duplicates. A blind comparison lets a person judge two static results. It uses local storage only. Model scripts, external resources and form submission are blocked. HTML extraction strips fences and active content equally on both sides. Raw replies remain available. A static preview cannot validate the behavior of a working music player or ticket system.

## Reproduction and reuse

Generate a brief for your own single-action HTML study with `node bin/functional-minimalism.mjs freeform examples/freeform.json`. Edit the facts, action and character in a copy of the example, then append the resulting text to your normal system message. Keep both the task and the model settings fixed. Use the regular project workflow for production controls, required states and accessibility review.

For local inference, set `PYTHON` to an Apple silicon environment with MLX LM 0.32.2. Download the pinned model with its tokenizer and chat template. Put its Hugging Face metadata, including `id` and `sha`, next to the model directory as `<directory>.json`. The runner records that metadata. Verify the downloaded weight digest separately. The original runs checked all four weight files against the repository SHA-256 values.

- Run `npm run trials:freeform -- /path/to/checkpoint trials.jsonl before brief`. Set `REPETITION_PENALTY=1.08` for the 4B checkpoint. The optional pilot pass names are `initial` and `after`. In these logs `brief` always means the first guided pass.
- For revisions use `RENDER_REVIEW=feedback.json` with the `repair` pass. The file maps task IDs to arrays of observations. The original observations are in each repair row’s `findings`.
- Combine logs in generation order with `node scripts/pack-freeform.mjs recordings.json trials.jsonl revisions.jsonl`. Run `npm run audit:freeform -- recordings.json --save-checks` with Chrome and Playwright available. Set `PLAYWRIGHT_PATH` if needed. This writes findings alongside the replies and saves screenshots under `artifacts/freeform`. The report preserves failures.
- `npm test` checks the paired inputs, rendering path, raw evidence and selection behavior. `npm run test:browser` exercises the demo. No inference is required to view or test the recordings.
