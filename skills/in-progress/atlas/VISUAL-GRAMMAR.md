# Visual Grammar

One visual language across the whole atlas. Any Mermaid diagram type is allowed; choose the type that answers the question from the diagram alone. Flowcharts share the same palette, accessibility fields, white card, and node and edge conventions. Sequence, state, class, and other native diagrams use native Mermaid syntax with structural markers instead of custom colors.

The drawing carries the explanation. If a node needs a sentence to be understood, shorten the node or move the sentence to the report prose.

## 1. Diagram choice

| Type | Mermaid | Question it answers | When to use |
| --- | --- | --- | --- |
| `system-context` | `flowchart` | What is this system, and where does it end? | Code mode L0 |
| `skeleton` | `flowchart` | What are the main parts, and how does work move? | Code mode L1 |
| `overview` | `flowchart` | What changed, and what does it touch? | Diff mode, map 1 |
| `call-chain` | `flowchart` | Where does the changed behavior flow? | Behavior crosses two or more functions or modules |
| `sequence` | `flowchart` or `sequenceDiagram` | Who calls whom, in what order? | Order matters, or rules decide which case wins |
| `state` | `flowchart` or `stateDiagram-v2` | Which states and transitions work or changed? | State, lifecycle, or enum transitions matter |
| `layers` | `flowchart` | What are the stages, and how does data move? | A layer stack or pipeline |
| `zoom` | `flowchart` | What is inside this one part? | One mechanism needs its own map |
| `class` | `classDiagram` | Which types and relationships changed? | Types, interfaces, fields, or relations changed |
| `data` | `erDiagram` or another native type | What entities and relations exist? | The data model is the answer |
| other | any Mermaid type | Any question the chosen view answers best | `timeline`, `gantt`, `pie`, `mindmap`, `gitGraph`, `journey`, and the rest |

- One map answers one independent question. The map count follows the independent questions, not a quota.
- Do not use a diagram type the question does not need. A one-area change can be one overview map.
- A map that repeats another at a different zoom without adding a new answer is not a map. Cut it.
- If native Mermaid syntax for a type fails to render in the target viewer, switch to a flowchart with stadium or rectangle nodes, or to another diagram type that renders.

## 2. Flowchart grammar

Use `flowchart TB`, `TD`, `LR`, or `RL`. Choose the direction from the labels: `TB` or `TD` for 5 or 6 ranks with wide labels; `LR` or `RL` for 4 ranks or fewer with short labels.

### Shared block

Every flowchart starts with the same block. Keep the eight `classDef` lines exactly.

```text
%%{init: {'theme':'base','themeVariables':{'fontFamily':'Segoe UI, Microsoft YaHei, PingFang SC, Noto Sans CJK SC, sans-serif','fontSize':'16px','primaryColor':'#FFFFFF','primaryTextColor':'#1A1A1A','primaryBorderColor':'#4B5563','lineColor':'#374151','tertiaryColor':'#F9FAFB'}}}%%
flowchart TB
  accTitle: <the map question, word for word>
  accDescr: <one sentence that answers the question>
  classDef accent fill:#C7D2FE,stroke:#3730A3,stroke-width:2px,color:#1A1A1A
  classDef context fill:#F9FAFB,stroke:#6B7280,stroke-width:1px,color:#1A1A1A
  classDef external fill:#FFFFFF,stroke:#374151,stroke-width:1px,stroke-dasharray:6 3,color:#1A1A1A
  classDef boundary fill:#FCA5A5,stroke:#B91C1C,stroke-width:2px,color:#1A1A1A
  classDef async fill:#FDE68A,stroke:#92400E,stroke-width:1px,stroke-dasharray:6 3,color:#1A1A1A
  classDef data fill:#A5F3FC,stroke:#155E75,stroke-width:1px,color:#1A1A1A
  classDef output fill:#86EFAC,stroke:#166534,stroke-width:2px,color:#1A1A1A
  classDef rule fill:#FFFFFF,stroke:#B91C1C,stroke-width:1px,color:#B91C1C
  subgraph CARD[" "]
  direction TB
  %% nodes and edges go here
  end
  style CARD fill:#FFFFFF,stroke:#6B7280,stroke-width:1px
  linkStyle default stroke:#374151
```

### Card

