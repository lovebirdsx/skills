# Storyboard

The storyboard is the map list you approve before any SVG is drawn. It is the cheap place to change the plan. A bad storyboard produces a poster; a good one produces an atlas.

## Layers

| Level | Question | Shows | Nodes | Count |
| --- | --- | --- | --- | --- |
| L0 | What is this system, and where does it end? | boundary, actor, external systems, core output | 5 to 7 | exactly 1 |
| L1 | What are the main parts, and how does work move? | modules, primary flow, secondary paths | 6 to 8 | exactly 1 |
| L2 | How does this one mechanism work? | one mechanism per map | 5 to 9 | 1 to 6 |

- Default: 5 maps, L0 + L1 + 3 L2.
- Small scope: 3 maps, L0 + L1 + 1 L2.
- Large scope: split the scope, not the budget. Never more than 8 maps.

## The map list

```markdown
| # | Level | Question | Type | Nodes | Sources |
| --- | --- | --- | --- | --- | --- |
| 1 | L0 | What is this system, and where does it end? | system-context | 6 | S1 S2 S3 |
| 2 | L1 | What are the main parts, and how does work move? | skeleton | 7 | S4 S5 S6 |
| 3 | L2 | How does a request become a result? | sequence | 6 | S7 S8 |
| 4 | L2 | How does state change? | state | 5 | S9 S10 |
| 5 | L2 | How does a change reach production? | layers | 5 | S11 S12 |
```

Rules:

- The question column is the title of the map. It must be answerable by a drawing, not by an essay.
- The type column is one of the six templates: `system-context`, `skeleton`, `sequence`, `state`, `layers`, `zoom`.
- The nodes column is the target count. If it exceeds the layer budget, split the map.
- The sources column lists the rows that support the map. A map with no sources is a guess.
- Mix types when the mechanisms differ. Do not make every map a box-and-arrow flow.

## Match the layout to the question

The layout follows the question, not the file the evidence came from.

| Question shape | Layout | What it must show |
| --- | --- | --- |
| What is this system, and where does it end? | `system-context` | actor, boundary, external systems, output |
| What are the parts, and how does work move? | `skeleton` | modules on one spine, primary and secondary paths |
| Who calls whom, in what order? | `sequence` | lifelines and ordered messages |
| What does X reject, allow, or require? | `sequence` or `state` with rule labels | the actual cases, on the flow or state they decide |
| What states exist, and what moves between them? | `state` | states and labeled transitions |
| What are the stages, and how does data move? | `layers` | bands and the arrow through them |
| What is inside this one part? | `zoom` | the parent frame and its internal parts |

Rules:

- A question about rules needs the rules drawn. A bare call-order sequence with a callout number does not answer "what does it reject?".
- Put each rule label next to the message or state it decides. If the README order and the visual order disagree, renumber the callouts so the numbers follow the eye.
- A flow with two passes gets two pass labels in the drawing, for example `第一趟` and `第二趟`, or `Pass 1` and `Pass 2`. A dashed return arrow alone reads as one pass.
- When a map zooms a step shown in another map, name the step in the parent map too, for example `npm run version` includes the sync. The reader should not have to guess how the maps connect.
- If the answer is only in the README, the layout is wrong or the map is unnecessary.

## Choosing L2 mechanisms

Use the wrong-change test:

> Would a new maintainer change the wrong file, or hold the wrong model, without this map?

If yes, the mechanism earns a map. If no, cut it.

Good L2 candidates:

- request or command lifecycle
- state model and transitions
- extension point or plugin seam
- data pipeline and transformations
- build and release path
- error, retry, or recovery path
- concurrency or scheduling

Bad L2 candidates:

- a file-by-file tour
- a framework recap the docs already cover
- a diagram of every configuration key
- a mechanism the reader will never touch
- a second view of the same flow at a different zoom

## Cut rules

Cut or merge a map when:

- It repeats another map at a different zoom without adding a new answer.
- It explains a file, not a concept.
- It has no code entry the reader would open.
- It needs more than 9 nodes.
- Removing it does not change the reader's answer to the five questions in [READING-CODE.md](READING-CODE.md).

## Not covered

Write this before drawing, not after.

- List 3 to 6 things the atlas deliberately leaves out.
- Give each a code entry the reader can open.
- Include the obvious omissions: tests, CI details, deployment configuration, error copy, generated code, third-party internals.
- An empty list means the atlas is pretending to be complete.

## Approval gate

Show the user the map list and `Not covered` together. Ask one question: "Approve this map list, or cut a map?"

Wait for the answer. If the user cuts a map, remove it from the list and from `Not covered` if it was listed there. If the user adds a map, check the budget before accepting.

Do not draw until the list is approved.

## Worked example

Scope: "how a skill is registered and shipped in this repo."

| # | Level | Question | Type | Nodes | Sources |
| --- | --- | --- | --- | --- | --- |
| 1 | L0 | What moves a skill edit to a shipped plugin? | system-context | 6 | S1 S2 S3 |
| 2 | L1 | Which files and jobs carry a skill from edit to release? | skeleton | 7 | S4 S5 S6 |
| 3 | L2 | What does the frontmatter check reject? | sequence | 6 | S7 S8 S9 |
| 4 | L2 | How does the plugin version stay in sync? | layers | 5 | S10 S11 |
| 5 | L2 | What happens when a changeset reaches main? | sequence | 4 lifelines | S12 S13 |

Why these five:

- L0 answers "what is the system and where does it end?"
- L1 is the spine.
- L2 covers the three places a new contributor gets stuck: frontmatter, version sync, release.
- Map 3 draws the rejection rules as labels on the check flow, because the question is what the check rejects, not the order of calls.

## Done when

- The list has 3 to 8 maps.
- Every map has a level, question, type, node target, and source IDs.
- Every L2 map passes the wrong-change test.
- `Not covered` has 3 to 6 items with code entries.
- The user approved the list.
