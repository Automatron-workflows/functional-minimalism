# Prompt lab

The [model comparison](JUDGMENT.md) opens on Eclipse. Choose one of eight products, then a model. Only recorded models appear for each product. The information button reveals both prompts and original replies. When a model has revisions, select First pass to isolate the original brief. Try it sends two independent HTML requests. The three preset tasks use their own written briefs. An edited task gets general freeform guidance.

Open the information panel and choose **Earlier component studies** for the Still chair. Switch **Before** and **After** to see recordings with and without harness instructions. Choose **Run 1** for another seed or for **Prompt only** on Shop, Stay and Timer. Their default **Art direction** also restricts the available layouts. The other products always use **Prompt only**. Open the information button for the actual prompts, raw replies, reference and earlier studies. **Blind test** saves ratings locally. See [the matched comparison](PAIRED.md).

Use `?product=light&layout=all` to see the three lighting designs. Valid product IDs are `shop`, `stay`, `timer`, `journal`, `light`, `tasks` and `invoice`. Existing invoice bookmarks still work. **About** links to the workshop, gallery and November archive (`?series=archive`). Select a card or **Full size** to open the viewer. Escape returns focus.

**Try it** sends the selected task twice independently. The component presets use the same layout vocabulary on both sides and add the harness instructions to the second prompt. Live calls do not enforce the recorded seeds or exclude past layouts. Edited prompts request standalone HTML twice and check the guided preview for redundant controls and copy. The earlier studies retain their own protocols. Invalid replies fail individually. Cancel keeps completed pairs.

## Approved gallery

`gallery/templates.json` is the manually reviewed MIT dataset of components: page shell, brand line, document, hero amount, summary rail, primary action, line items, labels and status. It is rendered at `/gallery/`. The original runs used this gallery. The recorded HTML pass sends one coherent set of responsive styles and a list of potential omissions and repetitions in each draft. It excludes the finished study markup. The gallery is versioned by hand; nothing is trained automatically from an unapproved result.

## Free connector

The page prefers a host-configured free connector over asking every visitor for a key.

- **Local:** `OPENCODE_API_KEY=... npm run dev` starts `/api/lab`; the page detects it and generates without a browser key.
- **Public:** deploy `worker/index.mjs` once with `OPENCODE_TOKEN` as a Cloudflare secret, set `demo/lab-config.json` to the Worker URL, and rebuild. Visitors then need no key.
- **Models:** `longcat-2.5-free`, `beam-free`, `hy4-flash-free` and the open `qwen3.8-flash`. The first three are free; Qwen has a small provider cost.
- **Fallbacks:** no connector -> the recordings remain and BYOK is available; a failed live card reports its own error.

See [the connector guide](PUBLIC-CONNECTOR.md).

## November archive

| Model | Access |
| --- | --- |
| Beam | OpenCode Go, free |
| Claude Haiku 5.5 | OpenCode Go, frontier reference |
| LongCat 2.5 | OpenCode Go, free |
| Qwen 3.8 Flash | OpenCode Go, open model |

The raw first drafts and harness passes are actual model output. A single run is not a usability study. The accepted review is a labelled human correction, not another model call.

## Review corrections

The accepted `review` object adds only these corrections to the harness pass:

- **Beam:** wrapped the existing body content in the `.page` shell the model already defined but never applied; split the VAT and email line so the separator does not dangle.
- **Claude Haiku 5.5:** reduced the party metadata to 13px so the supplier email stays whole.
- **LongCat 2.5:** set the long account value to 13px so the account number stays on one line.
- **Qwen 3.8 Flash:** accepted without a layout change.

The reviewed HTML, measurements at 1280 and 390, screenshot and notes are stored in each run's `review` object. The raw pass is untouched in `conditions.after`. The benchmark below measures the raw pass, not the review.

## Benchmark

The four recorded runs are archived for a reproducible craft comparison:

```sh
npm run benchmark:lab
```

It writes `docs/BENCHMARK.md` and `docs/benchmark.json`. The v1 after pass averaged 96.2/100 against 77.7 for v0, with 4 of 4 models improving. The score is a transparent heuristic, not a beauty model, and the benchmark is not part of the demo page.

The gallery was tried in two later passes. The first duplicated the hero amount and was rejected. The tightened second pass fixed the duplication but scored lower than v1, so it was not promoted. Evidence is in `docs/benchmark/v2-longcat-gallery/` and `docs/benchmark/v3-longcat-gallery/`.

## Reproduce the recorded runs

```sh
OPENCODE_API_KEY=... npm run generate:runs -- --presets invoice --force
```

Useful flags: `--models`, `--presets`, `--force`, `--remeasure`, `--before <file>`, `--after <file>`. The script writes `demo/runs/`, and `npm run build` copies it into `dist/`.

## Limits

The lab does not run a coding agent, a repair loop, the full CLI audit or a controlled experiment. It does not authenticate model responses or certify accessibility. Use [the experiment](EXPERIMENT.md) and the CLI evidence checks for acceptance work.
