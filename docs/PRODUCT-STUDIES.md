# How little can the product ask someone to read?

7 December 2026 · [Open the comparison](https://automatron-workflows.github.io/functional-minimalism/demo/)

Three local checkpoints each received three new product briefs. The first pass included the visual direction and the existing minimalism rules. The second asked the same model to choose a composition from the product’s own system. Each system supplies the artwork, copy, values and native controls. The reference uses an authored choice from the same components. A matching reference is possible.

| Product | What got in the way in a draft | What the working version protects |
| --- | --- | --- |
| [Passage](https://automatron-workflows.github.io/functional-minimalism/demo/?product=journal) | Qwen3 repeated Read story and omitted Scotland and Ada Moss. Llama printed design instructions. | The cover carries the title, location, byline, reading time and one way into a fictional excerpt. Readers can return. |
| [Forma](https://automatron-workflows.github.io/functional-minimalism/demo/?product=light) | Qwen2.5 Coder drew an unlabelled indicator. Its brightness values appeared only in markup. | A simulated lamp changes with a labelled switch and three explicit levels. Switching it off retains the selected level. |
| [Index](https://automatron-workflows.github.io/functional-minimalism/demo/?product=tasks) | Qwen3 repeated 8 Dec three times and dropped June and 9 Dec. Llama exposed planning headings. | Four rows preserve task, owner and date together. Each task can be completed and reopened in place. |

## What the comparison measures

At 320, 390, 680, 681, 880 and 1280 CSS pixels, each of the nine draft screens triggered at least one exact-text, overflow or planning-copy check. Sixteen of the 54 draft views overflowed horizontally. The nine model-selected screens passed all 54 checks at those widths. All 24 available compositions also passed separately at all six widths. The audit includes interaction and recovery checks for the rendered components. A string match can miss a valid paraphrase or count unrelated text.

The difference combines a bounded choice set, authored artwork, reliable data binding and working native controls. Freeform HTML had no external assets or scripts and was asked to avoid SVG. The comparison cannot isolate model taste, establish human preference or predict other tasks. The systems are synthetic. Each has a different purpose, palette, type and component vocabulary.

## Failed attempts and recovery

The [recordings](../demo/studies.json) include model repositories, revisions, raw draft strings and layout replies. Local MLX used 4-bit weights, greedy sampling, seed 42, thinking off and a 4,000-token limit. An early Qwen3 journal experiment ran out of tokens. The shared draft prompt then requested compact HTML. Five of nine drafts finished on that pass.

- Llama’s three drafts and Qwen2.5 Coder’s lighting draft hit the limit. Shorter exploratory prompts also failed on Llama’s journal and light. A repetition penalty of 1.15 over 64 tokens recovered the Llama journal and light. An inline-style request with that penalty recovered Qwen2.5 Coder’s light.
- Llama’s task draft still ran out of tokens. **Before** shows the last partial output, labelled incomplete. Its content outline and the original task still informed layout selection.
- Llama returned a nested choice for the journal and exceeded the limit on the light selection. The local runner constrained decoding to valid JSON alternatives for these cases and for the incomplete task draft. At each branch the model chose the highest-scoring allowed token. The recorded journal reply includes the rejected alternative. No default selection substitutes for a failed model response.

## Reproduce and adapt

Run `npm run audit:studies` with Chrome installed. The per-view results go to `artifacts/study-audit.json`. For fresh local generation, follow the [MLX setup](MODEL-AUDIT.md) and run `npm run trials:studies -- /path/to/models`. Optional model and product arguments narrow the run, for example `llama-3.2-1b tasks`. The runner writes a new folder under `artifacts` and preserves incomplete attempts. It never replaces published runs. Hosted trial providers have their own decoding policies and may report an invalid layout without retrying.

For another system, define the choices that its components actually support. `buildLayoutMessages` accepts the task, style, named choices and a content outline. `parseLayoutChoices` validates the reply before rendering. `layoutCandidates` enumerates up to 64 alternatives for runtimes that support constrained generation. Bind the selected variants to the application’s existing components. Keep task data, state, permissions and recovery in application code. Keep any brand-specific rules in that project’s pack.

The portable review checks the rendered screen. `collectSnapshot` captures visible text and independent sections. `auditSnapshot` fails on exposed planning instructions and duplicated text sections. Annotated product content, verification facts, list rows, forms and feedback receive separate treatment. Similar wording alone remains advisory. Remove the unnecessary section, then repeat the task at narrow and wide widths. Restore anything whose removal made the task harder.
