# Output Contract

The atlas is one plain file. The reader opens `README.md`; every map is a Mermaid `flowchart` embedded in that file. No SVG, no HTML, no build step, no external assets, no separate evidence table.

## Language

The atlas uses one language for everything the reader sees. The language follows the prose the user asked for. If that language is Chinese, the headings and structural labels are Chinese too; if it is English, they are English. Do not mix the two sets in one atlas.

| Element | Chinese | English |
| --- | --- | --- |
| Reading guide | `## 如何阅读这张图谱` | `## How to read this atlas` |
| Map index | `## 地图索引` | `## Map index` |
| Metadata | `**范围:**` `**提交:**` `**读者:**` `**地图数:**` | `**Scope:**` `**Commit:**` `**Audience:**` `**Maps:**` |
| Map metadata | `**层级:**` `**类型:**` | `**Level:**` `**Type:**` |
| Map type | `系统上下文` `骨架` `时序` `状态` `分层` `放大` | `system-context` `skeleton` `sequence` `state` `layers` `zoom` |
| Takeaway | `**结论:**` | `**Takeaway:**` |
| Look for | `**看图要点:**` | `**Look for:**` |
| Code entry | `**代码入口:**` | `**Code entry:**` |
| Next | `**下一张:**` | `**Next:**` |
| Not covered | `## 未覆盖` | `## Not covered` |

The map index header:

```text
| # | 问题 | 层级 | 类型 | 代码入口 |
```

```text
| # | Question | Level | Type | Code entry |
```

Keep these in English in both sets: code identifiers, paths, symbols, commit subjects and SHAs, domain terms, and the level names (`L0`, `L1`, `L2`). The product name `code atlas` stays in the README title.

The six map type names are localized. A Chinese atlas writes `系统上下文`, `骨架`, `时序`, `状态`, `分层`, `放大`; an English atlas writes the canonical keys. The validator maps the label back to its canonical key before it checks layout.

The validator detects the language from the README prose and selects the matching set. A Chinese atlas that uses English headings or field labels fails with a mixed-language error, and the reverse is also true. A type label from the other language fails as an invalid Type.

## Directory

```
<repo>/atlas/<scope-slug>/
  README.md
```

- Pick the output directory from the user's request. If none was given, follow the repo's existing explainer convention. If there is none, use `atlas/<scope-slug>/` at the repo root.
- Never write into an existing atlas directory. If it exists, ask for a new scope slug or a new parent.
- `scope-slug` is kebab-case, 2 to 5 words, and names the system or flow, not the output (`skill-release`, not `code-atlas-2026`).
- 3 to 8 maps. Default 5. Settle the map list before drawing; do not wait for a user approval step.
- The directory contains only `README.md`. No `.svg`, no images, no build files, no evidence file.

## README

The README is the reading path and the whole atlas. It should take under ten minutes to read end to end.

````markdown
# <Scope> code atlas

<一句话说明这张图谱解释什么、给谁看。>

**范围:** <范围内包含什么> · **提交:** `<sha>` · **读者:** <读者> · **地图数:** <n>

## 如何阅读这张图谱

1. 先读图，再读文字。
2. 每个流程步骤都在节点标签里带着 `path:line`。
3. 需要细节时再打开代码入口。图谱是索引，不是代码的替代品。

## 地图索引

| # | 问题 | 层级 | 类型 | 代码入口 |
| --- | --- | --- | --- | --- |
| 1 | <问题> | L0 | 系统上下文 | `path:12-34` (`Symbol`) @ `<sha>` |

<a id="1"></a>
## 1. <问题>

**层级:** L0 · **类型:** 系统上下文

```mermaid
%%{init: {'theme':'base','themeVariables':{'fontFamily':'Segoe UI, Microsoft YaHei, PingFang SC, Noto Sans CJK SC, sans-serif','fontSize':'16px','primaryColor':'#FFFFFF','primaryTextColor':'#1A1A1A','primaryBorderColor':'#4B5563','lineColor':'#374151','tertiaryColor':'#F9FAFB'}}}%%
flowchart TB
  accTitle: <问题>
  accDescr: <一句话答案。>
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
    A["Name<br/>file.ts:12-34"]:::context
    B["Name<br/>file.ts:40-48"]:::accent
    A -->|"verb"| B
  end
  style CARD fill:#FFFFFF,stroke:#6B7280,stroke-width:1px
  linkStyle default stroke:#374151
```

