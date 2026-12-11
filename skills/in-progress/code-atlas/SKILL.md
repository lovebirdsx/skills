---
name: code-atlas
description: Turn a codebase into a short, layered Markdown atlas with embedded Mermaid maps and a reading guide.
disable-model-invocation: true
---

# Code Atlas

An **atlas** is a small set of maps at different zoom levels. Each map answers one question. The atlas is an index into the code, not a second documentation set.

Read the code, its docs, and its history, then produce 3 to 8 Mermaid maps inside a single `README.md`. The reader should understand the system's purpose, boundary, main flow, and core mechanisms in one sitting, then open the code for depth.

Every map is a `flowchart` embedded in the Markdown. There are no SVG files. The README is the whole atlas, and it carries the evidence.

Write the atlas in the user's language. Headings, field labels, map type labels, and node labels follow it; code identifiers, paths, level names, and enum values stay in English.

This skill explains the system as it is. It does not propose refactors, rewrite docs, or edit code.

## The atlas

| Level | Question | Shows | Nodes |
| --- | --- | --- | --- |
| L0 | What is this system, and where does it end? | boundary as one node, actor, external systems, core output | 5 to 7 |
| L1 | What are the main parts, and how does work move? | modules, primary flow, secondary paths | 6 to 8 |
| L2 | How does this one mechanism work? | one mechanism per map | 5 to 9 |

- Default 5 maps: one L0, one L1, and three L2.
- Hard cap 8. When a system needs more, split the scope instead of adding maps.
- L0 has no internal modules or file names. If the boundary has three or more internal parts, draw it as one node and move the parts to a zoom map. L1 is the reading spine. L2 picks mechanisms that would cause a wrong change if left unexplained.
- Every map must answer its title question from the diagram alone. If it needs a paragraph, redraw or cut it.
- A question about rules (what does X reject, allow, or require?) needs the rules drawn as nodes on the flow or state they decide. A call sequence with a callout number is not an answer.

## Process

### 1. Scope

- Name the system or flow and the reader. If the user gave a scope, use it. Otherwise read the top-level README, manifests, and recent `git log` to propose one; state the scope and why.
- Choose the output directory: the user's path, the repo's explainer convention, or `atlas/<scope-slug>/` at the repo root. Never write into an existing atlas directory without asking.
- Set the audience to "a competent developer new to this area" unless the user names a different reader.
- Pin the snapshot with `git rev-parse --short HEAD`. If the tree is dirty, say so and add `+dirty` to the commit in the README.
- Set the budget at 5 maps, maximum 8.

### 2. Read

- Read docs first, code second, history last. Docs give vocabulary and claimed intent, code gives behavior, history gives the why.
- Docs: README, `docs/`, ADRs, `GLOSSARY.md`, `CONTRIBUTING.md`, manifests.
- Code: entry points, module boundaries, core abstractions, data stores, external calls. Read the spine files yourself.
- Trace each key flow through the code: entry point, the function or script at each hop, the branch that changes the path, and the output. Record each hop as `path:line`. The trace becomes the Mermaid diagram: each hop is a node label with its code location. A flow you cannot trace is a guess; cut it.
- History: `git log --oneline -n 50`, `git log --follow` on key files, renames, release tags. Use history to explain why, not to draw a timeline.
- For a large repo, spawn up to three scouts in parallel, each with a fresh context window: docs, code, history. Each returns at most 40 lines with paths, symbols, commits, and one-line findings. Read the spine files yourself; never draw from a scout's paraphrase.
- Keep a scratch list of claims while reading: the claim, path, line or line range, symbol, and commit. It does not ship. A claim that reaches a diagram must be verified at the pinned commit.
- When docs and code disagree, code wins. Note the conflict in the map takeaway if it matters, and do not edit the docs.

### 3. Storyboard

Write the map list before drawing:

| # | Level | Question | Type | Nodes | Code refs |
| --- | --- | --- | --- | --- | --- |
| 1 | L0 | What is this system? | system-context | 6 | 0 |

The `Type` column uses the canonical key while planning. When the map is written into the README, use the type label for the atlas language: `系统上下文`, `骨架`, `时序`, `状态`, `分层`, `放大` in Chinese, or the canonical keys in English.

- Flow maps are L1 and L2 `sequence`, `state`, and `layers`. Each carries 3 to 6 code references in its diagram. L0 carries none. L2 `zoom` carries 0 to 3.
- A flow map without a code trace is a diagram of the docs, not the code.

