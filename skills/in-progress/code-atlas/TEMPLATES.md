# Mermaid Templates

Every map is a `flowchart` in a fenced `mermaid` block. Start every diagram with the shared block below, then pick one layout and replace the placeholder labels. Keep the palette, the accessibility fields, and the one-node-per-line style.

The six section names below are canonical type keys. A Chinese atlas writes the README type labels `系统上下文`, `骨架`, `时序`, `状态`, `分层`, `放大`; an English atlas writes the canonical keys.

## Shared block

Copy this block into every diagram. The `%%{init}%%` line forces the light theme and the system font. The eight `classDef` lines are the only allowed colors. The block starts with `TB`; switch to `LR` only for a 4-rank flow with short labels.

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
  %% nodes and edges go here
```

## White card

Wrap the nodes, inner subgraphs, and edges of every map in one outer card. The card is the diagram's own canvas, so it stays white when the page is dark or when the renderer ignores the shared `init` block.

```text
subgraph CARD[" "]
  direction TB
  %% nodes, inner subgraphs, and edges go here
end
style CARD fill:#FFFFFF,stroke:#6B7280,stroke-width:1px
linkStyle default stroke:#374151
```

- Use the exact card ID `CARD` and a single-space label. The card is not a node and does not count toward the node budget.
- The first line inside the card is `direction` with the same value as the `flowchart` line: `LR`, `RL`, `TD`, or `TB`.
- Put every node and every edge inside the card. Inner subgraphs such as `SYS`, `SOURCE`, or `ZOOM` go inside it too.
- `style CARD` uses the white fill and the context stroke, so the card has a light border on a white page.
- `linkStyle default stroke:#374151` must be the last line. It forces edge lines dark. It does not set the edge label color or background.
- The shared `init` block sets the base theme, so edge labels get a white pill with dark text. If a renderer ignores `init` and uses a dark theme, the pill follows the host theme; Mermaid flowchart syntax has no per-edge label background.
- Keep the shared `init` line. The card is the fallback for renderers that ignore or override it.

## Layout

- Keep the main axis at six ranks or fewer. A rank holds at most four nodes side by side. In an `LR` or `RL` card a rank is a column; in a `TB` or `TD` card a rank is a row. If the chain needs a seventh rank or a fifth node in one rank, split the map or change the outer direction.
- Choose the orientation from the reading column. A 5 or 6 rank chain with wide labels (paths, line ranges, Chinese phrases) is a vertical chain: `TB` or `TD`. A horizontal `LR` or `RL` chain is for 4 ranks or fewer with short labels. A long horizontal chain scales down until the 16px font drops below 11px; a vertical chain fits the column at nearly full size.
- Keep every label line inside its width budget: 40 units for a node, 24 for a decision. One CJK character counts as 2 units; any other character counts as 1. A line over budget becomes a wide node, and a wide node scales the whole map down. Use the shortest unambiguous file name plus the line (`ShowTimelineConfigOperation.ts:304-313`); the full path belongs in the `代码入口` (`Code entry`).
- A decision node carries the question only: two lines at most, no `path:line`. A diamond grows with its text on both diagonals, so a code reference inside one enlarges the whole map. Put the reference on the step node before the decision.
- A self-contained subgraph with three or more nodes runs perpendicular to the outer flow. Under an `LR` or `RL` card, use `direction TB` or `TD`; under a `TB` or `TD` card, use `direction LR` or `RL`.
- A boundary with three or more internal parts is collapsed to one node and moved to a zoom map. Mermaid may ignore a subgraph's `direction` when edges cross its boundary, so changing the inner direction alone may not narrow the map. Verify the render.
- Do not fix a wide map by shrinking spacing. Change the direction or split the map.

Syntax:

- Node: `id["text"]:::class`, `id(("text")):::class`, `id(["text"]):::class`, `id{"text"}:::class`, `id[("text")]:::class`.
- Edge: `A -->|"verb"| B`, `A -.->|"async"| B`, `A ==>|"main path"| B`.
- Card: `subgraph CARD[" "]`, then `direction <same as the flowchart>`, then the body and `end`, then `style CARD fill:#FFFFFF,stroke:#6B7280,stroke-width:1px` and `linkStyle default stroke:#374151`.
- Inner subgraph: `subgraph ID["text"] ... end`, then `style ID fill:#FFFFFF,stroke:#6B7280,stroke-width:1px`.
- Flow steps: `id["Name<br/>file.ts:12-34 · action"]:::class`, with a step number in the edge label.
- Every node has a class. Every edge has a label. Every flow map has 3 to 6 `path:line` references.

## 1. system-context