- The card ID is always `CARD`, and its label is one space.
- The first line inside the card is `direction`, matching the `flowchart` line.
- Inner subgraph titles can carry inline backticks, for example `` subgraph SYS["`EngineServicesRegistry` 边界"] ``. The outer `CARD` label stays one space.
- Put every node, inner subgraph, and edge inside the card.
- The last two lines are `style CARD fill:#FFFFFF,stroke:#6B7280,stroke-width:1px` and `linkStyle default stroke:#374151`.
- The card is not a node and does not count toward any node count.
- The card keeps the diagram light when the host page is dark or when the renderer ignores the shared `init` block.

### Nodes

- One node per line: `id["label"]:::class`.
- Every node has a class from the eight-class palette.
- A node label is at most three short lines. Use `<br/>` for line breaks. No other HTML.
- A flow-step label is `Name<br/>path:line`, for example `Parse input<br/>parser.ts:12-34`. Wrap code identifiers in the label in backticks, for example `` EREG["`EditorServiceRegistration`<br/>收集 `clientChannelServices`"]:::context ``; `<br/>` and `path:line` stay outside the backticks.
- A decision node carries the question only, two lines at most, and no `path:line`. Put the reference on the step before the decision.
- Use at most three shape kinds per map: rectangle, stadium, diamond, cylinder, circle.
- There is no node count limit. Split a map when it stops being readable in one pass.
- Do not put file names or line numbers in an L0 diagram. L0 shows the boundary, not the files.

### Edges

- One edge per line: `A -->|"verb"| B`. Inline backticks work in edge labels too, for example `` A -->|"绑定 `IRemoteChannelClient`"| B ``.
- Every edge has a label. Labels are verb-first: `读取`, `写入`, `校验`, `发布`, `拒绝`, or `reads`, `writes`, `validates`, `publishes`, `rejects`.
- `==>` marks the main path. `-->` marks a secondary path. `-.->` marks an async or optional path only.
- Link `-.->` with an `async` node when the node itself is async or optional.
- For an old or removed path in diff mode, use a `boundary` node whose label starts with `旧 ·`, `删除 ·`, or `removed`, and a solid edge labeled `旧路径`, `删除`, or `removed`. Never use `-.->` for an old or removed path.
- One direction per edge. Draw two edges for a two-way relationship.
- Number the steps of a flow map in reading order: `|"1. 读取"|`, `|"2. 校验"|`.
- If an edge spans three or more ranks, regroup the map or split it.

### Layout budget

- Main axis: six ranks or fewer.
- Each rank: four nodes side by side or fewer.
- Label line: 40 width units or fewer. A decision line: 24 or fewer. A CJK character counts as 2.
- A self-contained subgraph with three or more nodes runs perpendicular to the parent flow: `TB` or `TD` under `LR` or `RL`, and `LR` or `RL` under `TB` or `TD`.
- A boundary subgraph with three or more internal parts is collapsed to one node or moved to a zoom map.
- A boundary subgraph usually has edges crossing its boundary. Mermaid may ignore the subgraph's `direction` in that case; verify the render and use the outer direction as the reliable lever.
- Put side branches above or below the spine. Group siblings in a subgraph and let them stack; do not add them as extra columns.
- Declare nodes in visual order. Mermaid keeps declaration order within a rank, which controls crossings.
- If the map needs a seventh rank or a fifth node in one rank, split it or change the direction. Do not shrink the font or the spacing.
- A map with a cycle (a retry or loop edge) has no reliable rank estimate. Check the render by hand.

### Class semantics

| Class | Meaning | Use in code mode | Use in diff mode |
| --- | --- | --- | --- |
| `accent` | the answer or focus | The node or step that answers the question. Exactly one per map | The changed or risky node. Exactly one per map |
| `context` | surrounding parts | Callers, callees, modules, or tests that are context | Unchanged callers, callees, modules, or tests |
| `external` | outside the boundary | A system outside the repository, or an external actor | A system outside the repository, or an external actor |
| `boundary` | failure or hard boundary | A failure, rejection, or removed behavior | A deleted path, failure, rejection, or removed behavior |
| `async` | async or optional | An event, queue, retry, or optional path | An event, queue, retry, or optional path |
| `data` | stored state | A store, schema, table, file format, or persisted state | A schema, table, file format, or stored state |
| `output` | success or published result | A new output, published result, or success state | A new output, published result, or success state |
| `rule` | a rule that rejects or allows | A validation rule that accepts or rejects | A validation rule that accepts or rejects |

