---
name: atlas
description: Explain a codebase, a commit, a range, or local working-tree changes with Mermaid maps.
disable-model-invocation: true
---

# Atlas

An **atlas** is a layered set of maps, each answering one question. The report is an index into the code or the change, not a second documentation set.

The skill has two modes:

- **code mode** explains a codebase scope: its purpose, boundary, main flow, and core mechanisms.
- **diff mode** explains one change: what it does, where it flows, and what it affects.

The report is delivered in the conversation by default. Write a Markdown file only when the user asks for one.

Write the report in the user's language. Headings, field labels, map type labels, and node labels follow it; code identifiers, paths, SHAs, level names, and enum values stay in English.

This skill explains the code or change as it is. It does not propose refactors, review code, rewrite docs, or edit files.

## Mode selection

Do not use subcommands. Inspect the arguments and the working tree.

- **No arguments:**
  - If `git status --porcelain=v1` reports changes (staged, unstaged, or untracked), use diff mode with the working tree as the target. Base is `HEAD`.
  - If the working tree is clean, use code mode on the whole repository.
- **A range** (`A..B` or `A...B`): diff mode for that range.
- **An argument that resolves as a commit** (`git rev-parse --verify --short '<arg>^{commit}'`): diff mode for that commit. Base is the first parent, or the empty tree for a root commit.
- **A path, directory, module name, or scope phrase:** code mode for that scope.
- **An explicit argument wins over a dirty worktree.** If the user gives a commit and the worktree has changes, draw only the commit; do not mix in worktree changes.
- Resolve an argument in this order: range, git commit, then code scope. If an argument is both a path and a ref, treat it as a commit when it resolves as one and the user did not quote a path.
- **An empty diff stops the skill.** Say there is nothing to map.

## Process

### 1. Pin the target

- **Code mode:** Name the scope and the reader. If the user gave a scope, use it. Otherwise read the top-level README, manifests, and recent `git log` to propose one; state the scope and why. Set the audience to "a competent developer new to this area" unless the user names a different reader. Pin the snapshot with `git rev-parse --short HEAD`. If the tree is dirty, say so and write `<sha>+dirty` in the report header.
- **Diff mode:** Identify the target as `commit`, `range`, or `worktree`. Resolve base and head revisions. For a commit, base is the first parent, or the empty tree for a root commit. For a range, record whether the user gave two-dot or three-dot. For a worktree, base is `HEAD` and head is the working tree. Run the diff stats before reading any hunk. If the diff is empty, stop.
- Confirm the output language. Default to the user's language.
- Read [READING-CODE.md](READING-CODE.md) before reading code in depth, or [READING-DIFF.md](READING-DIFF.md) before reading a diff in depth.

### 2. Read

- **Code mode:**
  - Read docs first, code second, history last. Docs give vocabulary and claimed intent, code gives behavior, history gives the why.
  - Triage the scope into independent areas before reading in depth: docs, code spine, history, and one area per candidate L2 mechanism.
  - Default to parallel analysis for a multi-area scope. Dispatch one scout for each area in parallel, and start each scout with a fresh context window. Give each scout [SCOUT-BRIEF.md](SCOUT-BRIEF.md).
- **Diff mode:**
  - Read the diff in this order: stats, changed-file list, high-value hunks, tests, config, callers.
  - Classify files: entry points and public APIs first, then core logic, tests, config and schema, docs, and finally generated files and lockfiles.
  - For a multi-area change, triage the diff into independent functional areas first. Dispatch one scout per area only when the diff has several independent areas. Start each scout with a fresh context window and give it [SCOUT-BRIEF.md](SCOUT-BRIEF.md).
- **Both modes:**
  - Each scout only gathers evidence. It returns claims with `path:line`, a symbol, a revision or pinned commit, a confidence, and a `Not covered` list. It does not draw maps or write the report.
  - The main agent merges and deduplicates the scout findings, then reads every cited line itself. A scout paraphrase is a pointer, not evidence.
  - Keep a scratch claim ledger while reading: claim, path, line or line range, symbol, revision, confidence. It does not ship. A claim that reaches a diagram must be verified at the pinned revision.
  - When docs and code disagree, code wins. Note the conflict in the map takeaway if it matters, and do not edit the docs.
  - Never copy a secret value, token, private URL, customer name, or internal hostname into a label or the report. Cite the config key or path instead.

### 3. Storyboard

Write the map list before drawing. Use [STORYBOARD.md](STORYBOARD.md).

