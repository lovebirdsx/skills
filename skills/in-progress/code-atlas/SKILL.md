---
name: code-atlas
description: Turn a codebase into a short, layered set of SVG maps you can read in one sitting, with a reading guide and an evidence table tying every claim to code and commits.
disable-model-invocation: true
---

# Code Atlas

An **atlas** is a small set of maps at different zoom levels. Each map answers one question. The atlas is an index into the code, not a second documentation set.

Read the code, its docs, and its history, then produce 3 to 8 one-screen SVG maps plus a reading guide and an evidence table. The reader should understand the system's purpose, boundary, main flow, and core mechanisms in one sitting, then open the code for depth.

This skill explains the system as it is. It does not propose refactors, rewrite docs, or edit code.

## The atlas

| Level | Question | Shows | Nodes |
| --- | --- | --- | --- |
| L0 | What is this system, and where does it end? | boundary, actor, external systems, core output | 5 to 7 |
| L1 | What are the main parts, and how does work move? | modules, primary flow, secondary paths | 6 to 8 |
| L2 | How does this one mechanism work? | one mechanism per map | 5 to 9 |

- Default 5 maps: one L0, one L1, and three L2.
- Hard cap 8. When a system needs more, split the scope instead of adding maps.
- L0 has no internal modules or file names. L1 is the reading spine. L2 picks mechanisms that would cause a wrong change if left unexplained.
- Every map must answer its title question from the drawing alone. If it needs a paragraph, redraw or cut it.
- A question about rules (what does X reject, allow, or require?) needs the rules drawn as short labels on the flow or state they decide. A call sequence with a callout number is not an answer.

## Process

### 1. Scope

- Name the system or flow and the reader. If the user gave a scope, use it. Otherwise read the top-level README, manifests, and recent `git log` to propose one; state the scope and why.
- Choose the output directory: the user's path, the repo's explainer convention, or `atlas/<scope-slug>/` at the repo root. Never write into an existing atlas directory without asking.
- Set the audience to "a competent developer new to this area" unless the user names a different reader.
- Pin the snapshot with `git rev-parse --short HEAD`. If the tree is dirty, say so and add `+dirty` to the footer.
- Set the budget at 5 maps, maximum 8.

### 2. Read

- Read docs first, code second, history third. Docs give vocabulary and claimed intent, code gives behavior, history gives the why.
- Docs: README, `docs/`, ADRs, `GLOSSARY.md`, `CONTRIBUTING.md`, manifests.
- Code: entry points, module boundaries, core abstractions, data stores, external calls. Read the spine files yourself.
- History: `git log --oneline -n 50`, `git log --follow` on key files, renames, release tags. Use history to explain why, not to draw a timeline.
- For a large repo, spawn up to three scouts in parallel, each with a fresh context window: docs, code, history. Each returns at most 40 lines with paths, symbols, commits, and one-line findings. Read the spine files yourself; never draw from a scout's paraphrase.
- Start `sources.md` as you read. A claim that will be drawn gets a row before it gets a shape. Record the path, line or line range, symbol, and commit at the same time.
- When docs and code disagree, code wins. Mark the row `docs-drift`, note the conflict in the README, and do not edit the docs.

### 3. Storyboard

Write the map list before drawing:

| # | Level | Question | Type | Nodes | Sources |
| --- | --- | --- | --- | --- | --- |
| 1 | L0 | What is this system? | system-context | 6 | S1 S2 S3 |

Show the list to the user and wait for approval. This is the only mandatory checkpoint. Do not draw until the user approves.

Write `Not covered` at the same time. If it is empty, the scope is wrong or the atlas is pretending to be complete.

Apply the cut rules in [STORYBOARD.md](STORYBOARD.md): one question per map, no map that only repeats another at a different zoom, no map without a code entry the reader would open.

### 4. Draw

- Draw in reading order: L0 overview, L1 skeleton, then L2 mechanisms.
- Copy the shared head from [TEMPLATES.md](TEMPLATES.md). Keep the canvas, type scale, footer, and vocabulary identical across maps.
- Put the focus on the accent path or node. Everything else is context.
- Max 9 nodes, 3 callouts, and 3 shapes. If it does not fit, split the map or cut detail.
- If the map asks what a check rejects or allows, draw the cases, not just the call order. If a flow has two passes, label both passes in the drawing.
- Write the README section immediately after the SVG: takeaway, look-for bullets, code entry with a line or line range, next.
- The drawing carries the explanation. If a node needs a sentence to be understood, shorten the node or move the sentence to the README.

### 5. Verify

- Run `node scripts/check-atlas.mjs <atlas-dir> --repo <repo>`. Fix every error. Explain or fix every warning.
- Run the four review tests: squint, caption, cut, and source.
- Optional: spawn a verifier with a fresh context window to check the three riskiest claims against the code. Give it the claims and paths, not the atlas prose.
- Open the README in a browser and check that no text is clipped and that each map reads at 100%.

### 6. Deliver

- Write `README.md` and `sources.md` from [OUTPUT-CONTRACT.md](OUTPUT-CONTRACT.md).
- Write the atlas in the user's language. Keep code identifiers, paths, commit subjects, and domain terms verbatim.
- Report the absolute path, map count, commit SHA, and the `Not covered` items.
- Stop. Do not propose refactors. If the user asks for them, point to `improve-codebase-architecture`.

## Hard limits

- 3 to 8 maps, default 5.
- 5 to 9 nodes per map. L0 is 5 to 7, L1 is 6 to 8, L2 is 5 to 9.
- 0 to 3 callouts per map.
- 11px minimum text size.
- 1280 × 800 canvas.
- SVG is strict XML: every attribute needs a quoted value (`data-node="true"`, not `data-node`).
- No Mermaid, HTML, external fonts, CDNs, scripts, or remote images.
- Code entries and source rows carry a path with a line or line range, a symbol, and a commit SHA (`path:12` or `path:12-34`). The commit pins the lines.
- No refactor proposals, no code changes, no doc rewrites.
- No poster. One map is one screen and one idea.

## Done when

- The atlas has 3 to 8 maps. Each map answers its title question from the drawing alone. A rules question shows the rules; a multi-pass flow labels each pass.
- Each map has a code entry and a footer with the commit SHA.
- Every drawn claim has a source row with a path, a line or line range, and a commit SHA.
- No map exceeds the node or callout budget. No text below 11px.
- Every SVG parses as strict XML: no bare attributes, unquoted values, duplicate attributes, or raw `&`.
- The README is 250 lines or fewer, and `Not covered` is non-empty.
- The output directory did not exist before this run, or the user approved writing into it.
- A new reader can answer: purpose, boundary, main flow, one core mechanism, and where to go next.
- The validator reports zero errors.
- No em-dash or en-dash anywhere.

## References

- [READING-CODE.md](READING-CODE.md) before step 2: evidence order, scout briefs, docs drift, source rows.
- [STORYBOARD.md](STORYBOARD.md) before step 3: layer budgets, mechanism tests, map list, cut rules.
- [VISUAL-GRAMMAR.md](VISUAL-GRAMMAR.md) before drawing any SVG: canvas, type, palette, shapes, arrows, callouts, footer.
- [TEMPLATES.md](TEMPLATES.md) when drawing: shared head and six layouts.
- [OUTPUT-CONTRACT.md](OUTPUT-CONTRACT.md) when assembling the README and sources.
- [scripts/check-atlas.mjs](scripts/check-atlas.mjs) at step 5.
