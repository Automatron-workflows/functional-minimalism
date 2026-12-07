# The delivery decision

A short prompt can still produce a cluttered screen. Keep the task definition, allowed actions and acceptance checks in the host application. Give the model the brief and the approved visual system. Review free and controlled compositions against the same evidence.

## What ships

New setups install the browser collector and review functions under `.design-harness/src/` alongside the screen contract. The three starter contracts include `restraint.actions`. Projects already using the original schema can adopt this field one screen at a time. Existing projects need the current collector and core together when enabling the new review.

```json
{
  "restraint": {
    "actions": {
      "ready": ["choose-size", "review"],
      "confirmation": ["back", "confirm"],
      "loading": [],
      "error": ["retry"]
    }
  }
}
```

Match the state names to the actual contract. Each list describes required visible control families, including recovery. Variants with different available actions need separate states. A row can use `toggle:42` against `toggle:*`. The original action lists permit repeated instances. For strict one-per-ID checks use `restraint.instances`, enabled in new setups. An empty object allows one control per concrete ID. For a group, list the required distinct names per state, for example `{"ready":{"filter":["Open","Done"]}}`. For a list use `{"ready":{"toggle":"rows"}}` and place a unique `data-item-id` on the row or control. Localize approved names with the product. Mark the primary control itself. A hidden input styled as a checkbox or radio needs a visible label. Use `data-control` or `data-action` on controls, `data-primary` on the main action and `data-object` on the primary object. Form names are a fallback. Capture the task surface, including any modal that belongs to it.

Use `surface.regionsByState` for application-defined fact coverage and subtraction. Mark required verification facts and protect consequential content, status, errors and recovery. Preserve an approved brand element where it has a specific job. Do not assign fake purposes to exempt clutter.

The strict check blocks unplanned or missing controls, extra navigation, selected unbound statistics, a missing ready-state object, competing primary actions, matching visual emphasis on sibling buttons, directly nested frames, repeated explanatory sections, some equivalent choice prompts and self-evident click instructions. It also checks the existing essential facts, clipping and overflow. The contract may explicitly allow a number of navigation groups or nested frames via `navigation` and `nested`, or an `introduction` boolean. Each exception requires a task-specific `reason`. Only the project owner or host controls the contract.

## Use with any model

```js
import {verifyDesign} from './.design-harness/src/core.mjs'

const result = await verifyDesign({
  pack, contract, memory,
  compose: brief => model.compose(brief),
  render: candidate => host.renderAllStates(candidate, contract),
  exercise: (candidate, width) => host.testTaskAndRecovery(candidate, width),
  repair: feedback => model.revise(feedback)
})
if (result.status === 'pass') await host.presentForVisualReview(result.candidate)
else await host.reportFailures(result.history)
```

The model and host in this example are integration callbacks. Render the actual candidate in isolation. For each state and width call `collectSnapshot(root, {screen: contract.id, state})` from the installed browser module. Return `{schema:'design-harness.evidence/1', snapshots}`. For CLI audits include the pinned pack digest as well. Test the outcome, keyboard path, focus, cancellation and recovery at each width. Return literal `true` on success or a useful failure description. The adapter performs no provider call on its own. Supplying a repair callback authorizes up to three additional attempts. Each attempt needs fresh evidence. Keep failure history private because it may contain user content.

## What still needs a person

The collector uses browser geometry, semantic elements and a small English vocabulary. It cannot detect every paraphrase, fabricated number, unmarked feature, inaccessible custom widget or distracting decoration. Inspect the real screen with long values, reduced motion and the selected design system. Compare the object, hierarchy, rhythm and effort with an approved reference. A successful automated result is eligible for visual review.

The demo's arbitrary HTML path is a static preview. An inert template rejects known structural defects without executing generated code. The preview cannot prove interaction, computed styles or completion. The seven predefined examples have separate browser exercises. Their standard drafts and unedited outputs remain available as evidence.

## Inspiration

Start with approved project references. When permitted, a designer may consult a public Dribbble or Awwwards project for one relevant principle, such as scale or rhythm. Record the creator, source URL, observation and intended scope privately. Rebuild with the project's own components and licensed assets. A gallery listing grants no project approval. Keep suggestions provisional until accepted. There is no automatic scraping, asset import or preference learning.
