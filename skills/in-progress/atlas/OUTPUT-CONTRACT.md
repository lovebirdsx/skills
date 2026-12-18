# Output Contract

The report has two forms: an inline answer in the conversation, and an optional saved Markdown file. Both use the same order, the same sections, and the same evidence rules. The report is inline by default. Save a file only when the user asks.

## 1. Language

The report uses one language for everything the reader sees. The language follows the prose the user asked for. If that language is Chinese, the headings and structural labels are Chinese too; if it is English, they are English. Do not mix the two sets in one report.

| Element | Chinese | English |
| --- | --- | --- |
| Reading guide (code mode) | `## 如何阅读这张图谱` | `## How to read this atlas` |
| Map index (code mode) | `## 地图索引` | `## Map index` |
| Target header (diff mode) | `## 目标` | `## Target` |
| Code metadata | `**范围:**` `**提交:**` `**读者:**` `**图谱数:**` | `**Scope:**` `**Commit:**` `**Audience:**` `**Maps:**` |
| Diff metadata | `**对象:**` `**基线:**` `**变更:**` `**图谱数:**` | `**Object:**` `**Base:**` `**Change:**` `**Maps:**` |
| Map metadata | `**层级:**` `**类型:**` | `**Level:**` `**Type:**` |
| Takeaway | `**结论:**` | `**Takeaway:**` |
| Look for | `**看图要点:**` | `**Look for:**` |
| Evidence | `**证据:**` | `**Evidence:**` |
| Next | `**下一张:**` | `**Next:**` |
| Not covered | `## 未覆盖` | `## Not covered` |

Keep these in English in both sets: code identifiers, paths, symbols, commit subjects and SHAs, domain terms, Mermaid type names, and the level names (`L0`, `L1`, `L2`).

The map index header in code mode:

```text
| # | 问题 | 层级 | 类型 | 证据 |
```

```text
| # | Question | Level | Type | Evidence |
```

## 2. Map type field

Every map has a type field in this form:

```text
**类型:** <label> (<mermaid-type>)
**Type:** <label> (<mermaid-type>)
```

- `<label>` is a short localized label for the question shape. Use the canonical keys when they fit: `system-context`, `skeleton`, `sequence`, `state`, `layers`, `zoom`, `overview`, `call-chain`, `class`, `data`, or a clear localized label.
- `<mermaid-type>` is the Mermaid declaration token: `flowchart`, `sequenceDiagram`, `stateDiagram-v2`, `classDiagram`, `erDiagram`, `timeline`, `gantt`, `pie`, `mindmap`, `gitGraph`, and so on. It must match the first non-comment line of the Mermaid block.
- The label is localized with the report language; the parenthetical Mermaid type stays canonical English.

Examples:

| Canonical key | Chinese label | English label | Mermaid type examples |
| --- | --- | --- | --- |
| `system-context` | 系统上下文 | system-context | `flowchart` |
| `skeleton` | 骨架 | skeleton | `flowchart` |
| `overview` | 变更总览 | overview | `flowchart` |
| `call-chain` | 调用链 | call-chain | `flowchart` |
| `sequence` | 时序 | sequence | `flowchart`, `sequenceDiagram` |
| `state` | 状态 | state | `flowchart`, `stateDiagram-v2` |
| `layers` | 分层 | layers | `flowchart` |
| `zoom` | 放大 | zoom | `flowchart` |
| `class` | 结构 | class | `classDiagram` |
| `data` | 数据模型 | data | `erDiagram` |
| `timeline` | 时间线 | timeline | `timeline`, `gantt` |

## 3. Code mode report

The code report opens with a title and a metadata line, then a short reading guide, a map index, the map sections, and optional `Not covered`.

````markdown
# <Scope> atlas

<One sentence that says what this atlas explains and for whom.>

**范围:** <what is in scope> · **提交:** `<sha>` · **读者:** <audience> · **图谱数:** <n>

## 如何阅读这张图谱

1. 先读图，再读文字。
2. 每个流程步骤都在节点标签里带着 `path:line`。
3. 需要细节时再打开证据。图谱是索引，不是代码的替代品。

## 地图索引

| # | 问题 | 层级 | 类型 | 证据 |
| --- | --- | --- | --- | --- |
| 1 | <问题> | L0 | 系统上下文 (flowchart) | `src/index.ts:1-5` |

<a id="1"></a>
## 1. <问题>

**层级:** L0 · **类型:** 系统上下文 (flowchart)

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
    A["Name"]:::context
    B["Name"]:::accent
    A -->|"verb"| B
  end
  style CARD fill:#FFFFFF,stroke:#6B7280,stroke-width:1px
  linkStyle default stroke:#374151