- **Code mode:** Start with one L0 map and one L1 map, then add one or more L2 maps. The minimum is 3 maps; there is no upper cap. Add an L2 map only when its mechanism passes the wrong-change test and cut rules.
- **Diff mode:** Answer the five questions in [READING-DIFF.md](READING-DIFF.md) before drawing. The minimum is 1 map; there is no upper cap. The map list follows the independent questions.
- Choose the Mermaid diagram type that answers each question best. Any Mermaid diagram type is allowed.
- Optionally write `未覆盖` (`Not covered`) at the same time. When present, it lists what the atlas deliberately leaves out and must be non-empty. An empty list means the scope is wrong or the report is pretending to be complete.
- Settle the list, then draw. There is no approval step. Do not wait for the user to confirm the map list.

### 4. Draw

- Write in reading order. In code mode: L0, then L1, then L2. In diff mode: start with the overview, then the rest of the storyboard in the order each question builds on the last.
- Use the grammar in [VISUAL-GRAMMAR.md](VISUAL-GRAMMAR.md) and the templates in [TEMPLATES.md](TEMPLATES.md).
- Any Mermaid diagram type is allowed: `flowchart`, `sequenceDiagram`, `stateDiagram-v2`, `classDiagram`, `erDiagram`, `timeline`, `gantt`, `pie`, `mindmap`, `gitGraph`, and the rest. Choose the type that answers the question from the diagram alone.
- Flowcharts use the shared `%%{init}` block, the eight-class palette, and the white `CARD` subgraph. Other diagram types use native Mermaid syntax and structural markers instead of custom colors.
- **No node-count budgets.** There is no cap on flowchart nodes, sequence participants or messages, state states or transitions, class classes or relations, or class members. Keep layout hard limits: main axis at six ranks or fewer, four nodes side by side or fewer, label line within 40 width units (24 for a decision), at most three shape kinds, and exactly one `accent` node per flowchart. If a map stops being readable, split it.
- `-.->` means async or optional in every mode. For an old or removed path in diff mode, use a `boundary` node whose label starts with `旧 ·`, `删除 ·`, or `removed`, and a solid edge labeled `旧路径`, `删除`, or `removed`. Never use `-.->` for an old path.
- Put the focus on the accent node or path. In code mode it marks the answer; in diff mode it marks the changed or risky part. Everything else is context.
- Put `path:line` or `path:start-end` in flowchart flow-step labels using the shortest unambiguous file name. Put the full repo-relative path in the section's `证据` (`Evidence`) line. Do not put file names or line numbers in an L0 diagram.
- Make references clickable: keep `path:line` bare (file link); for a flowchart symbol link the whole node label must be one backticked identifier, e.g. `` Id["`HostDialogs`"] ``. In prose and native diagram text, wrap identifiers in backticks.
- Every map answers its title question from the diagram alone. If a node needs a sentence to be understood, shorten the node or move the sentence to the report prose.
- Draw every branch. A question about rules needs the rules drawn as nodes on the flow or state they decide, not hidden in a call order. A flow with two passes labels both passes.
- Write the map section immediately after the diagram: takeaway, optional look-for items, evidence, and next link, following [OUTPUT-CONTRACT.md](OUTPUT-CONTRACT.md).

### 5. Verify

- Assemble the draft in the output format from [OUTPUT-CONTRACT.md](OUTPUT-CONTRACT.md).
- Write the draft to a temporary Markdown file and run the validator.
  - Code mode: `node scripts/check-atlas.mjs <draft.md> --repo <repo> --mode code`
  - Diff mode: `node scripts/check-atlas.mjs <draft.md> --repo <repo> --mode diff --target <commit|range|worktree> --base <sha> --head <sha>`. For a worktree target, pass `--head WORKTREE`.
- Fix every error. Explain or fix every warning.
- Render each map in a Mermaid-capable viewer. Check that every diagram renders and that no label is clipped.
- For every flowchart, render it on a dark page background. The outer card must stay white, the edge lines must stay dark, and no node may float on the dark page. If the renderer honors the `init` block, the edge label pill is white with dark text. If it ignores `init`, the pill follows the host theme; record that as a renderer limit, not a map defect.
- Check the rendered aspect ratio. If a map is a wide or tall strip, or text would scale below 11px, change the outer direction, split the map, or collapse a boundary.
- Convert one diagram to grayscale. Check that the parts are still distinguishable without hue.
- Run the four review tests: squint, caption, cut, and evidence.
- Check that no secret value appears anywhere in the draft.
- Optional: spawn a verifier with a fresh context window to check the three riskiest claims against the code. Give it the claims and paths, not the report prose.