- One accent per map. The accent marks the answer to the question, not every changed line or every node on the happy path.
- Color is never the only signal. Pair each class with a shape, dash pattern, or label.
- `external` and `async` use a dashed border. `data` uses a cylinder shape. A decision uses a diamond.
- `boundary` labels start with `失败`, `拒绝`, `旧`, `删除`, or `removed`, or use a red `rule` node.
- `output` labels start with `输出` when the meaning is not obvious.
- Do not introduce a hex value outside the shared block.

### Before and after

- Single map: solid edges show the current path; old or removed paths use a `boundary` node and a solid edge labeled `旧路径`, `删除`, or `removed`.
- Split the map into a before map and an after map when the old and new paths are both complex or when the old edges would cross the current path.
- The before map uses the base revision for evidence. The after map uses the head revision.
- Do not draw a speculative edge. If the old path cannot be traced, put it in `Not covered`.

### Grayscale test

- Convert the rendered diagram to grayscale. The boundary fill is the darkest, then accent, output, data and async, then context, then white.
- `data` and `async` have similar lightness. The cylinder shape and the dashed border keep them apart.
- If two parts still look the same in grayscale, change the shape or the label, not the hue alone.
- The palette is a floor, not a license to use color as the only signal.

## 3. Sequence grammar

Use `sequenceDiagram` when two or more participants interact, or when the order of calls is the point.

```text
sequenceDiagram
  accTitle: <the map question>
  accDescr: <one sentence answer>
  participant C as Client
  participant H as Handler
  participant S as Store
  C->>H: request
  H->>S: read
  S-->>H: row
  Note over H,S: 改动: 新增校验
  H-->>C: response
```

Rules:

- Declare each participant once, with a short alias.
- There is no participant, message, or note count limit. Split the map if it stops being readable.
- One message per line.
- `->>` is a request. `-->>` is a response. `-x` or `--x` is a failure or rejection.
- In diff mode, put the changed step in a `Note over A,B: ...` line. In code mode, use a note only when it helps the reader.
- One level of `alt` / `else` / `end` at most. Do not nest.
- Message label: 50 width units or fewer.
- No `rect`, `box`, `click`, `link`, custom colors, or `%%{init}%%` overrides.
- `accTitle` and `accDescr` are recommended. The validator warns when they are missing.
- Put code references in the section `证据` (`Evidence`) line, not in every message. Use a note for the one or two steps that need a location.

## 4. State grammar

Use `stateDiagram-v2` when states, lifecycle, or enum transitions are the point.

```text
stateDiagram-v2
  accTitle: <the map question>
  accDescr: <one sentence answer>
  [*] --> Idle
  state "Idle" as Idle
  state "Running" as Running
  state "Done" as Done
  Idle --> Running: start
  Running --> Done: finish
  Done --> [*]
  note right of Running : 改动: 新增超时分支
```

Rules:

- Declare states with `state "label" as id` when the label contains spaces or punctuation.
- There is no state, transition, or note count limit. Split the map if it stops being readable.
- Use `[*]` for the start and end.
- In diff mode, put the changed state or transition in a `note right of <State> : ...` line. In code mode, use a note only when it helps the reader.
- No custom colors, `classDef`, `style`, or `%%{init}%%` overrides.
- `accTitle` and `accDescr` are recommended. The validator warns when they are missing.
- Put code references in the section `证据` (`Evidence`) line.

## 5. Class grammar

Use `classDiagram` when types, interfaces, fields, or relationships are the point.

```text
classDiagram
  accTitle: <the map question>
  accDescr: <one sentence answer>
  class Parser {
    +parse(input)
    -tokenize(text)
  }
  class Token {
    +kind
    +value
  }
  <<changed>> Parser
  Parser --> Token : produces
  note for Parser "改动: 新增 tokenize"
```

Rules:

- Show only the members that answer the question. There is no class, relation, member, or note count limit. Split the map if it stops being readable.
- In diff mode, mark every changed class with `<<changed>>`, and at least one class must carry it.
- Label every relation: `A --> B : label`.
- No custom colors, `classDef`, `style`, or `%%{init}%%` overrides.
- `accTitle` and `accDescr` are recommended. The validator warns when they are missing.
- Put code references in the section `证据` (`Evidence`) line.

## 6. Other diagram types

