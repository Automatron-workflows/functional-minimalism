# Comparing invoice screens with Atelier

## 5 December 2026 · Fresh local runs

Three 4-bit checkpoints ran on Apple silicon. Each produced an independent first draft, then two different revisions of that draft. **HTML pass** gives the model the responsive reference styles and asks it to write the page. **After** asks for five layout choices. The application renders approved components with the fictional invoice, including the review and return controls. This makes the latter a test of model selection and renderer quality together. The authored reference remains separate.

| Model | Freeform revision at 320px | Component result |
| --- | --- | --- |
| Qwen3 1.7B | 257px of horizontal overflow. Several details look like actions. | Continuous sheet, destination first |
| Llama 3.2 1B | Four totals, two due dates and two account summaries | Spacious split layout, destination first |
| Qwen2.5 Coder 1.5B | No visible Review payment control | Compact split layout, paying account first |

Chrome found no visible control labelled “Review payment” in any of the three freeform revisions at 320, 390 or 1280px. With components, the bottom of the single review control was at 355, 360 and 543–545px respectively. Atelier measured 337, 342 and 551px. All preserve the accounting total and the amount under review. The due date appears once.

A second fictional invoice tested a longer supplier and €123,420.00. At 1280px the amount originally exceeded its column by 37px. Sizing it to the available column fixed that. All six selected designs fit at the three audit widths. Llama supplied two newline-separated alternatives on this second invoice. The parser checks both against every allowed key and value and uses the first. Invalid or incomplete replies, prose and more than two options fail. No fallback design is attributed to a model.

## Repeat the checks

- `npm run audit:models` replays 63 browser cases, including the reference, November archive and second invoice. Raw failures remain visible in the report.
- `npm run audit:layouts` checks both invoices across the 32 permitted layouts at 320, 390, 540, 541, 940, 941, 1024 and 1280px. It fails on overflow, missing decision facts or an undersized or misplaced review action.
- For fresh generation on Apple silicon, install `mlx-lm==0.32.2` in an isolated Python environment. Place the three local checkpoint directories under a common folder using the repository basenames and revisions in [trials.json](../demo/trials.json). Set `PYTHON` to that interpreter. Run `npm run trials:local -- /path/to/models` and repeat with `--long` appended for the [second invoice](../demo/fixtures/long-invoice-trial.json), which skips the HTML rewrite. Generation uses the local chat templates, greedy decoding, seed 42, thinking disabled and a 4,000-token cap. Replies go to a new folder under `artifacts`. The runner does not download weights or replace the recordings.

The comparison covers two related tasks and three small models from two families. It cannot establish usability, subjective preference, or performance on other brands. The same validated-choice pattern can use another project's option list with `parseLayoutChoices`. The included renderer is specific to Atelier invoices.

## November archive

5 December 2026 · Recorded HTML from 18 November 2026

The previous brief asked for restraint while the component examples supplied several headers, the same amount in multiple places and a status pill. All four second passes repeated the due date. The largest usability risk was a missing detail or unreachable action hidden behind a visually polished first view.

We rendered each original first draft and harness pass at 320, 390 and 1280 CSS pixels in Chrome, then inspected the resulting screens. The last row is a separate authored example. The numbers show the bottom edge of the Review payment control relative to the top of each document in pixels. They do not measure comprehension.

| Second pass | 320 | 390 | 1280 | Observed issue |
| --- | ---: | ---: | ---: | --- |
| Beam | 542 | 542 | 522 | Three totals. The decision runs flush against the edge. |
| Claude Haiku 5.5 | 874 | 808 | 761 | Four invoice references. At 320px the layout overflows by 43px and the action extends below the 844px viewport. |
| LongCat 2.5 | 596 | 588 | 598 | A banking header, console label and extra simulation footer compete with the invoice. |
| Qwen 3.8 Flash | 397 | 397 | 454 | The supplier is repeated in the document, but the customer address is absent. |
| Atelier study | 337 | 342 | 551 | Single due date, full address, accounting total and proposed charge. No horizontal overflow at these widths. |

### Earlier freeform revision

The portable brief asks the model to merge regions that perform the same job. The invoice preset checks the draft against the fixture, passes concrete repair suggestions and supplies the responsive CSS from the study. It leaves the model to compose the markup. The document retains the accounting total so the user can verify the proposed charge. Other tasks keep their own visual language.

Run `npm run audit:models` for the per-viewport report in `artifacts/model-audit.json`. A count of zero means no matching text. Matches can include prose, so two mentions of an action do not prove there are two buttons. A null position means no visible control with that exact label was found. The report flags a broken reference while preserving historical failures as evidence. Browser fonts can affect positions.

The four recordings remain unchanged. The free OpenCode endpoint returned HTTP 429 for HY4 Flash, DeepSeek V4.1 Flash and MiMo V2.6 Flash. That earlier audit tested saved drafts only. These results establish specific defects and demonstrate a possible repair. They cannot establish that a model will adopt it.
