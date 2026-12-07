# What did the model add?

In the [demo](https://automatron-workflows.github.io/functional-minimalism/demo/), try the same task on **Before** and **After**. Open **Free composition** to see the original guided reply before subtraction, change the run, or inspect the controlled alternative.

## 7 December 2026

Three local 4-bit models composed a kitchen timer (Minute), a chair configurator (Still) and a cabin booking preview (Havn). Each model ran each task with three seeds in three conditions. All 81 replies finished. The [recordings](../demo/experiment.json) preserve every response, finish reason and checkpoint revision.

| Model | Standard drafts needing edits / 9 | Guided drafts needing edits / 9 | Redundant text blocks, standard → guided |
| --- | ---: | ---: | ---: |
| Qwen3 1.7B | 8 | 3 | 24 → 9 |
| Llama 3.2 1B | 9 | 9 | 20 → 23 |
| Qwen2.5 Coder 1.5B | 2 | 1 | 2 → 1 |
| Total | 19 | 13 | 46 → 33 |

The extra instruction helped unevenly. Llama added more copy. The guided renderer removed 33 optional text blocks and three enclosing cards. It retained each model's position, proportion, alignment, size, spacing and reading order. A removed heading here repeats an existing product name. A heading needed to navigate a long document should stay.

At 320 × 430, 15 standard drafts put the primary action below the frame. All 27 edited compositions and all 27 controlled layouts kept it in view across six widths on the test Mac. The standard results remain visible. Scrolling alone does not establish that a design is poor.

## What the experiment isolates

- **Standard** and **Free composition** use identical components and a constrained JSON vocabulary. The model chooses eleven layout and presentation values separately. Free adds guidance, followed by deterministic subtraction. **Before subtraction** shows the same guided reply without edits. Standard is an independent generation, so switching Before to After may also change layout.
- **Controlled** limits the model to three complete compositions. The system supplies typography ranges, responsive behavior, factual data, AI-generated photographs and interactive controls in every condition. The timer runs in the page. Neither review can place an order or book a room.
- **Blind test** randomly selects a model and run for the current product, preferring pairs with different markup. A and B have randomized order. Compare clarity, hierarchy and brand fit, or choose Equal. Save replaces the previous vote for the same pair on this device. Undo restores it. No vote changes the design rules.
- This is a small constrained experiment with three local checkpoints, two from the same family. It cannot establish general aesthetic preference, performance on arbitrary HTML, or accessibility. The earlier [open HTML studies](PRODUCT-STUDIES.md) and [Atelier audit](MODEL-AUDIT.md) remain separate.

## Reuse the check

Define what the person must be able to do in each state. Bind each region to the facts or tasks it serves in application code. Let the model arrange the approved content. Keep the bindings outside the model response.

```js
const ready = {
  required: ['size', 'total', 'review'],
  regions: [
    {id: 'width', kind: 'essential', serves: ['size']},
    {id: 'intro', kind: 'optional', serves: ['size']},
    {id: 'cost', kind: 'essential', serves: ['total']},
    {id: 'next', kind: 'protected', serves: ['review']}
  ]
}
const result = reduceSurface(ready.regions, ready.required)
```

Import `reduceSurface` from the core module. Stop on `fail` and restore missing requirements. Render the IDs in `keep` in the intended reading order. The example drops only `intro`. Essential and protected regions always remain, including required repetition, recovery, safety information or accessible instructions. Optional regions compete in declared order. Use those that cover outstanding requirements and discard any that become redundant.

For rendered enforcement, add `regionsByState: {ready}` to an existing contract's `surface` alongside features and controls. Mark each visible region with its unique `data-region` ID. The browser capture and audit check missing, duplicate and unplanned markers for opted-in states. An unmarked addition can escape detection. Review the actual screen, verify the bindings and exercise each state. Keep new brand decisions provisional until approved.

## Reproduce

Run `npm test` and `npm run audit:experiment` with Chrome. The audit exercises all 81 recordings at 320, 390, 760, 761, 1024 and 1440 pixels, including both choices, price changes, review and return, or timer adjustment, countdown and reset. It writes `artifacts/experiment-audit.json`. Standard reach failures are reported separately. Other failures block publication.

For fresh runs use Apple silicon, Python with `mlx-lm==0.32.2` and the three recorded model snapshots in folders named for their repository basenames. Run `npm run trials:experiment -- /path/to/weights`. Set `PYTHON` to select the interpreter. The runner uses seeds 11, 37 and 83, rotates condition order, disables thinking and samples at temperature 0.75. Verify the weight revisions locally. The script writes new timestamped artifacts without overwriting the demo. Inspect those files before replacing the recordings. Hardware and runtime differences can change samples.