**结论:** <一句话。>

**看图要点:**
1. `<node label>` 展示了 <要观察什么>。
2. `<node label>` 展示了 <要观察什么>。

**代码入口:** `path:12-34` (`Symbol`) @ `<sha>`

**下一张:** [2. <下一问题>](#2)

<a id="not-covered"></a>
## 未覆盖

- <刻意省略的内容，带代码入口>
````

Rules:

- The heading is the question. Use the same words as `accTitle` and the map index row.
- The metadata line carries `**层级:**` and `**类型:**` in a Chinese atlas, or `**Level:**` and `**Type:**` in an English one. Level is `L0`, `L1`, or `L2`. Type is one of `系统上下文`, `骨架`, `时序`, `状态`, `分层`, `放大` in a Chinese atlas, or `system-context`, `skeleton`, `sequence`, `state`, `layers`, `zoom` in an English one.
- If the working tree was dirty when the atlas was generated, write `<sha>+dirty` in the commit field and mention the uncommitted scope in the intro.
- One fenced `mermaid` block per map, and only one. No image links, no `.svg`, no `<svg>`.
- Every map wraps all nodes, inner subgraphs, and edges in one outer `subgraph CARD[" "]` block, then ends with `style CARD fill:#FFFFFF,stroke:#6B7280,stroke-width:1px` and `linkStyle default stroke:#374151`. The card label is one space; the card is not a node and does not count toward the node budget.
- The first line inside the card is `direction` with the same value as the `flowchart` line: `LR`, `RL`, `TD`, or `TB`. Without it, Mermaid may lay the card out top-to-bottom and change the intended layout.
- The main axis has six ranks or fewer, and a rank holds at most four nodes side by side. A self-contained subgraph with three or more nodes runs perpendicular to its parent: `TB` or `TD` under `LR` or `RL`, and `LR` or `RL` under `TB` or `TD`. A boundary with three or more internal parts is collapsed to one node or moved to a zoom map; Mermaid may ignore a subgraph's `direction` when edges cross its boundary, so verify the render.
- Every label line is within 40 width units, and every decision line within 24. A CJK character counts as 2; any other character counts as 1. A diagram code reference uses the shortest unambiguous file name plus the line; the full path belongs in the `代码入口` (`Code entry`) line. A decision node carries the question only, two lines at most, with no `path:line`.
- A map with a cycle (a retry or loop edge) has no reliable rank estimate. The validator skips the widest-rank check; check the render by hand.
- The `linkStyle` line is the last line of the Mermaid block. It forces edge lines dark without overriding the host theme's edge label color, so labels stay readable in light and dark themes.
- The Mermaid block starts with the shared `%%{init}%%` line, then a `flowchart` declaration, then `accTitle` and `accDescr`.
- `accTitle` is the heading, word for word. `accDescr` is one sentence that answers the question.
- Copy all eight `classDef` lines from [TEMPLATES.md](TEMPLATES.md). No other color is allowed.
- Every node has a class. At least one node uses `accent`. Every edge has a label.
- Node count: L0 is 5 to 7, L1 is 6 to 8, L2 is 5 to 9.
- Code references in the diagram: L0 has none; L1 and L2 maps of type `sequence`, `state`, or `layers` (`时序`, `状态`, `分层` in Chinese) have 3 to 6; L2 `zoom` (`放大`) has 0 to 3. Each reference is `path:line` or `path:start-end` inside a node label.
- `结论` (`Takeaway`) is one sentence. It states the answer, not what the map shows.
- `看图要点` (`Look for`) has 0 to 3 numbered items. Each item names a node label in backticks and says what to notice. If the map title asks what a check rejects or allows, the items name the cases and the diagram shows them.
- `代码入口` (`Code entry`) is a repo-relative path with a line or line range, a symbol name, and the short commit SHA: `path:12` or `path:12-34`. The commit pins the lines.
- Write an explicit `<a id="N"></a>` anchor on the line before each `## N.` heading, and `<a id="not-covered"></a>` before `## 未覆盖` (`Not covered`). `下一张` (`Next`) points to the next map's anchor (`#2`); the last map points to `#not-covered`.
- `未覆盖` (`Not covered`) is mandatory and lists 3 to 6 deliberate omissions, each with a code entry. A file entry carries a line or line range; a whole directory can stay a directory. An empty list means the atlas is pretending to be complete.
- The README is 280 lines or fewer. If it grows, cut prose, not maps.
- The atlas uses one language for prose, headings, field labels, and map type labels, following `## Language`. Code identifiers, paths, symbols, commit subjects, domain terms, and level names stay in English.
- No Mermaid `click`, `href`, external URL, image, `<script>`, or HTML other than `<br/>`.
- No em-dash or en-dash.

## Evidence

There is no separate evidence file. The README carries the evidence:

- Every flow step's node label carries the shortest unambiguous file name plus the line or line range.
- Every map's `代码入口` (`Code entry`) carries the full repo-relative path, the line or line range, the symbol, and the commit SHA.
- The map index repeats the code entry so the reader can jump to the code without scanning the section.
- If docs and code disagree, code wins. Note the conflict in the map's takeaway if it matters; do not edit the docs.
- Never write a secret value, token, private URL, customer name, or internal hostname into a node label or the README. Cite the config key or path instead.
- If a claim cannot be tied to a code location at the pinned commit, it does not go in a diagram.

## Map metadata

The Mermaid block carries the visual metadata. The README metadata line carries the validation metadata. Both must agree:

| Field | Chinese README | English README | Mermaid | Map index |
| --- | --- | --- | --- | --- |
| Question | `## N. <问题>` | `## N. <question>` | `accTitle:` | Question column |
| Level | `**层级:**` | `**Level:**` | none | Level column |
| Type | `**类型:** 系统上下文` | `**Type:** system-context` | none | Type column |
| Code entry | `**代码入口:**` | `**Code entry:**` | `path:line` labels | Code entry column |

## Limits

| Item | Limit |
| --- | --- |
| Maps | 3 to 8, default 5 |
| Nodes per map | 5 to 9, layer budgets in `STORYBOARD.md` |
| Main-axis ranks | 6 |
| Widest rank | 4 nodes side by side |
| Label line width | 40 units, 24 for a decision (a CJK character counts as 2) |
| Subgraph direction | perpendicular for self-contained 3+ nodes; collapse or zoom a 3+ part boundary |
| Flow code references | 3 to 6 per flow map |
| Mermaid block | 60 lines |
| README | 280 lines |

## Done when

- The directory contains only `README.md`.
- The README has the map index, one section per map, and `未覆盖` (`Not covered`).
- Every map heading has `<a id="N"></a>` on the line before it, and `## 未覆盖` (`Not covered`) has `<a id="not-covered"></a>`, so the `下一张` (`Next`) links resolve in any Markdown renderer.
- Every map has a question, a level, a type, a Mermaid diagram, a takeaway, a code entry with a line or line range, and a next link.
- Every Mermaid diagram has `accTitle`, `accDescr`, all eight palette classes, one accent, and a node and edge count inside the budget.
- Every Mermaid diagram wraps its content in the outer `CARD` subgraph, puts a matching `direction` first inside the card, uses the exact card style, and ends with `linkStyle default stroke:#374151`.
- Every map keeps its main axis at six ranks or fewer and each rank to four nodes or fewer. A self-contained subgraph with three or more nodes is perpendicular; a boundary with three or more internal parts is collapsed or moved to a zoom map.
- Every label line is within 40 units, every decision line within 24, and no decision node carries a `path:line`.
- Every L1 map and every L2 map of type `sequence`, `state`, or `layers` (`时序`, `状态`, `分层`) has 3 to 6 `path:line` references in its diagram.
- Every code entry and every diagram `path:line` reference verifies at the pinned commit when the validator is run with `--repo`.
- The atlas opens from the file system with no server and no network.
- One language runs through the README: prose, headings, field labels, and map type labels match, while technical terms and level names stay in English.
- The diagram is still readable in grayscale, and no part relies on color alone.
- No placeholders, no em-dash or en-dash.
