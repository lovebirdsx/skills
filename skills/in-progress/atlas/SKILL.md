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

## Scratch files and resuming

Keep three working files in a temp directory outside the repo, for example `$TMPDIR/atlas-<slug>/` or `%TEMP%\atlas-<slug>\`:

- `ledger.md`: the claim ledger from step 2, appended as you read.
- `storyboard.md`: the settled map list and `未覆盖` items from step 3.
- `draft.md`: the report draft from step 5.

Never write these inside the repo. If the context is compacted, read `ledger.md`, `storyboard.md`, and `draft.md` first and continue from them. A claim already in the ledger with a path and line is verified; do not re-read source files to recover it. Read only the gaps the ledger leaves.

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
- Write the target or scope, the base and head revisions, the output language, and the changed-file list (diff mode) into the header of `ledger.md`.
- Read [READING-CODE.md](READING-CODE.md) before reading code in depth, or [READING-DIFF.md](READING-DIFF.md) before reading a diff in depth. Skip the other one.

### 2. Read

- **Code mode:**
  - Read docs first, code second, history last. Docs give vocabulary and claimed intent, code gives behavior, history gives the why.
  - Triage the scope into independent areas before reading in depth: docs, code spine, history, and one area per candidate L2 mechanism.
  - Default to parallel analysis for a multi-area scope. Dispatch one scout for each area in parallel, and start each scout with a fresh context window. Give each scout [SCOUT-BRIEF.md](SCOUT-BRIEF.md).
- **Diff mode:**
  - Read the diff in this order: stats, changed-file list, high-value hunks, tests, config, callers.
  - Classify files: entry points and public APIs first, then core logic, tests, config and schema, docs, and finally generated files and lockfiles.
  - Docs are last and read in slices. Use `git diff -- <doc>` for the changed part, or `grep -n` a heading or keyword and read one short window. Never read a whole design, migration, or architecture doc in diff mode. Keep prose doc reading to a few hundred lines in total. Docs give intent and vocabulary, not evidence.
  - For a multi-area change, triage the diff into independent functional areas first. Dispatch one scout per area only when the diff has several independent areas. Start each scout with a fresh context window and give it [SCOUT-BRIEF.md](SCOUT-BRIEF.md).
- **Both modes:**
  - Each scout only gathers evidence. It returns claims with `path:line`, a symbol, a revision or pinned commit, a confidence, and a `Not covered` list. It does not draw maps or write the report.
  - The main agent merges and deduplicates the scout findings, then reads the cited lines for every claim that reaches a map. A scout paraphrase is a pointer, not evidence.
  - Read source in narrow windows: `grep -n` the symbol first, then read the enclosing function plus a few lines, or use `git diff -U8 --function-context`. Do not `cat` whole files.
  - Append each claim to `ledger.md` while reading: claim, path, line or line range, symbol, revision, confidence. It does not ship. A claim that reaches a diagram must be verified at the pinned revision.
  - If a command output is persisted to a file, read only the slice you need, not the whole file.
  - When docs and code disagree, code wins. Note the conflict in the map takeaway if it matters, and do not edit the docs.
  - Never copy a secret value, token, private URL, customer name, or internal hostname into a label or the report. Cite the config key or path instead.

### 3. Storyboard

Write the map list to `storyboard.md` before drawing. Use [STORYBOARD.md](STORYBOARD.md).

- **Code mode:** Start with one L0 map and one L1 map, then add one or more L2 maps. The minimum is 3 maps; there is no upper cap. Add an L2 map only when its mechanism passes the wrong-change test and cut rules.
- **Diff mode:** Answer the five questions in [READING-DIFF.md](READING-DIFF.md) before drawing. The minimum is 1 map; there is no upper cap. The map list follows the independent questions.
- Choose the Mermaid diagram type that answers each question best. Any Mermaid diagram type is allowed.
- Optionally write `未覆盖` (`Not covered`) at the same time. When present, it lists what the atlas deliberately leaves out and must be non-empty. An empty list means the scope is wrong or the report is pretending to be complete.
- Settle the list, then draw. There is no approval step. Do not wait for the user to confirm the map list.

### 4. Draw

- Write in reading order. In code mode: L0, then L1, then L2. In diff mode: start with the overview, then the rest of the storyboard in the order each question builds on the last.
- Use the grammar in [VISUAL-GRAMMAR.md](VISUAL-GRAMMAR.md). [TEMPLATES.md](TEMPLATES.md) holds the shared flowchart block and one template per diagram type; open only the shared block and the templates for the types you draw, not the whole file.
- Any Mermaid diagram type is allowed: `flowchart`, `sequenceDiagram`, `stateDiagram-v2`, `classDiagram`, `erDiagram`, `timeline`, `gantt`, `pie`, `mindmap`, `gitGraph`, and the rest. Choose the type that answers the question from the diagram alone.
- Flowcharts use the shared `%%{init}` block, the eight-class palette, and the white `CARD` subgraph. Other diagram types use native Mermaid syntax and structural markers instead of custom colors.
- **No node-count budgets.** There is no cap on flowchart nodes, sequence participants or messages, state states or transitions, class classes or relations, or class members. Keep layout hard limits: main axis at six ranks or fewer, four nodes side by side or fewer, label line within 40 width units (24 for a decision), at most three shape kinds, and exactly one `accent` node per flowchart. If a map stops being readable, split it.
- `-.->` means async or optional in every mode. For an old or removed path in diff mode, use a `boundary` node whose label starts with `旧 ·`, `删除 ·`, or `removed`, and a solid edge labeled `旧路径`, `删除`, or `removed`. Never use `-.->` for an old path.
- Put the focus on the accent node or path. In code mode it marks the answer; in diff mode it marks the changed or risky part. Everything else is context.
- Put `path:line` or `path:start-end` in flowchart flow-step labels using the shortest unambiguous file name. Put the full repo-relative path in the section's `证据` (`Evidence`) line. Do not put file names or line numbers in an L0 diagram.
- Make references clickable: wrap code identifiers in backticks in prose and in every Mermaid label, including flowchart node labels, edge labels, subgraph titles, and native diagram text, for example `` EREG["`EditorServiceRegistration`<br/>收集 `clientChannelServices`"] ``. Keep `path:line` bare for file links. A symbol-only node may keep the whole-label form `` Id["`HostDialogs`"] ``.
- Every map answers its title question from the diagram alone. If a node needs a sentence to be understood, shorten the node or move the sentence to the report prose.
- Draw every branch. A question about rules needs the rules drawn as nodes on the flow or state they decide, not hidden in a call order. A flow with two passes labels both passes.
- Write the map section immediately after the diagram: takeaway, optional look-for items, evidence, and next link, following [OUTPUT-CONTRACT.md](OUTPUT-CONTRACT.md).

### 5. Verify

- Assemble the draft in `draft.md` using the output format from [OUTPUT-CONTRACT.md](OUTPUT-CONTRACT.md).
- Run the validator.
  - Code mode: `node scripts/check-atlas.mjs <draft.md> --repo <repo> --mode code`
  - Diff mode: `node scripts/check-atlas.mjs <draft.md> --repo <repo> --mode diff --target <commit|range|worktree> --base <sha> --head <sha>`. For a worktree target, pass `--head WORKTREE`.
- Do not read `check-atlas.mjs` source. If you need the rule list, run `node scripts/check-atlas.mjs --rules` once and keep it; otherwise let the validator report what is wrong.
- Fix every error. Explain or fix every warning.
- Do not re-read the whole draft after writing it. The validator names the file and line; edit only what it flags and re-run it.
- Render each map in a Mermaid-capable viewer when one is available. Check that every diagram renders and that no label is clipped. If no renderer is available, say the render checks were not run and do not install or hunt for tooling.
- For every flowchart you can render, also check it on a dark page background: the outer card stays white, the edge lines stay dark, and no node floats on the dark page. If the renderer honors the `init` block, the edge label pill is white with dark text. If it ignores `init`, the pill follows the host theme; record that as a renderer limit, not a map defect.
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

`node scripts/check-atlas.mjs --rules` is the complete, enforced rule list. The design limits it cannot judge:

- **Maps:** code mode: one L0, one L1, one or more L2 (minimum 3). Diff mode: at least 1. No upper cap; split a map that stops being readable.
- **Diagram types:** any Mermaid type. Flowcharts use the shared block, the eight-class palette, and the outer `CARD` subgraph. Native diagrams use native syntax with no custom colors, `classDef`, `style`, or `%%{init}` overrides.
- **Counts:** no node, participant, message, state, transition, class, relation, member, or note count limits.
- **Layout (flowchart):** main axis 6 ranks or fewer, 4 nodes per rank or fewer, label line 40 width units or fewer (24 for a decision, CJK=2, backticks do not count), 3 shape kinds or fewer, exactly one `accent` node.
- **L0:** no file names or line numbers in the diagram.
- **Evidence:** every map has an `证据` (`Evidence`) line with a repo-relative reference that resolves at the pinned revision. Every drawn claim is backed by a reference in the diagram or evidence line. A decision node carries no `path:line`.
- **Secrets:** no secret value, token, password, private URL, customer name, or internal hostname anywhere. No external link, image, script, or iframe. Only `<br/>` HTML in a flowchart label.
- **Language and prose:** one language the reader sees; code identifiers, paths, SHAs, level names, and enum values stay in English. No em-dash or en-dash. No pasted diff hunks.
- **Clickable references:** wrap code identifiers in backticks in prose and in every diagram label; keep `path:line` bare. A symbol-only node may keep the whole-label form. Older renderers may show inline flowchart backticks as text and skip the link; keep the backticks.
- **Scope:** no refactor proposals, code changes, doc rewrites, or review verdicts.

## Done when

- The mode, target or scope, and pinned revisions are recorded, and `ledger.md` and `storyboard.md` exist.
- The draft passes `node scripts/check-atlas.mjs ...` with zero errors and every warning is fixed or explained.
- `未覆盖` (`Not covered`), if present, is non-empty and honest.
- The reader can answer each map's question from the diagram alone without opening the code or the diff.
- No secret value, raw diff hunk, external link, or refactor proposal appears.
- If the user asked to save, the file exists and the absolute path is reported.

## References

Do not load every reference up front. Open each one when its step starts and read only the part you need.

- Step 1: [READING-CODE.md](READING-CODE.md) in code mode, or [READING-DIFF.md](READING-DIFF.md) in diff mode. Skip the other.
- Step 2: [SCOUT-BRIEF.md](SCOUT-BRIEF.md) only when you dispatch scouts.
- Step 3: [STORYBOARD.md](STORYBOARD.md).
- Step 4: [VISUAL-GRAMMAR.md](VISUAL-GRAMMAR.md), plus the shared block and matching template sections in [TEMPLATES.md](TEMPLATES.md).
- Step 5: [OUTPUT-CONTRACT.md](OUTPUT-CONTRACT.md). Run `node scripts/check-atlas.mjs --rules` for the rule list; do not read `scripts/check-atlas.mjs` source.
- After a compaction: read `ledger.md`, `storyboard.md`, and `draft.md` first. Open a reference only for the step whose rules you are about to apply.