L0. 5 to 7 nodes. No file names or line numbers. The boundary subgraph uses the red `boundary` color. The external system is dashed. The answer to the question is the accent node. A boundary with three or more internal parts belongs in a zoom map. At L0, collapse it to one node. Mermaid may ignore a subgraph's `direction` when edges cross its boundary, so an inner direction may not narrow a boundary that connects to outside nodes. Verify the render. The vertical spine keeps the wide labels at full size.

```mermaid
%%{init: {'theme':'base','themeVariables':{'fontFamily':'Segoe UI, Microsoft YaHei, PingFang SC, Noto Sans CJK SC, sans-serif','fontSize':'16px','primaryColor':'#FFFFFF','primaryTextColor':'#1A1A1A','primaryBorderColor':'#4B5563','lineColor':'#374151','tertiaryColor':'#F9FAFB'}}}%%
flowchart TB
  accTitle: <question>
  accDescr: <one sentence answer>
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
  C(("贡献者")):::context
  subgraph SYS["系统边界"]
    direction LR
    S["核心系统<br/>负责什么"]:::context
    CS["变更声明<br/>patch / minor"]:::context
  end
  GH["GitHub Actions<br/>check + release"]:::external
  PUB["输出 · 已发布版本<br/>version + tag"]:::accent
  CON["消费者<br/>安装已发布版本"]:::context
  C -->|"编辑"| S
  S -->|"声明"| CS
  CS -->|"推送 PR"| GH
  GH -->|"发布"| PUB
  PUB -->|"提供"| CON
  style SYS fill:#FFFFFF,stroke:#B91C1C,stroke-width:2px
  end
  style CARD fill:#FFFFFF,stroke:#6B7280,stroke-width:1px
  linkStyle default stroke:#374151
```

## 2. skeleton

L1. 6 to 8 nodes. One spine, 3 to 6 code references. The accent marks the fan-out or the place a new maintainer would get wrong. Use `==>` for the spine and `flowchart TB` so the wide labels stay at full size. A 6-rank vertical chain fits the reading column. If it needs a seventh rank, split the map.

```mermaid
%%{init: {'theme':'base','themeVariables':{'fontFamily':'Segoe UI, Microsoft YaHei, PingFang SC, Noto Sans CJK SC, sans-serif','fontSize':'16px','primaryColor':'#FFFFFF','primaryTextColor':'#1A1A1A','primaryBorderColor':'#4B5563','lineColor':'#374151','tertiaryColor':'#F9FAFB'}}}%%
flowchart TB
  accTitle: <question>
  accDescr: <one sentence answer>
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
  SKILL["SKILL.md<br/>frontmatter"]:::context
  REG["Registration<br/>CLAUDE.md:9-21"]:::accent
  PR["PR + frontmatter CI<br/>check.yml:27-28"]:::context
  MAIN["main<br/>merge"]:::context
  REL["release.yml:29-33<br/>changesets/action"]:::external
  OUT["输出 · Version PR<br/>package.json:13"]:::output
  SKILL ==>|"1. 注册"| REG
  REG ==>|"2. 提 PR 并检查"| PR
  PR ==>|"3. 合并"| MAIN
  MAIN ==>|"4. 发布"| REL
  REL ==>|"5. 开 PR"| OUT
  end
  style CARD fill:#FFFFFF,stroke:#6B7280,stroke-width:1px
  linkStyle default stroke:#374151
```

## 3. sequence

L2. 5 to 9 nodes. Use `flowchart TD` and number every edge. A rules question needs the rules as visible nodes, not only a call order. Branches are dashed edges to a `boundary` or `rule` node.

