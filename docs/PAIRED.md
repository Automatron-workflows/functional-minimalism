# Does the harness change the design?

[Open the comparison](https://automatron-workflows.github.io/functional-minimalism/demo/). Choose **Run 1** to change recordings. The information button reveals both prompts, exact replies and a separate authored reference. **Blind test** randomizes A and B. It stores ratings only on this device and allows ties and undo.

## What changed on 7 December 2026

The [recordings](../demo/pairs.json) contain 63 pairs from three 4-bit models, seven products and seeds 11, 37 and 83. Each seed has a different emphasis shared by both sides. Runs use MLX LM 0.32.2 at temperature 0.75 with the random seed reset and a fresh conversation for each call. Neither side sees the other’s reply.

**Prompt only** holds the model, system message, user task, design system, assets, allowed fields, field order and renderer constant. Before has no harness guidance. After appends the subtraction, design process and visual judgment instructions. Both use the same constrained decoder. The model selects the composition. The application owns typography, artwork, facts, controls and behavior. These trials isolate guidance within a component system. They cannot measure how much unsolicited copy a model writes in unrestricted HTML.

| Model | Changed | Identical |
| --- | ---: | ---: |
| Qwen3 1.7B | 6 | 15 |
| Llama 3.2 1B | 8 | 13 |
| Qwen2.5 Coder 1.5B | 5 | 16 |
| Total | 19 | 44 |

Identical means byte-identical rendered HTML. Unequal markup can still look similar. Every Journal and Invoice pair tied. [Lighting](https://automatron-workflows.github.io/functional-minimalism/demo/?product=light&mode=prompt&seed=11&model=qwen3-1.7b) shows a changed choice. [Shop](https://automatron-workflows.github.io/functional-minimalism/demo/?product=shop&mode=prompt&seed=11&model=qwen3-1.7b) shows a tie.

**Art direction** is the default for Shop, Stay and Timer. It reuses each independent baseline and adds 27 fresh After replies. The project sets an ordered shortlist, moves the allowed values to the end of the prompt and excludes layouts already sampled for this model and product. A final choice can be forced. Each batch covered three distinct arrangements by construction. Two of 27 results matched the corresponding baseline. No response was redrawn or selected for looking better. The other four products use Prompt only.

## Visual review

At desktop size the inset chair keeps the entire silhouette visible. The wide image gives the width and price a horizontal reading order. The forest scene can carry the booking controls against a shaded edge. On the timer the face and start key already establish the hierarchy. A separate backing plate adds little on a phone. Narrow compositions often converge, especially when controls need the full width. We kept the shared controls and corrected a clipped dial shadow on both sides.

These observations are editorial judgments. A changed layout is not a win. Neither the automated checks nor an individual blind rating establish user preference. The [earlier subtraction study](SUBTRACTION.md) tests optional clutter under different conditions.

## Reproduce

Use the pinned repositories and revisions listed in the recording. Place each checkpoint under its repository basename in a local weights directory. Set `PYTHON` to an interpreter with MLX LM 0.32.2 on Apple silicon. Run `npm run trials:paired -- /path/to/weights` and `npm run trials:directions -- /path/to/weights`. Both save raw logs under `artifacts`. The published file combines the first command’s pairs.json with the second command’s explore.json array under `explore`. An initial [Llama exploration batch](evidence/rejected-exploration.jsonl) used a literal backslash-n before the schema. Validation rejected it. All three published batches use a newline.

Run `npm test` to verify the prompts, replies, renderer and history. `npm run audit:experiment` checks the earlier study and all 81 new Shop, Stay and Timer samples at six widths. With Playwright and Chrome installed, run `npm run audit:keyboard -- --pairs` for those same 486 keyboard paths. `npm run audit:studies` and `npm run audit:layouts` exercise the other systems’ full choice sets.
