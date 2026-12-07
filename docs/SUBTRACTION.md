# What did the model add?

Open the [earlier demo](https://automatron-workflows.github.io/functional-minimalism/demo/?series=previous&product=shop) and switch between Draft and Revision. The default revision lets the model arrange the essentials. Open **Free composition** to change the recording or compare other approaches. The information button opens an independent authored reference.

## 7 December 2026 · paired rerun

We reran all 81 combinations of three 4-bit checkpoints, three tasks, three seeds and three conditions. All 27 standard and 27 controlled results matched their [earlier replies](evidence/first-compositions.json) exactly. The revised guidance changed 21 of the 27 guided replies. It barely changed the amount of unnecessary copy.

| Model | Standard text blocks | Earlier guided | Revised guided | Revised drafts needing edits / 9 |
| --- | ---: | ---: | ---: | ---: |
| Qwen3 1.7B | 24 | 9 | 9 | 3 |
| Llama 3.2 1B | 20 | 23 | 21 | 9 |
| Qwen2.5 Coder 1.5B | 2 | 1 | 1 | 1 |
| Total | 46 | 33 | 31 | 13 |

A block here means a redundant heading, subtitle or instruction from a predefined vocabulary. The revised guided responses also selected two unnecessary enclosing cards and four instances of competing emphasis. The previous guided responses selected three cards and no competing emphasis. Both rounds required edits in 13 of 27 guided drafts. The standard condition needed edits in 19 of 27.

## A fourth condition

We generated another 27 responses. The host already supplies the product name, state, controls and action for these tasks. It withheld optional text, enclosing cards and competing emphasis before generation. The model could independently arrange position, share, alignment, title scale, spacing, reading order and divider. All 27 returned valid compositions with no subsequent edits. The shared vocabulary prevents the excluded additions by construction. This does not establish that a model learned restraint.

The 27 replies contained 14 distinct combinations. Qwen3 repeated one layout across all nine trials. Llama produced eight and Qwen2.5 Coder six, with overlap across models. The products retain different typography, materials and behavior. See the [108 raw responses and exact prompts](../demo/experiment.json).

| View | What changes |
| --- | --- |
| Before | Standard prompt, eleven presentation choices |
| Free composition | Separate run with seven open layout choices, the default After |
| Guided draft | Revised prompt with all eleven choices |
| After subtraction | Same guided reply with redundant elements removed |
| Controlled layout | The model selects one of three complete presets |
| Reference | Authored example independent of the model |

The application supplies the same facts, responsive rules, AI-generated photography and working controls within each product. The timer runs locally. Neither review can place an order or reserve a cabin. Blind comparisons randomize standard and free designs, preferring pairs with different markup. Votes remain on this device and use a separate key from the previous experiment. They never change a rule automatically.

## Rendered evidence

We checked 138 screens at six widths. This covers 108 model replies, 27 additional renderings after subtraction and three independent references. At 320 × 430, 15 standard drafts and 10 unedited guided drafts required scrolling to reach the main action. These remain available for comparison. Every default, edited, controlled and reference rendering passed the functional layout checks. The keyboard run passed all 828 cases, including raw drafts. These are repeated checks of a small constrained vocabulary on three local models, two from one family. They establish neither aesthetic preference nor general reliability on unrestricted HTML.

## Bound a composition before asking a model

```js
const scope = compositionScope({
  alignment: ['start', 'center'],
  frame: ['none', 'rule', 'card'],
  introduction: ['omit', 'show']
}, {
  frame: ['none', 'rule'],
  introduction: ['omit']
})
const reply = await model.compose(scope.fields)
const plan = scope.bind(reply)
```

Import `compositionScope` from the core module. In this example only alignment and frame reach the provider. The application binds the introduction. Reject missing, additional and out-of-range properties, even from a provider without constrained generation. Select allowed values per task and state. Preserve required instructions and approved brand elements. When no choices remain, bind `'{}'` locally. Run [rendered review](RENDERED-REVIEW.md) on the result.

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

Run `npm test` and `npm run audit:experiment` with Chrome. Widths are 320, 390, 760, 761, 1024 and 1440 pixels. The audit writes `artifacts/experiment-audit.json`. Only reach findings on unedited drafts are advisory. For actual keyboard input, run `npm run audit:keyboard` with Playwright available locally or set `PLAYWRIGHT_PATH` to its installed module directory. This optional release check uses Chrome, saves `artifacts/keyboard.json` and requires no application dependency.

For inference, use Apple silicon, Python with `mlx-lm==0.32.2` and the three recorded snapshots in folders named for their repository basenames. Verify the recorded revisions before running. Set `PYTHON` to the interpreter. Run `npm run trials:experiment -- /path/to/weights` and then `npm run trials:experiment -- /path/to/weights --scoped`. Seeds are 11, 37 and 83, with thinking disabled and temperature 0.75. The first command rotates the three conditions. The fourth condition runs separately. Both save new timestamped artifacts without overwriting the demo. For a reviewed replacement use the first file, append the second file's prompts to `prompts` and store its runs as `scoped`. Hardware and runtime differences may change samples.
