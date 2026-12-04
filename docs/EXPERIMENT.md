# One useful experiment

Build the same small task with and without the harness. Use the same model/version, task requirements, design-system source, viewport sizes and acceptance checks. Use fresh sessions and alternate run order. Keep the harness brief and workflow context in its usage totals.

Start with the invoice example: show recipient, amount, destination and due date; require explicit confirmation; make errors recoverable. Use simulated money in both conditions.

Stop only when the same functional checks pass and a reviewer accepts the result. Record:

| Measure | Record |
| --- | --- |
| Time | Elapsed minutes from first prompt to accepted result |
| Usage | Provider-reported input, output and cached token counts |
| Rework | Number of corrective prompts and their reasons |
| Task completion | Confirmation, error recovery, narrow layout and keyboard results |
| Review | Blind comparison of clarity, hierarchy and fit to the supplied system |

Repeat across the discovery and project examples. Preserve raw outputs and failed runs. Report the sample size and model settings. A single attractive screenshot is not evidence of a general saving.

`npm run measure:context` compares the UTF-8 size of full and compact generated briefs. It is a deterministic context-size check only; it does not estimate model tokens or measure model quality, time, cost, or first-pass success.

The [prompt lab](LAB.md) is a quick demonstration, not this experiment. It runs two provider calls per model and renders the result, but it does not run a coding agent, a repair loop, equal acceptance checks or a controlled sample. Use it to see the intended difference and to choose prompts; use this experiment to make claims.

## Reproduce the offline release evaluation

Run `npm run evaluate` with no credentials. It checks the installed local system, approval boundary, full and compact briefs for Studio and Atelier, different task densities, copy findings and isolation of custom prompts. Run `npm test` for memory scope and the four historical recording fixtures. The archived experiment labels v0 and v1 refer to November prompt variants and predate the 1.0 software release.

For future provider evaluation, compare a plain task, a pack-only brief and the full harness with the same fixtures. Counterbalance the order and keep every raw attempt. Record failures, manual corrections and provider usage separately. For human review, hide the condition and model. Ask a participant to identify the object, take the main action, explain its consequence and recover from an error. Record first actions, hesitation and task completion independently of visual preference. Do not infer these results from the offline checks.