### 6. Deliver

- Present the report in the conversation using [OUTPUT-CONTRACT.md](OUTPUT-CONTRACT.md).
- Save a Markdown file only when the user asks for one. Use the user's path when given; otherwise write `atlas/<slug>.md` at the repo root. The slug is kebab-case, 2 to 5 words, and names the scope or change. Do not overwrite an existing file without asking.
- Report the mode, target or scope, commit or base and head, map count, any `未覆盖` (`Not covered`) items, and the absolute path when a file was saved.
- Stop. Do not propose refactors, review findings, or code changes. If the user asks for a review, point to `code-review`.

## Hard limits

- **Maps:** code mode has at least 3 maps (one L0, one L1, and one or more L2). Diff mode has at least 1 map. There is no upper cap.
- **Diagram types:** any Mermaid diagram type is allowed. Flowcharts use the shared block, the eight-class palette, and the outer `CARD` subgraph. Non-flowchart diagrams use native Mermaid syntax with no custom colors, `classDef`, `style`, or `%%{init}` overrides.
- **Counts:** no node, participant, message, state, transition, class, relation, member, or note count limits.
- **Layout:** flowchart main axis has six ranks or fewer, each rank has four nodes or fewer, every label line is at most 40 width units (24 for a decision, a CJK character counts as 2), at most three shape kinds, and exactly one `accent` node.
- **Flowcharts:** every node has a class from the eight-class palette. Every edge has a label. The block starts with the shared `%%{init}` line, wraps content in `CARD` with a matching `direction`, ends with the exact `style CARD` line and `linkStyle default stroke:#374151` last. A decision node carries no `path:line`.
- **L0:** no file names or line numbers in the diagram.
- **Evidence:** every map has an `证据` (`Evidence`) line with at least one repo-relative reference that resolves at the pinned revision. Every drawn claim is backed by a reference in the diagram or the evidence line. L0 has no diagram references.
- **Secrets:** no secret value, token, password, private URL, customer name, or internal hostname anywhere.
- **Forbidden syntax:** no `click`, `href`, external URL, image, `<script>`, or `<iframe>`. In a flowchart label the only allowed HTML is `<br/>`.
- **Language:** one language for everything the reader sees. Code identifiers, paths, SHAs, level names, and enum values stay in English.
- **Prose:** no em-dash or en-dash anywhere. No pasted diff hunks.
- **Scope:** no refactor proposals, code changes, or doc rewrites.

## Done when

- The mode, target or scope, and pinned revisions are recorded.
- Code mode has at least 3 maps: one L0, one L1, and one or more L2. Diff mode has at least 1 map.
- Every map has an anchor on the line before its heading, a question heading, a type, exactly one Mermaid block, a takeaway, and an evidence line.
- Every map except the last has a next link. When `未覆盖` (`Not covered`) is present, it has an anchor and the last map's next link points to `#not-covered`.
- Every drawn claim has a verifiable code reference at the pinned revision.
- Every flowchart renders, uses the palette, has exactly one accent, stays readable in grayscale, and keeps its white `CARD` canvas on a dark page.
- Every flowchart keeps its main axis at six ranks or fewer and each rank to four nodes or fewer.
- Every label line is within 40 units, every decision line within 24, and no decision node carries a `path:line`.
- The draft passes `check-atlas.mjs` with zero errors.
- `未覆盖`, if present, is non-empty and honest.
- No secret value, raw diff hunk, external link, or refactor proposal appears.
- Prose, headings, field labels, and map type labels share one language; technical terms and level names stay in English.
- If the user asked to save, the file exists and the absolute path is reported.
- The reader can answer the report's questions without opening the code or the diff.

## References

- [READING-CODE.md](READING-CODE.md) before reading code in depth.
- [READING-DIFF.md](READING-DIFF.md) before reading a diff in depth.
- [STORYBOARD.md](STORYBOARD.md) before writing the map list, for code and diff modes.
- [SCOUT-BRIEF.md](SCOUT-BRIEF.md) when dispatching parallel scouts.
- [VISUAL-GRAMMAR.md](VISUAL-GRAMMAR.md) before drawing any Mermaid block.
- [TEMPLATES.md](TEMPLATES.md) when drawing.
- [OUTPUT-CONTRACT.md](OUTPUT-CONTRACT.md) when assembling the report.
- [scripts/check-atlas.mjs](scripts/check-atlas.mjs) at step 5.