Any other Mermaid diagram type is allowed when it answers the question best: `erDiagram`, `timeline`, `gantt`, `pie`, `mindmap`, `journey`, `gitGraph`, `quadrantChart`, and the rest.

- Use the type's native syntax.
- Do not use custom colors, `classDef`, `style`, or `%%{init}%%` overrides.
- Keep the shared forbidden list: no `click`, `href`, external URLs, images, `<script>`, or `<iframe>`.
- Add `accTitle` and `accDescr` when the type supports them. The validator warns when they are missing.
- Put code references in the section `证据` (`Evidence`) line.
- A map still answers one question. If a type needs a paragraph to explain it, pick a different type or split the map.

## 7. Labels

- Use the code's own names for functions, classes, states, and config keys.
- Write node labels, edge verbs, notes, and subgraph titles in the report language.
- Keep identifiers, paths, enum values, and SHAs in English.
- Flowchart flow steps carry `path:line` or `path:start-end` without backticks; bare references become file links in the preview.
- Link code symbols with backticks in prose and in every diagram label: flowchart node labels, edge labels, subgraph titles, sequence participant aliases, messages, notes, state labels, transitions, and class relation labels and notes. Examples: `` EREG["`EditorServiceRegistration`<br/>收集 `clientChannelServices`"] ``, `` CH -->|"写入 `clientChannelServices`"| EREG ``, `` subgraph SYS["`EngineServicesRegistry` 边界"] ``, `` participant P as `HostDialogs` ``, `` P->>S: 调用 `getShimContext` 取快照 ``.
- Backticks contain an identifier, a qualified name (`Foo.bar`), or a call (`run()`, `Foo.bar('x')`), not prose. The linker matches the name before `(`. Backticks around non-symbol text are allowed and render as inline code without a link.
- A symbol-only node may use the whole-label form `` Id["`HostDialogs`"] ``. It renders in current and older renderers. Inline backticks in composite flowchart labels need a current Universe Editor; older renderers may show the backticks as text and skip the link. Treat that as display degradation, not a map defect, and keep the backticks.
- A diagram code reference uses the shortest unambiguous file name plus the line. The full path belongs in the section `证据` (`Evidence`) line.
- Keep each label line within 40 width units, and each decision line within 24. A CJK character counts as 2; any other character counts as 1. Backticks are markup and do not count toward the width.
- A decision label is the question itself, at most two lines, with no `path:line`.
- No paragraphs. Two or three short lines at most.
- Avoid pasting diff text into a label. A label says what the code does, not what the diff looks like.
- Use the code's own names in both the drawing and the prose.

## 8. Accessibility

- `accTitle:` is the map question, word for word.
- `accDescr:` is one sentence that answers the question, not a description of the layout.
- Do not rely on color alone. Every class also has a shape, a dash pattern, or a label cue.

## 9. Forbidden

- `click`, `href`, external URLs, remote images, `<script>`, `<iframe>`, `javascript:`.
- HTML other than `<br/>` in a flowchart label.
- An unbalanced backtick in a label or diagram line.
- Hex colors outside the shared flowchart block.
- Custom colors, `classDef`, `style`, or `%%{init}%%` overrides in sequence, state, class, or other native diagrams.
- More than one accent per flowchart, or no focus marker in a diff map.
- A decision node with a `path:line`.
- A flowchart without the outer `CARD`, the matching `direction`, the exact `style CARD` line, or the final `linkStyle` line.
- A main axis with more than six ranks, or a rank with more than four nodes.
- A label line wider than 40 units, or a decision line wider than 24.
- File names or line numbers in an L0 diagram.
- Em-dash or en-dash anywhere.
- Any secret value, token, password, private URL, customer identifier, or internal hostname.

## 10. Review checklist

The validator covers the mechanical rules (run `node scripts/check-atlas.mjs --rules` for the full list). After it passes, check what it cannot judge:

- The map answers its title question from the diagram alone, and the chosen diagram type matches the question.
- The accent marks the answer or risky part, not decoration, and the focus survives grayscale without hue.
- Every drawn claim has a reference in the evidence line or the flowchart labels. No reference is a guess.
- Every code symbol in prose and in diagram labels is wrapped in backticks; every `path:line` reference stays bare.
- Every branch the question asks about is drawn as nodes or transitions, not hidden in a call order.
- No secret value appears in any label, note, or prose.
- No em-dash or en-dash appears anywhere.