Settle the list, then draw. There is no approval step. Do not wait for the user to confirm the map list.

Write `未覆盖` (`Not covered`) at the same time. If it is empty, the scope is wrong or the atlas is pretending to be complete.

Apply the cut rules in [STORYBOARD.md](STORYBOARD.md): one question per map, no map that only repeats another at a different zoom, no map without a code entry the reader would open.

### 4. Draw

- Write in reading order: L0 overview, L1 skeleton, then L2 mechanisms.
- Copy the shared block from [TEMPLATES.md](TEMPLATES.md). Keep the palette, the accessibility fields, and the one-node-per-line style identical across maps.
- Wrap all nodes, inner subgraphs, and edges in the outer `CARD` subgraph. Put `direction` first inside the card, matching the `flowchart` line, then end the block with `style CARD fill:#FFFFFF,stroke:#6B7280,stroke-width:1px` and `linkStyle default stroke:#374151`. The card is the diagram's own white canvas.
- Count the main-axis ranks and the widest rank before drawing. The limits are six ranks and four nodes side by side. A self-contained subgraph with three or more nodes runs perpendicular to the outer flow: `TB` or `TD` under `LR` or `RL`, and `LR` or `RL` under `TB` or `TD`. A boundary with three or more internal parts is collapsed to one node or moved to a zoom map; Mermaid may ignore a subgraph's `direction` when edges cross its boundary, so verify the render. If the map needs a seventh rank, a fifth node in one rank, or a second parallel row, split it or change the outer direction.
- Choose the direction from the labels. A 5 or 6 rank chain with wide labels is vertical (`TB` or `TD`); `LR` or `RL` is for 4 ranks or fewer with short labels. Keep every label line within 40 width units, and every decision line within 24, with a CJK character counting as 2. Use the shortest unambiguous file name plus the line; the full path lives in `代码入口` (`Code entry`). A decision node carries the question only, two lines at most, with no `path:line`.
- Put the focus on the accent node or path. Everything else is context.
- Max 9 nodes and 3 shape kinds. If it does not fit, split the map or cut detail.
- If the map asks what a check rejects or allows, draw the cases as nodes, not just the call order. If a flow has two passes, label both passes.
- The drawing carries the explanation. If a node needs a sentence to be understood, shorten the node or move the sentence to the README.
- The node label and the README prose use the same step names. The diagram carries the `path:line`; the `代码入口` (`Code entry`) carries the symbol and commit.
- Write the README section immediately after the diagram: metadata, Mermaid block, takeaway, look-for items, code entry with a line or line range, next.

### 5. Verify

- Run `node scripts/check-atlas.mjs <atlas-dir> --repo <repo>`. Fix every error. Explain or fix every warning.
- Render the README in a Mermaid-capable Markdown viewer. Check that every diagram renders and that no label is clipped.
- Render one map on a dark page background. The outer card must stay white, the edge lines must stay dark, and no node may float on the dark page. If the renderer honors the `init` block, the edge label pill is white with dark text. If it ignores `init`, the pill follows the host theme; record that as a renderer limit, not a map defect.
- Check the rendered aspect ratio. If the map is a wide or tall strip, if a subgraph repeats the outer axis, or if text would scale below 11px, collapse the boundary, change the outer direction, or split the map.
- Fix every label-width warning by shortening the file name or moving the detail to `代码入口` (`Code entry`); do not reduce the font size.
- Convert one diagram to grayscale. Check that the parts are still distinguishable without hue.
- Run the four review tests: squint, caption, cut, and evidence.
- Optional: spawn a verifier with a fresh context window to check the three riskiest claims against the code. Give it the claims and paths, not the atlas prose.

### 6. Deliver

- Write `README.md` from [OUTPUT-CONTRACT.md](OUTPUT-CONTRACT.md). There is no separate evidence file.
- Use one language for everything the reader sees. If the prose is Chinese, the headings, field labels, and map type labels are Chinese too: `## 如何阅读这张图谱`, `## 地图索引`, `**范围:**`, `**层级:**`, `**结论:**`, `**看图要点:**`, `**代码入口:**`, `**下一张:**`, `## 未覆盖`, and the types `系统上下文`, `骨架`, `时序`, `状态`, `分层`, `放大`. Code identifiers, paths, symbols, commit subjects, domain terms, and level names stay in English.
- Report the absolute path, map count, commit SHA, and the `未覆盖` (`Not covered`) items.
- Stop. Do not propose refactors. If the user asks for them, point to `improve-codebase-architecture`.