```

**结论:** <一句话。>

**看图要点:**
1. `<label or symbol>` 展示了 <要观察什么>。

**证据:** `src/index.ts:1-5` (`main`)

**下一张:** [2. <下一问题>](#2)

<a id="not-covered"></a>
## 未覆盖

- <刻意省略的内容，带路径>。
````

Code mode rules:

- The title is `# <title>`.
- The metadata line carries `**范围:**`, `**提交:**`, `**读者:**`, and `**图谱数:**`, or the English set. If the tree was dirty when the report was generated, write `<sha>+dirty` in the commit field and mention the uncommitted scope in the intro.
- The report has at least 3 maps: one L0, one L1, and one or more L2. There is no upper cap.
- Every map has `**层级:**` with `L0`, `L1`, or `L2`, and `**类型:**` in the type field form.
- The map index has one row per map. Its question, level, type, and primary evidence reference match the map section.
- Each map heading has an explicit `<a id="N"></a>` anchor on the line before it. Each map heading is `## N. <question>`.
- One fenced `mermaid` block per map, and only one.
- `accTitle` is the heading, word for word. `accDescr` is one sentence that answers the question.
- `结论` (`Takeaway`) is one sentence. It states the answer, not what the map shows.
- `看图要点` (`Look for`) is optional. When present, use 0 to 3 items. Each item names a diagram label or symbol in backticks and says what to notice. When a label itself contains backticks, quote the symbol inside it rather than wrapping the whole label.
- `证据` (`Evidence`) is required and carries at least one repo-relative reference. The report header's commit pins the lines. Each reference is `path:line` or `path:start-end`, plus an optional symbol in parentheses.
- Write an explicit `<a id="N"></a>` anchor on the line before each `## N.` heading, and `<a id="not-covered"></a>` before `## 未覆盖` (`Not covered`) when that section is present. `下一张` (`Next`) points to the next map's anchor (`#2`). The last map's `下一张` link is optional; when `未覆盖` is present, it points to `#not-covered`.
- `未覆盖` (`Not covered`) is optional. When present, it lists the deliberate omissions, each with a path or code entry. An empty list means the report is pretending to be complete.
- Keep the report as short as the maps allow. If it grows, cut prose before cutting a map.

## 4. Diff mode report

The diff report opens with the target header, then the map sections and optional `Not covered`.

````markdown
## 目标

- **对象:** commit abc1234 <subject>
- **基线:** abc1234^
- **变更:** 12 files, +240/-31
- **图谱数:** <n>

<a id="1"></a>
## 1. <question>

**类型:** 变更总览 (flowchart)

```mermaid
<map>
```

**结论:** <one sentence answer>

**看图要点:**
1. `<label or symbol>` ...

**证据:** `src/a.ts:12-34`, `src/b.ts:5`