```mermaid
%%{init: {'theme':'base','themeVariables':{'fontFamily':'Segoe UI, Microsoft YaHei, PingFang SC, Noto Sans CJK SC, sans-serif','fontSize':'16px','primaryColor':'#FFFFFF','primaryTextColor':'#1A1A1A','primaryBorderColor':'#4B5563','lineColor':'#374151','tertiaryColor':'#F9FAFB'}}}%%
flowchart TD
  accTitle: <question>
  accDescr: <one sentence answer>
  classDef accent fill:#C7D2FE,stroke:#3730A3,stroke-width:2px,color:#1A1A1A
  classDef context fill:#F9FAFB,stroke:#6B7280,stroke-width:1px,color:#1A1A1A
  classDef external fill:#FFFFFF,stroke:#374151,stroke-width:1px,stroke-dasharray:6 3,color:#1A1A1A
  classDef boundary fill:#FCA5A5,stroke:#B91C1C,stroke-width:2px,color:#1A1A1A
  classDef async fill:#FDE68A,stroke:#92400E,stroke-width:1px,stroke-dasharray:6 3,color:#1A1A1A
  classDef data fill:#A5F3FC,stroke:#155E75,stroke-width:1px,color:#1A1A1A
  classDef output fill:#86EFAC,stroke:#166534,stroke-width:2px,color:#1A1A1A
  classDef rule fill:#FFFFFF,stroke:#B91C1C,stroke-width:1px,color:#B91C1C
  subgraph CARD[" "]
  direction TD
  CI["check.yml:27-28<br/>npm run check-frontmatter"]:::context
  CHK["check-frontmatter.mjs:27<br/>parseDocument"]:::accent
  SKILL["SKILL.md<br/>frontmatter"]:::context
  PARSE["拒绝 · 坏 YAML / 重复 key<br/>check-frontmatter.mjs:27"]:::rule
  RULE{"必填字段非空?"}:::accent
  OK["输出 · 退出 0"]:::output
  FAIL["拒绝 · 退出 1<br/>check-frontmatter.mjs:42-43"]:::boundary
  CI -->|"1. 运行"| CHK
  CHK -->|"2. 读取"| SKILL
  SKILL -->|"3. 解析"| RULE
  CHK -.->|"解析失败"| PARSE
  PARSE -.->|"退出 1"| FAIL
  RULE -->|"4. 是"| OK
  RULE -.->|"5. 否"| FAIL
  end
  style CARD fill:#FFFFFF,stroke:#6B7280,stroke-width:1px
  linkStyle default stroke:#374151
```

## 4. state

L2. 5 to 9 nodes. Use stadium nodes for states, a diamond for a guard, and a `boundary` node for the failure state. Use `flowchart TB` so the state names and line references stay at full size. The accent marks the state or guard the question is about.

```mermaid
%%{init: {'theme':'base','themeVariables':{'fontFamily':'Segoe UI, Microsoft YaHei, PingFang SC, Noto Sans CJK SC, sans-serif','fontSize':'16px','primaryColor':'#FFFFFF','primaryTextColor':'#1A1A1A','primaryBorderColor':'#4B5563','lineColor':'#374151','tertiaryColor':'#F9FAFB'}}}%%
flowchart TB
  accTitle: <question>
  accDescr: <one sentence answer>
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
  IDLE(["idle<br/>src/job.ts:10"]):::context
  RUN(["running<br/>src/job.ts:20-30"]):::accent
  CHECK{"check ok?"}:::context
  DONE(["输出 · done<br/>src/job.ts:40"]):::output
  FAIL(["failed<br/>src/job.ts:50"]):::boundary
  IDLE -->|"start"| RUN
  RUN -->|"check"| CHECK
  CHECK -->|"yes"| DONE
  CHECK -.->|"no"| FAIL
  FAIL -.->|"retry"| RUN
  end
  style CARD fill:#FFFFFF,stroke:#6B7280,stroke-width:1px
  linkStyle default stroke:#374151
```

## 5. layers

L2. 5 to 9 nodes. Use `flowchart TB` and one subgraph per layer. The arrow runs through the layers. The accent marks the source of truth; the async or check path is dashed.

```mermaid
%%{init: {'theme':'base','themeVariables':{'fontFamily':'Segoe UI, Microsoft YaHei, PingFang SC, Noto Sans CJK SC, sans-serif','fontSize':'16px','primaryColor':'#FFFFFF','primaryTextColor':'#1A1A1A','primaryBorderColor':'#4B5563','lineColor':'#374151','tertiaryColor':'#F9FAFB'}}}%%
flowchart TB
  accTitle: <question>
  accDescr: <one sentence answer>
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
  subgraph SOURCE["事实源"]
    direction LR
    PKG["package.json:3<br/>version"]:::accent
  end
  subgraph SYNC["同步"]
    direction LR
    SCRIPT["sync-plugin-version.mjs:15-18<br/>targets"]:::context
  end
  subgraph WRITE["写入"]
    direction LR
    PLUG["plugin.json<br/>version"]:::output
    MKT["marketplace.json<br/>plugins[0].version"]:::output
  end
  CHECK["--check<br/>sync-plugin-version.mjs:32-52"]:::async
  FAIL["拒绝 · 退出 1"]:::boundary
  PKG ==>|"1. 读取"| SCRIPT
  SCRIPT ==>|"2. 写入"| PLUG
  SCRIPT ==>|"3. 写入"| MKT
  SCRIPT -.->|"同一脚本"| CHECK
  CHECK -.->|"版本漂移"| FAIL
  style SOURCE fill:#FFFFFF,stroke:#6B7280,stroke-width:1px
  style SYNC fill:#FFFFFF,stroke:#6B7280,stroke-width:1px
  style WRITE fill:#FFFFFF,stroke:#6B7280,stroke-width:1px
  end
  style CARD fill:#FFFFFF,stroke:#6B7280,stroke-width:1px
  linkStyle default stroke:#374151
```

