# Reference pilot · 11 December 2026

The pilot compares eight independently generated product screens using Qwen3 4B and Qwen2.5 Coder 1.5B. Each checkpoint designed a rail ticket, a record player, a stool purchase screen and an eclipse reminder. Open the local demo with the command below, then choose a product and model. The information panel contains each reference, the three directions, each revision and the raw replies. **Calibrate** hides the identities until you rate the pair.

```sh
npm run dev
```

## What the screens show

| Task | What to look for |
| --- | --- |
| Rail | The closest Qwen3 draft groups the cities at the top, then shows the ticket code before **Open code**. The requested reveal has already happened. |
| Music | The supplied sleeve gives the player a recognizable identity. The independent reviewer identified the large Resume control and red border as competing with the artwork. |
| Furniture | A repair fixed horizontal overflow at 320 pixels. The stool photograph reads clearly. The reviewer found that the widely separated name, material, maker and price made the purchase decision harder to scan. |
| Eclipse | The best technically ranked Qwen3 attempts still print 17:48 twice. The illustration and event time retain a centered composition. The 1.5B model also struggled to produce a working reminder. |

## What changed

The earlier pilot produced 90 documents across 20 matched pairs. None reached an independent visual decision. Its generator received an empty reference context and the reviewer saw no relevant examples. The earlier reference browser reused twelve treatments across 120 entries. The reference pilot connects four task-specific, original composition studies to the generator and reviewer. Dribbble, Lovable and the Waka Waka catalogue informed specific decisions about boarding details, furniture photography and type. Each source and its scope appear beside the relevant study. [Earlier report](benchmark-v3.json) · [Study images, principles and sources](../references/pilot/README.md)

Each pair used the same user request, checkpoint, batch seed of 42, sampling settings and image files. Both generators were text-only. They received descriptions and filenames for the identical supplied sleeve and stool photograph. Each model chose its own crop, scale, HTML, typography and native interaction. The guided condition also received the selected composition principle and direction. The independent Qwen3 VL 8B reviewer saw the actual study image and rendered screens in two anonymous orders when a candidate cleared the browser checks. The experiment measures this bundle of guidance and revision. It cannot isolate the effect of one sentence or establish how a vision-capable generator would perform.

The Eclipse reference records the owner’s rejection of the old centered moon, title and detached reminder. The three fresh directions were an edge-cropped observation sheet, a panorama with an observation log, and an off-center eclipse beside a clock reading. The previous visual approval and subsequent human rejection remain visible in the historical recording. A [working authored interpretation](../references/pilot/observation-sheet.html) lets you try the proposed composition with a generated corona plate. This additional reference is outside the experiment and awaits the owner’s judgment.

![The generated Eclipse revision and the authored observation sheet at the same 390-pixel viewport](eclipse-comparison.webp)

## Verification

Chrome captured ready and activated states at 320, 390 and 1280 CSS pixels. The harness inspected visible required information, local product imagery, control size, text contrast and overflow. It exercised the reversible action with Enter and touch. It records a functional or content failure when the action is unavailable or the requested result already appears on the unactivated screen. Typography hierarchy, weak artwork and an extra footer prompt visual inspection. A technical pass makes a screen eligible for visual review. Only a consistent preference in both orders, with all six dimensions clearing the threshold and no regression, can promote a guided screen.

The comparison UI was exercised in Chrome and in the built standalone HTML with networking disabled. Automated votes used isolated browser storage and do not enter human preference counts. The local browser suite used the installed Chrome through Playwright because the platform’s headless DOM-dump command timed out intermittently. Viewport emulation and automated checks do not establish physical-device behavior or measured usability.

Each recorded attempt includes its exact prompts, raw HTML, parent (for a revision), sampling settings, and per-width findings. The gallery also stores the six study and product image digests. The trial ran in batches with a shared random seed. A repeat on different hardware or with a different batch order can produce a different document. Reproduce the counts from the committed recordings without downloading model weights.

```sh
node scripts/benchmark-report.mjs demo/reference-pilot.json
```

Hotel and project handoff are reserved for the held-out human evaluation. The full protocol covers eleven pinned checkpoints, eight tasks and three seeds. The release report counts the eight development pairs against the 264 planned comparisons and keeps pilot calibration separate from held-out preference. [Release criteria](JUDGMENT.md) · [Machine-readable report](reference-pilot.json)
