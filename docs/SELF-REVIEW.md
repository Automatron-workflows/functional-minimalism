# Reviewing independent model designs

Open the [model comparison](https://automatron-workflows.github.io/functional-minimalism/demo/). Choose a product and model. Before is the unguided response. After is a real guided response, including unsuccessful attempts. Use First pass to isolate the written brief. Open the information button for the exact instructions, model revision, checks and original reply. Blind test hides the labels until you rate the two screens. A tie is a valid result.

The picker has six checkpoints. Qwen3 4B, SmolLM3 3B and Qwen2.5 Coder 1.5B have new recordings. Granite 3.3 2B, Qwen3 1.7B and Qwen3.5 0.8B retain their [earlier protocol](FREEFORM.md). Compare within a pair. The archived trials used a different temperature, token limit and interaction contract. The previous Qwen3 4B results remain under Previous recordings.

## Findings on 7 December 2026

The nine fresh pairs yielded 47 documents including retries, or 141 initial viewport checks. No unguided or first guided attempt cleared every check. The automated loop resolved the Qwen3 eclipse and ticket. The visually directed record edit cleared the remaining contrast flag. Three of nine selected guided documents passed all automated checks. All three came from Qwen3 4B.

The eclipse has the strongest visual hierarchy. The record still compresses the metadata into one line. The ticket recovers the brand colors but keeps the times too close in emphasis to the seat details. SmolLM3 and Qwen2.5 Coder frequently hid facts, omitted working actions or produced placeholders. Their six comparisons remain unresolved. These are single trials and include editorial intervention. They cannot establish a model ranking or a preference win rate.

## What changed

All three new models drew a record player, an eclipse reminder and a rail ticket. The model owns the entire HTML document, including artwork and CSS. The harness supplies no shared components, screenshot, layout choices or finished reference. The neutral request on both sides requires a local, reversible disclosure. It simulates playback, a reminder or a ticket code. It never contacts an external service.

Each pair uses one checkpoint, the same user message, greedy decoding, seed 42, a repetition penalty of 1.1 over 64 tokens and a limit of 1,400 generated tokens. Only the system instructions differ. Replies are preserved before extraction. Both views use the same script removal, content policy and isolated frame. A broken or incomplete response stays in the evidence.

The review renders each response at 320 × 460, 390 × 620 and 1280 × 760. It checks task facts, competing controls, repeated text, overflow, overlap, some contrast failures, type scale and the presence of substantial artwork where requested. It presses Enter on the disclosure, checks the outcome, then closes it. A screenshot digest detects exact visual ties across all three initial states. Different pixels alone establish no improvement.

Up to three new attempts can receive render findings. A focused edit can return the model's own near-complete design and ask it to fix a remaining contrast issue or unnecessary footer. It returns a complete new document. No edit is applied to the original recording. The gallery uses one version across widths. A repair cannot introduce a new functional fault at any width. Fixing a functional fault takes priority over editorial flags for flat type or an extra footer. A remaining flag still requires review. Unresolved designs stay visible for diagnosis. A clean result still needs visual judgment.

Two Qwen3 recordings include a separate Visual edit. After inspecting the rendering, the reviewer specified a contrast correction for the record and a stronger visual identity for the rail ticket. The model received its own refinement and that written critique. The model produced the full replacement HTML. Select First pass for the unassisted prompt comparison or Refinement for the last automated edit.

The prompt evolved during testing. Qwen2.5 Coder's first repair used the original list format. Subsequent repairs separated display type from secondary details. The initial eclipse review mistook two layers of artwork for nested panels. We corrected that check, added a check for unrequested footers and rechecked the Qwen3 attempts. The recordings retain the actual prompts, even where a new run would now stop sooner.

## Run another checkpoint

Use an Apple Silicon machine with Python 3.12, MLX LM 0.32.2, Chrome and Playwright. Point `PYTHON` at the interpreter and `PLAYWRIGHT_PATH` at the installed package if it is outside the project. Put a pinned local checkpoint in its own directory and its Hugging Face metadata in a sibling JSON file with the same name plus `.json`. The metadata must contain `id` and `sha`. Check the model license, hashes and chat template before running.

```sh
npm run trials:review -- /path/to/Model-4bit
```

To request a separately identified editorial pass on an existing refinement, add `--critique=notes.json`. The file maps task IDs to arrays of review comments. Send only comments you intend the model to receive.

Each step saves the original batch, screenshots and a cumulative `.review.json` beside the model. Use a new directory for a new run. Use `--inspect` to render existing batches without generating. The optional collector `node scripts/collect-reviews.mjs <review-files...>` rebuilds the demo recording. Set `VISUAL_DECISIONS` to the path of a JSON object mapping checkpoint ID to task ID to editorial reason to show a clean visual edit by default. Otherwise the automatic selection stands. Inspect the results before publishing. Run `npm run audit:review -- --all` to replay the saved checks without inference. The browser's Try it action sends two independent calls. It does not run the local multi-round Chrome review.

## Use in a product

Pass the existing design as `original` to `verifyDesign`. Both designs must undergo the same state, width and interaction checks. The optional `judge` receives the contract, brand, rendered evidence and baseline. Return a decision of `accept`, `keep`, `tie` or `revise` and a concrete `reason`. A repair receives this review. If a valid original exists, a tie, absent judge or exhausted repair budget keeps it. An invalid original cannot be returned as a fallback. For a new design without a judge, a pass covers the configured automated checks only.

Judge the screens without their labels. Identify the object and next action at phone size. Check that the working state, recovery and most distinctive feature survived. Reject a change that merely removes words, increases empty space or makes every brand look alike. The automated checks cannot certify beauty, semantic accuracy, accessibility or real-world usability. Gradients, overlap and perceived contrast require visual inspection.
