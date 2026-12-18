# Storyboard

The storyboard is the map list you settle before any Mermaid diagram is written. It is the cheap place to change the plan. A bad storyboard produces a poster; a good one produces an atlas.

## Shared rules

- Every map has one question and one Mermaid diagram type.
- Every map answers its title question from the diagram alone. If it needs a paragraph, split it or cut it.
- A map that only repeats another at a different zoom is not a map. Cut it.
- There is no node-count budget. A map that stops being readable in one pass is still too big; split it.
- Pick the Mermaid type that answers the question best. Any Mermaid type is allowed, not only flowcharts.
- Write `未覆盖` (`Not covered`) at the same time when the report deliberately leaves something out. It is optional. When present, it must be non-empty and honest.

## Code mode

### Layers

| Level | Question | Shows | Count |
| --- | --- | --- | --- |
| L0 | What is this system, and where does it end? | boundary, actor, external systems, core output | exactly 1 |
| L1 | What are the main parts, and how does work move? | modules, primary flow, secondary paths | exactly 1 |
| L2 | How does this one mechanism work? | one mechanism per map | 1 or more |

- Minimum: 3 maps, L0 + L1 + 1 L2. There is no upper cap. Add an L2 map for each independent mechanism that passes the wrong-change test and cut rules.
- Large scope: add the L2 maps the mechanisms earn. If the reader's focus becomes unclear, split the scope instead of mixing unrelated systems.
- L0 carries no file names or line numbers. L1 is the reading spine. L2 picks mechanisms that would cause a wrong change if left unexplained.
- Flow maps are L1 and L2 maps whose question is about order, rules, states, or data movement. Their diagrams carry code references. L0 carries none.

### The map list

```markdown
| # | Level | Question | Type | Diagram | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | L0 | What is this system, and where does it end? | system-context | flowchart | 1 |
| 2 | L1 | What are the main parts, and how does work move? | skeleton | flowchart | 4 |
| 3 | L2 | How does a request become a result? | sequence | flowchart | 4 |
| 4 | L2 | How does state change? | state | stateDiagram-v2 | 3 |
| 5 | L2 | How does a change reach production? | layers | flowchart | 4 |
```

Rules:

- The question column is the title of the map. It must be answerable by a diagram, not by an essay.
- The type column is a short label for the question shape. Use the canonical keys when they fit (`system-context`, `skeleton`, `sequence`, `state`, `layers`, `zoom`, `class`, `data`) or a clear localized label.
- The diagram column is the Mermaid type: `flowchart`, `sequenceDiagram`, `stateDiagram-v2`, `classDiagram`, `erDiagram`, `timeline`, `gantt`, `pie`, `mindmap`, and so on.
- The evidence column is the planned number of code references. It is a planning aid, not a budget.
- Mix types when the mechanisms differ. Do not make every map a box-and-arrow flow.

### Match the diagram to the question

The diagram follows the question, not the file the evidence came from.

| Question shape | Suggested diagram | Pattern |
| --- | --- | --- |
| What is this system, and where does it end? | `flowchart` | the boundary as one node or a subgraph with at most two parts; three or more parts move to a zoom map |
| What are the parts, and how does work move? | `flowchart` | one spine with `==>`, code refs on the steps; split the map if the spine needs a seventh rank |
| Who calls whom, in what order? | `flowchart` or `sequenceDiagram` | numbered edges or native messages; decisions as diamonds or notes |
| What does X reject, allow, or require? | `flowchart` with rule nodes | the actual cases as `rule` and `boundary` nodes |
| What states exist, and what moves between them? | `flowchart` or `stateDiagram-v2` | stadium states or native states, labeled transitions, a failure state |
| What are the stages, and how does data move? | `flowchart` | one subgraph per layer with `direction LR`, an arrow through them |
| What is inside this one part? | `flowchart` | a subgraph as the parent frame; choose the outer direction for the whole map |
| What is the data model? | `erDiagram` | entities and relations that answer the question |
| What changed over time? | `timeline` or `gantt` | only when time is the point |

Rules:

