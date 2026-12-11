# Visual Grammar

One visual language across the whole atlas. Every map is a Mermaid `flowchart` embedded in `README.md`, using the same palette, the same accessibility fields, and the same node and edge conventions. A reader should recognize the same color and shape in every map, and the same map should stay readable when printed in black and white.

## Diagram form

- Every map is a fenced `mermaid` block in `README.md`. There are no SVG files.
- The diagram type is always `flowchart`. Choose the direction from the labels: `TB` or `TD` for a 5 or 6 rank chain with wide labels, `LR` or `RL` for 4 ranks or fewer with short labels. A long horizontal chain scales the whole map down.
- 5 to 9 nodes per map. L0 is 5 to 7, L1 is 6 to 8, L2 is 5 to 9.
- Every map wraps all nodes, inner subgraphs, and edges in one outer `CARD` subgraph. The card is the diagram's own white canvas.
- One node per line: `id["label"]:::class`. Every node carries a class.
- One edge per line: `id -->|"verb"| id`. Every edge carries a label. Use `-.->` for async or optional paths, `==>` for the main path.
- Use subgraphs for the system boundary, a layer stack, or the parent frame of a zoom map. A self-contained subgraph with three or more nodes runs perpendicular to the parent flow. A boundary with three or more internal parts is collapsed to one node or moved to a zoom map. Do not use a subgraph as decoration.
- One map answers one question. If the drawing needs a paragraph, split it or cut it.

## Layout budget

Width and height are part of the grammar. A map that needs a horizontal scroll or a zoom-out to read is a poster, not an atlas.

- Keep the main axis at six ranks or fewer. In an `LR` or `RL` map a rank is a column; in a `TB` or `TD` map a rank is a row. If the chain needs a seventh rank, split the map or change the outer direction.
- Keep every label line within its width budget: 40 units for a node, 24 for a decision. One CJK character counts as 2 units; any other character counts as 1. A line over budget widens its node, and a wide node scales the whole map down. Use the shortest unambiguous file name plus the line; the full path belongs in the `代码入口` (`Code entry`).
- A decision node carries the question only: two lines at most, no `path:line`. A diamond grows with its text on both diagonals, so a code reference inside one enlarges the whole map. Put the reference on the step node before the decision.
- Keep the main axis to six ranks and each rank to four nodes side by side. A map that needs more than four nodes in one rank is carrying too much for one reading pass; group siblings or split it.
- A map with a cycle (a retry or loop edge) has no reliable rank estimate. The validator skips the widest-rank check; check the render by hand.
- A self-contained subgraph with three or more nodes runs perpendicular to its parent. Under `LR` or `RL`, give the subgraph `direction TB` or `TD`. Under `TB` or `TD`, give it `direction LR` or `RL`. A parallel subgraph adds a second row or column on the same axis and stretches the map.
- A boundary subgraph usually has edges crossing its boundary, and Mermaid may ignore the subgraph's `direction` in that case. Verify the render before trusting the inner direction. If it has no effect, collapse the boundary to one node, move its parts to a zoom map, or change the outer direction.
- Put side branches above or below the spine. Group siblings in a subgraph and let them stack; do not add them as extra columns.
- Declare nodes in visual order. Mermaid keeps declaration order within a rank, which controls crossings.
- Keep the output next to its producer. An edge that spans three or more ranks usually means the map should be regrouped or split.
- If the map still exceeds the budget, cut a node or split the map. Do not shrink the font or the spacing.

A boundary with three or more internal parts is the common failure case. Collapse it at L0 and move the parts to a zoom map:

```mermaid
flowchart LR
  subgraph CARD[" "]
    direction LR
    E(("Editor")):::context
    B["Editor service boundary<br/>host + runtime + editor"]:::accent
    F[("Data")]:::data
    O["Output"]:::output
    R(("Reader")):::context
    E -->|"edits"| B
    B -->|"writes"| F
    F -->|"saves"| O
    O -->|"reads"| R
  end
  style CARD fill:#FFFFFF,stroke:#6B7280,stroke-width:1px
  linkStyle default stroke:#374151
```

## Canvas

Every map is self-contained. The outer card keeps the diagram light when the host page is dark or when the renderer ignores the shared `init` block.

```mermaid
flowchart LR
  subgraph CARD[" "]
    direction LR
    A["Node"]:::context
    B["Node"]:::accent
    A -->|"verb"| B
  end
  style CARD fill:#FFFFFF,stroke:#6B7280,stroke-width:1px
  linkStyle default stroke:#374151
```

