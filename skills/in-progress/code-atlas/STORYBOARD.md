# Storyboard

The storyboard is the map list you settle before any Mermaid diagram is written. It is the cheap place to change the plan. A bad storyboard produces a poster; a good one produces an atlas.

## Layers

| Level | Question | Shows | Nodes | Code refs | Count |
| --- | --- | --- | --- | --- | --- |
| L0 | What is this system, and where does it end? | boundary, actor, external systems, core output | 5 to 7 | none | exactly 1 |
| L1 | What are the main parts, and how does work move? | modules, primary flow, secondary paths | 6 to 8 | 3 to 6 | exactly 1 |
| L2 | How does this one mechanism work? | one mechanism per map | 5 to 9 | 3 to 6 for flow maps, 0 to 3 for zoom | 1 to 6 |

- Default: 5 maps, L0 + L1 + 3 L2.
- Small scope: 3 maps, L0 + L1 + 1 L2.
- Large scope: split the scope, not the budget. Never more than 8 maps.
- Flow maps are L1 and L2 `sequence`, `state`, and `layers`. Their diagrams carry 3 to 6 `path:line` references. L0 carries none. `zoom` carries 0 to 3.

## The map list

```markdown
| # | Level | Question | Type | Nodes | Code refs |
| --- | --- | --- | --- | --- | --- |
| 1 | L0 | What is this system, and where does it end? | system-context | 6 | 0 |
| 2 | L1 | What are the main parts, and how does work move? | skeleton | 7 | 4 |
| 3 | L2 | How does a request become a result? | sequence | 6 | 4 |
| 4 | L2 | How does state change? | state | 5 | 3 |
| 5 | L2 | How does a change reach production? | layers | 5 | 4 |
```

Rules:

- The question column is the title of the map. It must be answerable by a diagram, not by an essay.
- The type column is one of the six layouts. Use the canonical key (`system-context`, `skeleton`, `sequence`, `state`, `layers`, `zoom`) while planning. In the README, write the type label for the atlas language: `系统上下文`, `骨架`, `时序`, `状态`, `分层`, `放大` in Chinese, or the canonical keys in English. Every layout is rendered as a Mermaid `flowchart`.
- The nodes column is the target count. If it exceeds the layer budget, split the map.
- The code refs column counts distinct `path:line` references in the diagram labels. A flow map with fewer than 3 is a docs diagram; a flow map with more than 6 is carrying too much.
- Mix types when the mechanisms differ. Do not make every map a box-and-arrow flow.

## Match the layout to the question

The layout follows the question, not the file the evidence came from. All layouts use `flowchart` and sit inside the white `CARD` subgraph.

| Question shape | Layout | Mermaid pattern |
| --- | --- | --- |
| What is this system, and where does it end? | `system-context` | `flowchart TB`, the boundary as one node or a subgraph with at most two parts; three or more parts move to a zoom map |
| What are the parts, and how does work move? | `skeleton` | `flowchart TB`, one spine with `==>`, 3 to 6 code refs; split the map if the spine needs a seventh rank |
| Who calls whom, in what order? | `sequence` | `flowchart TD`, numbered edges, decisions as diamonds; a self-contained subgraph with 3 or more nodes runs `direction LR` |
| What does X reject, allow, or require? | `sequence` or `state` with rule nodes | the actual cases as `rule` and `boundary` nodes |
| What states exist, and what moves between them? | `state` | `flowchart TB`, stadium states, labeled transitions, a failure state |
| What are the stages, and how does data move? | `layers` | `flowchart TB`, one subgraph per layer with `direction LR`, an arrow through them |
| What is inside this one part? | `zoom` | a subgraph as the parent frame; choose the outer direction for the whole map, because cross-boundary callers make Mermaid ignore the frame's inner direction |

Rules:

- Every map is wrapped in one outer `CARD` subgraph, with a matching `direction`, the card style, and `linkStyle` from [TEMPLATES.md](TEMPLATES.md). The card is not a node.
- Before settling the list, estimate the grid: main-axis ranks and the widest rank. If the map needs more than six ranks, more than four nodes in one rank, or a self-contained subgraph with three or more nodes would repeat the parent's axis, change the direction or split the map.
- Keep every label line within 40 width units, and every decision line within 24. A CJK character counts as 2. Use the shortest unambiguous file name plus the line; the full path belongs in the `代码入口` (`Code entry`). A decision node carries the question only, with no `path:line`.
- A self-contained subgraph with three or more nodes runs perpendicular to its parent. A boundary with three or more internal parts is collapsed to one node and moved to a zoom map. When edges cross a subgraph boundary, Mermaid may ignore the subgraph's `direction`; the outer direction is the reliable lever. Verify the render.
- A question about rules needs the rules drawn as nodes. A bare call-order flow does not answer "what does it reject?".
- Put each rule node next to the edge or state it decides. If the README order and the visual order disagree, renumber the step labels so the numbers follow the eye.
- A flow with two passes gets two pass labels in the diagram, for example `第一趟` and `第二趟`, or `Pass 1` and `Pass 2`. A dashed return edge alone reads as one pass.
- When a map zooms a step shown in another map, name the step in the parent map too, for example `npm run version` includes the sync. The reader should not have to guess how the maps connect.
- The code reference in a node label and the README `代码入口` (`Code entry`) use the same path. The diagram carries the line range; the code entry carries the symbol and the commit.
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
- It has no code reference in a flow map, or more than 6.
- Removing it does not change the reader's answer to the five questions in [READING-CODE.md](READING-CODE.md).

## Not covered

Write this before drawing, not after.

- List 3 to 6 things the atlas deliberately leaves out.
- Give each a code entry the reader can open.
- Include the obvious omissions: tests, CI details, deployment configuration, error copy, generated code, third-party internals.
- Write the items in the atlas language; the atlas heading is `## 未覆盖` for Chinese and `## Not covered` for English.
- An empty list means the atlas is pretending to be complete.

## Before drawing

Settle the map list and `Not covered` together. Check the budget and the cut rules, then draw. There is no approval step, and no waiting for user confirmation.

## Worked example

Scope: "how a skill is registered and shipped in this repo."

| # | Level | Question | Type | Nodes | Code refs |
| --- | --- | --- | --- | --- | --- |
| 1 | L0 | What moves a skill edit to a shipped plugin? | system-context | 6 | 0 |
| 2 | L1 | Which files and jobs carry a skill from edit to release? | skeleton | 7 | 4 |
| 3 | L2 | What does the frontmatter check reject? | sequence | 7 | 4 |
| 4 | L2 | How does the plugin version stay in sync? | layers | 6 | 3 |
| 5 | L2 | What happens when a changeset reaches main? | sequence | 6 | 4 |

Why these five:

- L0 answers "what is the system and where does it end?"
- L1 is the spine.
- L2 covers the three places a new contributor gets stuck: frontmatter, version sync, release.
- Map 3 draws the rejection rules as `rule` and `boundary` nodes, because the question is what the check rejects, not the order of calls.
- Maps 2 to 5 carry code references. Map 2 traces the release spine; maps 3 to 5 trace the three mechanisms.
- Every map is a Mermaid `flowchart` in the README. No map is an image file.
- Every map uses the white `CARD` wrapper, repeats the flowchart direction inside it, keeps every label line inside its width budget, collapses a boundary with 3 or more parts into a zoom map, and ends with the final `linkStyle`, so the atlas reads the same on light and dark pages and keeps its intended layout.

## Done when

- The list has 3 to 8 maps.
- Every map has a level, question, type, node target, and code ref count.
- Every flow map has 3 to 6 code refs; L0 has none; zoom has 0 to 3.
- Every L2 map passes the wrong-change test.
- `Not covered` has 3 to 6 items with code entries.
- The list and `Not covered` are settled before drawing.