- Flowcharts wrap in one outer `CARD` subgraph, with a matching `direction`, the card style, and `linkStyle` from [TEMPLATES.md](TEMPLATES.md). The card is not a node.
- Before settling the list, estimate the grid: main-axis ranks and the widest rank. If the map needs more than six ranks, more than four nodes in one rank, or a self-contained subgraph with three or more nodes would repeat the parent's axis, change the direction or split the map.
- Keep every label line within 40 width units, and every decision line within 24. A CJK character counts as 2; backticks are markup and do not count. Use the shortest unambiguous file name plus the line; the full path belongs in the `证据` (`Evidence`) line. A decision node carries the question only, with no `path:line`.
- A self-contained subgraph with three or more nodes runs perpendicular to its parent. A boundary with three or more internal parts is collapsed to one node and moved to a zoom map. When edges cross a subgraph boundary, Mermaid may ignore the subgraph's `direction`; the outer direction is the reliable lever. Verify the render.
- A question about rules needs the rules drawn as nodes. A bare call-order flow does not answer "what does it reject?".
- Put each rule node next to the edge or state it decides. If the report order and the visual order disagree, renumber the step labels so the numbers follow the eye.
- A flow with two passes gets two pass labels in the diagram, for example `第一趟` and `第二趟`, or `Pass 1` and `Pass 2`. A return edge alone reads as one pass.
- When a map zooms a step shown in another map, name the step in the parent map too, for example `npm run version` includes the sync. The reader should not have to guess how the maps connect.
- The code reference in a node label and the report `证据` (`Evidence`) line use the same path. The diagram carries the line range; the evidence line carries the full repo-relative path and symbol.
- If the answer is only in the prose, the diagram is wrong or the map is unnecessary.

### Choosing L2 mechanisms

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

### Cut rules

Cut or merge a map when:

- It repeats another map at a different zoom without adding a new answer.
- It explains a file, not a concept.
- It has no evidence reference the reader would open.
- It has no code reference in a flow map.
- Removing it does not change the reader's answer to the five questions in [READING-CODE.md](READING-CODE.md).

### Not covered

This section is optional. Write it before drawing when the atlas deliberately leaves things out.

- List the things the atlas deliberately leaves out. There is no fixed count.
- Give each code-mode item a path or code entry the reader can open.
- Include the obvious omissions: tests, CI details, deployment configuration, error copy, generated code, third-party internals.
- Write the items in the report language; the heading is `## 未覆盖` for Chinese and `## Not covered` for English.
- An empty list means the atlas is pretending to be complete.

## Diff mode

### The five questions

Answer these before drawing. If you cannot answer one, keep reading. Do not draw.

1. What does this change do, in one sentence?
2. Which behavior or contract changed?
3. Where does the changed behavior enter, flow, and exit?
4. What is affected outside the changed lines: callers, data, tests, config?
5. What would a reviewer get wrong if they only read the diff?

### The map list

```markdown
| # | Type | Question | Diagram | Evidence |
| --- | --- | --- | --- | --- |
| 1 | 变更总览 | What changed, and what does it touch? | flowchart | 4 |
| 2 | 时序交互 | Who calls whom, and in what order? | sequenceDiagram | 3 |
```

- Every map has one question and one type.
- Every map has at least one evidence reference. The overview may use changed file paths instead of line ranges.
- There is no map count cap. The map list follows the independent questions.
- A large added module is one responsibility area. Fold it into one map that shows its entry point, public API, and tests; put the rest in `Not covered`.
- Pick the Mermaid type that answers each question best. Flowcharts suit overview and call chains; native sequence, state, class, ER, or another type suits its own question.
- Mark old or removed behavior with a `boundary` node and a solid edge labeled `旧路径`, `删除`, or `removed`. Use `-.->` only for async or optional paths.
- Optionally write `Not covered` at the same time. When present, it names the files, flows, or questions you did not trace.

### Cut rules

Cut or merge a map when:

- It repeats another map at a different zoom without adding a new answer.
- It needs a paragraph to answer its question.
- It has no evidence reference.
- Removing it does not help the reader answer the five questions.

## Before drawing

Settle the map list, and `Not covered` if you include it, before drawing. Write the settled list and `Not covered` items to `storyboard.md` in the temp directory from SKILL.md. Check the cut rules, then draw. There is no approval step, and no waiting for user confirmation. After a compaction, read `storyboard.md` first instead of re-planning.

## Done when

- The list has the required maps: at least 3 for code mode (one L0, one L1, one or more L2), at least 1 for diff mode.
- Every map has a level in code mode, a question, a type, a diagram type, and a planned evidence count.
- Every map passes the cut rules.
- `Not covered`, if present, is non-empty and honest.
- The list, and `Not covered` if present, are settled before drawing.