## 6. zoom

L2. 5 to 9 nodes. The subgraph is the parent frame. The internal parts carry the code references. A sibling or external node keeps the context visible without an edge into the subgraph. A frame with three or more nodes uses the perpendicular direction as a hint. If callers cross the frame, Mermaid may ignore it; choose the outer direction for the whole map.

```mermaid
%%{init: {'theme':'base','themeVariables':{'fontFamily':'Segoe UI, Microsoft YaHei, PingFang SC, Noto Sans CJK SC, sans-serif','fontSize':'16px','primaryColor':'#FFFFFF','primaryTextColor':'#1A1A1A','primaryBorderColor':'#4B5563','lineColor':'#374151','tertiaryColor':'#F9FAFB'}}}%%
flowchart LR
  accTitle: <question>
  accDescr: <one sentence answer>
  classDef accent fill:#C7D2FE,stroke:#3730A3,stroke-width:2px,color:#1A1A1A
  classDef context fill:#F9FAFB,stroke:#6B7280,stroke-width:1px,color:#1A1A1A
  classDef external fill:#FFFFFF,stroke:#374151,stroke-width:1px,stroke-dasharray:6 3,color:#1A1A1A
  classDef boundary fill:#FCA5A5,stroke:#B91C1C,stroke-width:2px,color:#1A1A1A
  classDef async fill:#FDE68A,stroke:#92400E,stroke-width:1px,stroke-dasharray:6 3,color:#1A1A1A
  classDef data fill:#A5F3FC,stroke:#155E75,stroke-width:1px,color:#1A1A1A
  classDef output fill:#86EFAC,stroke:#166534,stroke-width:2px,color:#1A1A1A
  classDef rule fill:#FFFFFF,stroke:#B91C1C,stroke-width:1px,color:#B91C1C
  subgraph CARD[" "]
  direction LR
  subgraph ZOOM["<module name>"]
    direction TB
    A["part A<br/>path:12-20"]:::accent
    B["part B<br/>path:22-30"]:::context
    C["输出 · part C<br/>path:32-40"]:::output
  end
  CTX["sibling module<br/>context"]:::context
  EXT["external caller"]:::external
  EXT -->|"calls"| A
  A -->|"uses"| B
  B -->|"returns"| C
  CTX -.->|"also calls"| B
  end
  style CARD fill:#FFFFFF,stroke:#6B7280,stroke-width:1px
  linkStyle default stroke:#374151
```

## Fill-in checklist

- Replace `accTitle` with the section heading, word for word.
- Replace `accDescr` with one sentence that answers the question.
- Wrap every node, inner subgraph, and edge in the outer `subgraph CARD[" "]` block.
- Put `direction <LR|RL|TD|TB>` as the first line inside the card, matching the `flowchart` line.
- Keep the main axis at six ranks or fewer and every rank to four nodes or fewer. A 5 or 6 rank chain with wide labels is vertical (`TB` or `TD`); `LR` or `RL` is for 4 ranks or fewer with short labels.
- Keep every label line within 40 units (a CJK character counts as 2), and every decision line within 24. Use the shortest unambiguous file name in the diagram; the full path goes in the `代码入口` (`Code entry`).
- Give a decision node the question only, two lines at most, and no `path:line`.
- Give every self-contained subgraph with three or more nodes the perpendicular direction. Collapse a boundary with three or more parts and move them to a zoom map.
- End the block with `style CARD fill:#FFFFFF,stroke:#6B7280,stroke-width:1px` and `linkStyle default stroke:#374151`. The `linkStyle` line is last.
- Keep all eight `classDef` lines. Do not add a ninth class.
- Give every node a class. Give every edge a label.
- Put `path:line` or `path:start-end` in the label of every flow step.
- Use the code's own names for functions, scripts, jobs, and states.
- Write node labels, edge labels, and subgraph titles in the atlas language. Keep code identifiers, paths, and enum values in English.
- Draw every branch. A dashed edge is not a substitute for a label.
- Check the node count against the layer budget.
- Check the code reference count: 3 to 6 for a flow map, 0 for L0, 0 to 3 for zoom.
- Convert the diagram to grayscale. If two parts blur together, change the shape or the label.
- Remove any node or edge the answer does not need.