**下一张:** [2. <question>](#2)

<a id="2"></a>
## 2. <question>

...

<a id="not-covered"></a>
## 未覆盖

- <the paths, flows, or questions not traced>
````

Diff mode rules:

- The target header comes first. It records the target, base, change size, and map count.
- Each map has an anchor on the line before its heading: `<a id="N"></a>`.
- Each map heading is `## N. <question>`. The question ends with `?` or `？`.
- Each map has a type field in the form `<label> (<mermaid-type>)`.
- Each map has exactly one Mermaid block.
- Each map has a takeaway and evidence. `看图要点` is optional but usually useful.
- Every map except the last has a next link. The last map's next link is optional; when `未覆盖` is present, it points to `#not-covered`.
- `未覆盖` is optional. When present, it has at least one item naming a path, flow, or reason. For a one-file change, one honest item is enough.
- The map list has at least 1 map. There is no upper cap.
- Do not paste diff hunks. Cite paths and line ranges.
- Do not include a table of contents, a summary of the diff, or a refactor proposal.
- Do not include a code review verdict. This atlas explains; it does not approve or reject.

### Diff header fields

| Field | Chinese | English | Content |
| --- | --- | --- | --- |
| Object | `**对象:**` | `**Object:**` | `commit <sha> <subject>`, `range <base>..<head>`, or `worktree @ <sha>+dirty` |
| Base | `**基线:**` | `**Base:**` | The compare point, or `worktree @ <sha>+dirty` |
| Change | `**变更:**` | `**Change:**` | `<n> files, +<added>/-<removed>` |
| Maps | `**图谱数:**` | `**Maps:**` | `<n> 张` or `<n> maps` |

- For a merge commit, keep the `commit` prefix and say `commit <sha> (merge, first-parent diff)` in the object field.
- For a shallow clone fallback, say `two-dot fallback` in the base field.
- If a large module was folded into one map and `未覆盖` is present, list its unshown internals there.

## 5. Clickable references

- Wrap code identifiers in backticks in prose and in every Mermaid label: flowchart node labels, edge labels, subgraph titles, sequence participant aliases, messages, notes, state labels and transitions, and class relation labels and notes.
- Examples: `` EREG["`EditorServiceRegistration`<br/>收集 `clientChannelServices`"] ``, `` CH -->|"写入 `clientChannelServices`"| EREG ``, `` subgraph SYS["`EngineServicesRegistry` 边界"] ``, and in prose `` `getService` ``.
- Backticks hold an identifier, a qualified name (`Foo.bar`), or a call (`run()`, `Foo.bar('x')`), not prose. They are markup and do not count toward label width limits.
- Keep `path:line` and `path:start-end` bare so they become file links; place backticks around symbols, not around the file reference.
- A symbol-only node may keep the whole-label form, for example `` Id["`HostDialogs`"] ``. Inline backticks in composite flowchart labels need a current Universe Editor; older renderers may show the backticks as text and skip the link. Keep the backticks.
- Every `看图要点` (`Look for`) item names a diagram label or symbol in backticks. When a label itself contains backticks, quote the individual symbols rather than the whole label.

## 6. Evidence line

- Write evidence as backticked references separated by commas: `` `src/a.ts:12-34`, `src/b.ts:5` ``.
- A reference may carry a symbol after it in parentheses: `` `src/a.ts:12-34` (`parse`) ``.
- In code mode, the full repo-relative path with a line or range is required. The header commit pins it.
- In diff mode, use the repo-relative path in the evidence line. Append `@base`, `@head`, or `@worktree` when the reference points to a revision other than the default. Old behavior: `src/a.ts:12-34@base`. Worktree current file: `src/a.ts:12-34`. Worktree deleted file: `src/a.ts:12-34@base`.
- In code mode, every evidence reference needs a line or line range. In diff mode, a file path without a line is allowed only in the overview map.
- Every map has at least one evidence reference. There is no upper cap.
- Use the repo-relative path in the evidence line. Use the shortest unambiguous file name in a flowchart label.
- Every reference must resolve at the stated revision. If you cannot verify it, remove the claim or note it in `未覆盖` when that section is present.
- No separate evidence file or evidence table. The report carries the evidence.

## 7. Saved file

Save only when the user asks.

- Path: the user's path when given; otherwise `atlas/<slug>.md` at the repo root.
- Slug: kebab-case, 2 to 5 words, naming the scope or change, not the date. Example: `parser-validation`, not `atlas-2026-12-14`.
- Do not write into an existing file or directory without asking.
- A saved file is self-contained and uses the same sections as the inline report.

## 8. Redaction and safety

- Never include a token, password, private URL, customer name, internal hostname, or secret value.
- If the change contains a secret, say that a value was redacted and name the file and key. Recommend rotation.
- Do not include external links, images, or executable content in the report.
- Do not paste a diff hunk into a Mermaid label or the prose.

## 9. Limits

| Item | Limit |
| --- | --- |
| Maps | Code mode 3 or more (L0, L1, one or more L2); diff mode 1 or more; no upper cap |
| Nodes, participants, messages, states, transitions, classes, relations, members, notes | No count limit |
| Flowchart main-axis ranks | 6 |
| Flowchart widest rank | 4 nodes side by side |
| Flowchart label line width | 40 units, 24 for a decision (a CJK character counts as 2; backticks do not count) |
| Flowchart shape kinds | 3 |
| Flowchart accent | Exactly 1 |
| Evidence references | At least 1 per map; no upper cap |
| Look-for items | 0 to 3 when present |

## 10. Done when

`node scripts/check-atlas.mjs --rules` lists every mechanical check. The draft passes with zero errors, every warning is fixed or explained, and:

- One language runs through the report: prose, headings, field labels, and map type labels match, while technical terms and level names stay in English.
- Code identifiers in prose and diagram labels are backticked; `path:line` references stay bare.
- The diagram is still readable in grayscale, and no part relies on color alone.
- `未覆盖`, if present, is non-empty and honest.
- No placeholders, no em-dash or en-dash, no secret value, no raw diff hunk, no external link, no refactor proposal.
- If the user asked to save, the file exists and the absolute path is reported.