## Hard limits

- 3 to 8 maps, default 5.
- 5 to 9 nodes per map. L0 is 5 to 7, L1 is 6 to 8, L2 is 5 to 9.
- Every map is a `flowchart` in a fenced `mermaid` block in `README.md`. No SVG files, no images.
- Every map wraps all nodes, inner subgraphs, and edges in one outer `CARD` subgraph. The card's first line is `direction`, matching the `flowchart` line. The exact `style CARD` line follows the card, and `linkStyle default stroke:#374151` is the last line.
- The main axis has six ranks or fewer, and each rank has four nodes or fewer. A self-contained subgraph with three or more nodes runs perpendicular to its parent. A boundary with three or more internal parts is collapsed to one node or moved to a zoom map.
- Every label line is at most 40 width units, and every decision line at most 24. A CJK character counts as 2. A decision node carries no `path:line`.
- Each map heading has an explicit `<a id="N"></a>` anchor on the line before it, and the last map's `下一张` (`Next`) link points to `#not-covered`.
- L1 and L2 `sequence`, `state`, and `layers` maps carry 3 to 6 `path:line` references in their node labels. L0 carries none. L2 `zoom` carries 0 to 3.
- Every node has a class from the eight-class palette. Every edge has a label.
- Every Mermaid block has `accTitle`, `accDescr`, and all eight `classDef` lines from [TEMPLATES.md](TEMPLATES.md).
- One accent per map. Grayscale clarity is mandatory; color is never the only signal.
- No Mermaid `click`, `href`, external URLs, images, `<script>`, or HTML other than `<br/>`.
- No diagram type other than `flowchart`.
- Every map's `代码入口` (`Code entry`) carries a repo-relative path with a line or line range, a symbol, and a commit SHA (`path:12` or `path:12-34`). The commit pins the lines.
- Every drawn claim is backed by the map's `代码入口` and the diagram's `path:line` labels. There is no separate evidence table.
- One language per atlas: prose, headings, field labels, and map type labels share the user's language. Technical terms and level names (`L0`) stay in English.
- No refactor proposals, no code changes, no doc rewrites.
- No poster. One map is one question and one reading pass. A vertical chain may scroll; a horizontal chain must not shrink the text below 11px.
- No em-dash or en-dash anywhere.

## Done when

- The atlas has 3 to 8 Mermaid maps. Each map answers its title question from the diagram alone. A rules question shows the rules; a multi-pass flow labels each pass.
- Every map has a metadata line, a Mermaid block, a takeaway, a code entry with a line or line range, and a next link.
- Every flow map has 3 to 6 `path:line` references in its diagram; every L0 diagram has none.
- Every drawn claim is backed by a `path:line` label and the map's `代码入口`.
- Every diagram renders, uses the palette, has exactly one accent, stays readable in grayscale, and keeps its white `CARD` canvas on a dark page.
- Every map keeps its main axis at six ranks or fewer and each rank to four nodes or fewer. A self-contained subgraph with three or more nodes is perpendicular; a boundary with three or more internal parts is collapsed or moved to a zoom map.
- Every label line is within 40 units, every decision line within 24, and no decision node carries a `path:line`.
- Every code entry and every diagram `path:line` reference resolves at the pinned commit when the validator is run with `--repo`.
- The README is 280 lines or fewer, and `未覆盖` (`Not covered`) is non-empty.
- Prose, headings, field labels, and map type labels share one language; technical terms and level names stay in English.
- The output directory contains only `README.md`.
- A new reader can answer: purpose, boundary, main flow, one core mechanism, and where to go next.
- The validator reports zero errors.

## References

- [READING-CODE.md](READING-CODE.md) before step 2: evidence order, flow traces, scout briefs, docs drift.
- [STORYBOARD.md](STORYBOARD.md) before step 3: layer budgets, mechanism tests, map list, cut rules.
- [VISUAL-GRAMMAR.md](VISUAL-GRAMMAR.md) before drawing any Mermaid block: diagram form, palette, shapes, edges, grayscale rules.
- [TEMPLATES.md](TEMPLATES.md) when drawing: shared block and six Mermaid layouts.
- [OUTPUT-CONTRACT.md](OUTPUT-CONTRACT.md) when assembling the README.
- [scripts/check-atlas.mjs](scripts/check-atlas.mjs) at step 5.
