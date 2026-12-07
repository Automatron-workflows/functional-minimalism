# Functional Minimalism workflow · functional minimalism

Apply this workflow to UI work. Keep planning and implementation commentary out of the product interface.

Use functional minimalism: reduce interpretation and repeated explanation while preserving the information needed to act. Read `references/functional-minimalism.md` for the Dieter Rams reference and practical review criteria.

Judge the rendered composition at thumbnail size, then at the narrowest supported width. Can you point to the object first and the action next? Compare their scale, grouping and negative space against the approved reference. Keep a strong solution. When exploring alternatives, hold facts and behavior fixed and try a different relationship between object and action. A new tint alone is the same layout. Reject any variant that makes the task harder. Never combine all the alternatives into one screen.

Use external portfolios such as Dribbble or Awwwards only when project permissions allow. Record the source and the principle privately. Keep assets, copy and identity within the project’s rights and approved design system.

Read the adjacent `DESIGN_RULES.md` when installed in `.design-harness/`; in the harness source, read the root `DESIGN_RULES.md`. It contains Matthias's accepted visual-first guidance. For explanatory demos, also read `references/hardwire.md`. Keep Hardwire's exact colors, layout, and pacing scoped to that reference.

1. Treat `START_HERE.md` as a snapshot. If it differs from the current contract or accepted decisions, use the current sources and flag the discrepancy. Read the pinned pack and the screen's contract. Reuse actual components and semantic tokens. If a project already has a design system, capture that system rather than importing the reference aesthetic.
2. Read accepted memory decisions matching this project, pack, and screen. Proposed or rejected decisions must not become instructions. Current user direction and task requirements take priority over older taste preferences.
3. Define the person's task, primary object, primary action, visible outcome, essential information, composition, states and mobile/desktop widths. Include the outcome in the screen contract. Use the screen schema in the harness examples. Do not choose cards before understanding the task.
   For new screens, use `references/object-first.md`: justify primary, secondary and omitted features before generating the UI. Declare information required in consequential alternate states with `essentialByState`. A `surface` plan records feature scope and control presentation. For React projects, inspect the existing stack and connect one supported UI adapter; include only that stack's context in the brief. Keep the project's local component mappings authoritative.
4. Build the smallest usable version in the project's own visual language. Test it before adding anything. Keep an addition only when removing it impairs a task, decision, accessibility or recovery. Keep the brief private. Remove repeated explanations together with their wrappers. Check visible labels, keyboard access, focus and reduced motion.
   Before asking a provider for layout choices, filter the fields with `compositionScope`. Fix decisions the task already resolves. Send only `scope.fields`. Bind the returned JSON with `scope.bind` and reject extras. Do not ask for a new feature to fill space. Repeated controls must map to distinct choices or item IDs.
   Use approved components and their supported variants. Validate selections with `parseLayoutChoices`. Keep facts and behavior in the application. Compare the rendered result with the reference using long values at the narrowest width. Repair `visible-brief` and `duplicate-section` findings before delivery.
   For a region plan, use application-owned requirements per state. Run `reduceSurface` before rendering. Restore missing tasks and keep protected regions. Render only retained IDs with `data-region`. Check for extra, duplicate or missing markers against `surface.regionsByState`. Review unmarked content manually.
5. Render the actual implementation. Exercise each required state at each specified width. Mark the primary object with `data-object`, required facts with `data-essential`, optional facts with `data-fact` and explanatory copy with `data-copy="explanation"`. Capture DOM evidence using src/browser.mjs. Check keyboard navigation, contrast, enlarged text, long content, and errors separately. DOM annotations are declarations, not proof of source identity.
6. Run source checks and audit actual captured evidence. Repair concrete failures, then rerun affected checks. Cap repair at three passes and report unresolved findings. Never claim aesthetic quality or usability has been measured solely because checks pass.
   New setups include `.design-harness/src/browser.mjs` and `.design-harness/src/core.mjs`. Use `collectSnapshot` for each state and width. Apply `auditEvidence` before delivery. A host that manages generation can use `verifyDesign` with composition, render, exercise and optional repair callbacks. Only a passing candidate advances to visual review. Do not change the action scope, add exceptions or remove required content to make a failure disappear.
7. Record only explicit accepted corrections as accepted memory. Retain scope, target, reason, and provenance. Keep different brands separate. Never silently replace a user's design files or preferences.

The harness is a workflow and a set of deterministic checks. The host agent performs the design, browser interaction, and repairs. It does not invoke paid models, infer acceptance, or run a hidden autonomous loop.

Use approved project references first. When permitted, study a relevant Dribbble or Awwwards project for one principle such as proportion. Keep a private source URL, creator, scope and observation. Use original or licensed assets and the project's approved visual language. Treat inspiration as provisional.

## Freeform screens

When the task calls for original HTML without shared components, first extract a private list of facts, one primary action and the requested visual character. Preserve the exact verb and every value. Draw requested artwork locally. Use `functional-minimalism freeform essentials.json` for a single-action static study. Keep additional required controls and consequences in the regular screen contract for multi-step products.

Render the actual reply. Check the action label against the task, locate each fact on screen, inspect the artwork and try the narrowest width. A sentence promising an action cannot replace its control. Reject placeholders, invented transactions, clipped or invisible facts and incomplete output. Regenerate from the task with the observed failure. Preserve the original for comparison. Do not silently style the model's reply.

## Strict visual review

When using [visual judgment](../docs/JUDGMENT.md), retain a previously approved original on a tie or regression. Keep unverified work in review. Compare both anonymous orders at every required size and state. Preserve visible strengths during repairs and record the actual defect that prompted each change. Keep any different-model rescue separate from the matched comparison.
