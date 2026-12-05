# Invoice review across four models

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

## Changes to the next generation

The portable brief asks the model to merge regions that perform the same job. The invoice preset checks the draft against the fixture, passes concrete repair suggestions and supplies the responsive CSS from the study. It leaves the model to compose the markup. The document retains the accounting total so the user can verify the proposed charge. Other tasks keep their own visual language.

Run `npm run audit:models` for the per-viewport report in `artifacts/model-audit.json`. A count of zero means no matching text. Matches can include prose, so two mentions of an action do not prove there are two buttons. A null position means no visible control with that exact label was found. The report flags a broken reference while preserving historical failures as evidence. Browser fonts can affect positions.

The four recordings remain unchanged. The free OpenCode endpoint returned HTTP 429 for HY4 Flash, DeepSeek V4.1 Flash and MiMo V2.6 Flash. The revised prompt was tested against saved drafts, with no fresh generations or participant study. These results establish specific defects and demonstrate a possible repair. They cannot establish that a model will adopt it.