- The card ID is always `CARD`, and its label is one space. The card is not a node and does not count toward the node budget.
- The first line inside the card is `direction` with the same value as the `flowchart` line: `LR`, `RL`, `TD`, or `TB`. Without it, Mermaid may lay the card out top-to-bottom and turn a horizontal map into a vertical one.
- Put every node and every edge inside the card. Inner subgraphs (`SYS`, `SOURCE`, `ZOOM`) go inside it too.
- `style CARD` uses `#FFFFFF` for the fill and `#6B7280` for a subtle border. Both are already in the palette.
- `linkStyle default stroke:#374151` forces edge lines dark. It does not set the edge label color or background.
- The shared `init` block sets the base theme, so edge labels get a white pill with dark text. A renderer that ignores `init` and uses a dark theme keeps its own dark pill; Mermaid flowchart syntax has no per-edge label background, so the card cannot override that one element.
- The `linkStyle` line is the last line of the block.
- Keep the shared `init` line. On renderers that honor it, the card blends with the light theme; on renderers that ignore it, the card is the fallback.

## Accessibility

- `accTitle:` is the map question, word for word.
- `accDescr:` is one sentence that answers the question, not a description of the layout.
- Do not rely on color alone. Every class also has a shape, a dash pattern, or a label cue.

## Palette

The palette has eight semantic classes. Copy the same `classDef` lines into every diagram. The fill colors form a light-to-dark ladder in grayscale, and the borders stay dark enough to survive a black-and-white print.

| Class | Meaning | Fill | Stroke | Border | Text | Grayscale fill |
| --- | --- | --- | --- | --- | --- | --- |
| `accent` | the answer or focus | `#C7D2FE` | `#3730A3` | 2px solid | `#1A1A1A` | about 65% |
| `context` | surrounding parts | `#F9FAFB` | `#6B7280` | 1px solid | `#1A1A1A` | about 96% |
| `external` | outside the boundary | `#FFFFFF` | `#374151` | 1px dashed | `#1A1A1A` | 100% |
| `boundary` | failure or hard boundary | `#FCA5A5` | `#B91C1C` | 2px solid | `#1A1A1A` | about 50% |
| `async` | async or optional | `#FDE68A` | `#92400E` | 1px dashed | `#1A1A1A` | about 79% |
| `data` | stored state | `#A5F3FC` | `#155E75` | 1px solid | `#1A1A1A` | about 79% |
| `output` | success or published result | `#86EFAC` | `#166534` | 2px solid | `#1A1A1A` | about 70% |
| `rule` | a rule that rejects or allows | `#FFFFFF` | `#B91C1C` | 1px solid | `#B91C1C` | 100% |

Rules:

- One accent per map. The accent marks the answer to the question, not every node on the happy path.
- Red is only for a boundary, a failure, or a rejection. Amber is only for async or optional. Green is only for a successful output. Cyan is only for stored data. Gray is context. Dashed white is external.
- Text is always `#1A1A1A` except the `rule` class, which uses dark red `#B91C1C`. Never put white text on a light fill.
- Every class also carries a non-color cue:
  - `external` and `async` use a dashed border.
  - `data` uses a cylinder shape.
  - a decision uses a diamond.
  - `boundary` labels start with `失败` or `拒绝`, or use a red `rule` node.
  - `output` labels start with `输出` when the meaning is not obvious.
- Do not introduce a hex value outside this palette. The validator rejects it.

Grayscale test:

- Convert the rendered diagram to grayscale. The boundary fill is the darkest, then accent, output, data and async, then context, then white.
- `data` and `async` have similar lightness. The cylinder shape and the dashed border keep them apart.
- If two parts still look the same in grayscale, change the shape or the label, not the hue alone.
- The palette is a floor, not a license to use color as the only signal.

## Shapes

Use at most three shape kinds per map. Shape carries meaning.

| Shape | Mermaid | Meaning |
| --- | --- | --- |
| Rectangle | `id["text"]` | a module, script, job, or step |
| Stadium | `id(["text"])` | a state or a named stage |
| Diamond | `id{"text"}` | a decision |
| Cylinder | `id[("text")]` | stored data |
| Circle | `id(("text"))` | a person or role |
| Subgraph | `subgraph ID["text"] ... end` | boundary, layer, or parent frame |

- A node label has a short name on the first line and a code reference on the second line for a flow step: `Name<br/>path:12-34`.
- No paragraphs. Two or three short lines at most.
- Use `<br/>` for line breaks. No other HTML.
- Do not put file names or line numbers in an L0 diagram. L0 shows the boundary, not the files.

## Edges

- Labels are verb-first: `读取`, `写入`, `校验`, `发布`, `拒绝`.
- Main path: `==>` or `-->` with the accent nodes. Secondary path: `-.->` with a muted label.
- Async or optional: `-.->` and an `async` node.
- Failure: a labeled edge to a `boundary` node or a `rule` node.
- One direction per edge. Draw two edges for a two-way relationship.
- Number the steps of a flow map: `|"1. 读取"|`, `|"2. 校验"|`, and so on. The numbers are the reading order.
- If the edge routing becomes tangled, split the map. Do not add crossing edges.

## Labels

- Use the code's own names: the function, script, job, state, or transition.
- Write labels, edge verbs, and subgraph titles in the atlas language. Keep identifiers, paths, and enum values in English.
- Flow steps carry `path:line` or `path:start-end` in the node label, without backticks. The README prose uses backticks; the Mermaid label stays plain text.
- A diagram code reference uses the shortest unambiguous file name plus the line or range: `ShowTimelineConfigOperation.ts:304-313`. The full repo-relative path belongs in the section's `代码入口` (`Code entry`).
- Keep each label line within 40 width units, and each decision line within 24. A CJK character counts as 2; any other character counts as 1. The validator warns on an over-wide line.
- A decision label is the question itself, at most two lines, with no `path:line`. Put the reference on the step before the decision.

Width budget examples:

| Element | Fits | Over budget |
| --- | --- | --- |
| Node line | `ShowTimelineConfigOperation.ts:304-313` | `EditorCommon/Operations/ShowTimelineConfigOperation.ts:304-313` |
| Decision | `判非属主?` | `process role + isWriteAllowed?` |

The right column carries the same fact as the left, with the directory or the formula moved to the `代码入口` (`Code entry`) or the README.
- The first line is the name. The second line is the code location or a short action.
- Edge labels are short. If an edge needs a sentence, the map is carrying too much.
- Keep the same step names in the drawing and the `代码入口` (`Code entry`) prose.

## Forbidden

- Diagram types other than `flowchart`: no `sequenceDiagram`, `classDiagram`, `stateDiagram`, `gantt`, `pie`, `journey`, `mindmap`, `timeline`.
- `click`, `href`, external URLs, remote images, `<script>`, `<iframe>`, `javascript:`.
- HTML other than `<br/>`.
- Colors outside the palette.
- Color as the only distinction between two parts.
- More than 9 nodes, 3 shape kinds, or 1 idea per map.
- File names or line numbers in an L0 diagram.
- A flow map with fewer than 3 or more than 6 `path:line` references.
- A map without the outer `CARD` subgraph, a `direction` line that matches the `flowchart` line, the exact `style CARD` line, or the final `linkStyle` line.
- A main axis with more than six ranks, or a self-contained subgraph with three or more nodes that repeats its parent's axis.
- A rank with more than four nodes side by side.
- A label line wider than 40 units (24 for a decision), or a `path:line` inside a decision node.
- A boundary subgraph with three or more internal parts at L0.
- Em-dash or en-dash anywhere.

## Review checklist

- `accTitle` matches the section heading word for word.
- `accDescr` answers the question in one sentence.
- The outer `CARD` subgraph contains every node and edge.
- The card's first line is `direction` with the same value as the `flowchart` line.
- The main axis has six ranks or fewer, and each rank has four nodes or fewer.
- Every label line is within 40 units, and every decision line within 24.
- No decision node carries a `path:line`.
- A self-contained subgraph with three or more nodes runs perpendicular to its parent. A boundary with three or more internal parts is collapsed or moved to a zoom map.
- `style CARD fill:#FFFFFF,stroke:#6B7280,stroke-width:1px` is present.
- `linkStyle default stroke:#374151` is the last line.
- One accent node or path.
- Grayscale test: the parts are still distinguishable without hue.
- Every flow step carries `path:line` or `path:start-end`.
- Every edge has a label.
- Every branch is drawn, not hidden in prose.
- Every node has a class from the palette.
- Node count is inside the layer budget.
- No unknown color, no forbidden diagram type, no external URL.
- No image link, no `.svg`, no `<svg>`.
