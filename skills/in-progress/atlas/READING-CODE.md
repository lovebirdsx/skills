# Reading Code for an Atlas

The atlas is only as good as the reading behind it. This file is the evidence pass for code mode. It ends when you can answer the five questions below without guessing. The Mermaid diagram comes after.

## The five questions

1. What is the system for, in one sentence?
2. Where is the boundary: what is inside, what is outside, who uses it?
3. What is the main flow through the system, from input to outcome?
4. What are the three to five concepts a new maintainer must hold in their head?
5. Where would a new maintainer make a wrong change if they only read the docs?

If you cannot answer these, keep reading. Do not draw.

Answer question 3 with a traced code path, not a summary of the docs.

## Order

### 1. Docs first

Read:

- `README.md`, `docs/`, `CONTRIBUTING.md`, `GLOSSARY.md`, `docs/adr/`.
- Manifests: `package.json`, `pyproject.toml`, `Cargo.toml`, `go.mod`, and equivalents.
- Release notes or changelog entries for behavior changes.

Record the system's own words for its parts. Use those words in the atlas. Do not invent synonyms.

Note claims that look load-bearing: "the plugin only ships promoted skills", "the map is an index, not a store". These are candidates for maps.

### 2. Code second

Read the spine, not every file:

- Entry points: CLI, server routes, main, package scripts, exported API.
- Module boundaries: what is public, what is internal, what crosses a seam.
- Core abstractions: the three to five types or functions everything else depends on.
- Data: stores, schemas, files, queues.
- External calls: network, filesystem, subprocess, third-party services.
- State: what changes, what is persisted, what is derived.

Read the actual definitions. A grep hit is a pointer, not evidence.

Read in narrow windows: `grep -n` the symbol first, then read the enclosing function plus a few lines. Do not `cat` whole files. If a command output is persisted to a file, read only the slice you need.

### 3. Flow trace

A key flow is not understood until it is traced through the code. For each flow the atlas will draw:

1. Entry: the command, route, job, event, or exported function that starts it.
2. Hops: the functions, scripts, or modules it calls, in order.
3. Branches: the conditions that change the path, and the line that decides each one.
4. Output: the return value, file write, event, or exit code.

Record each hop as `path:line` plus a one-line action. The trace becomes the node labels of a Mermaid flow map. Each hop node carries `path:start-end` and the action; the edge carries the step number and the verb. Keep the trace small enough to read in one pass. If it grows long, split the map. The trace records the full path; the diagram may shorten it to the shortest unambiguous file name.

If you cannot trace a flow, do not draw it. Cut it or mark it `Not covered` when that section is present.

### 4. History last

- `git log --oneline -n 50` for the recent shape of the repo.
- `git log --follow --oneline <path>` for the spine files.
- `git log --grep` for renames, migrations, "remove", "replace", "split".
- Release tags and changelog entries for when behavior changed.

Use history to answer "why is it like this?", not to draw a timeline. A history map is optional and only when the current design is unintelligible without it.

## Parallel scouts

Before reading in depth, triage the scope into independent areas: docs, code spine, history, and one area per candidate L2 mechanism. For a multi-area scope, dispatch one scout per area in parallel and start each scout with a fresh context window. Give each scout [SCOUT-BRIEF.md](SCOUT-BRIEF.md).

Default areas:

1. Docs scout: purpose, vocabulary, claimed architecture, ADRs.
2. Code scout: entry points, spine files, core abstractions, data and external calls.
3. History scout: key commits, renames, migrations, hot spots.
4. Mechanism scouts: one per candidate L2 question, each with the files and flow it should trace.

Each scout returns at most 40 lines in the format in [SCOUT-BRIEF.md](SCOUT-BRIEF.md).

Rules:

- Start every scout with a fresh context window.
- The main agent reads every spine file itself. A scout's paraphrase is a pointer, not evidence.
- Scouts do not write the atlas. They return findings.
- Merge and deduplicate findings across scouts before storyboarding. If two scouts disagree, read the cited lines.
- If a scout returns `grep-only` or `inferred`, treat it as unverified until you read the file.
- If the scope has one narrow area, skip the scouts and read it directly.

## Evidence notes

Write the claim ledger to `ledger.md` in the temp directory from SKILL.md while reading. It does not ship, but it survives a context compaction, so append to it as you go and resume from it instead of re-reading source. For each claim likely to be drawn, record:

- Claim: one sentence a reader could act on.
- Evidence: repo-relative path with a line or line range plus a symbol, and the short commit SHA. The commit pins the lines.
- Line: the smallest range that supports the claim. Use `path:12` for one line and `path:12-34` for a block. If the file moves, the commit still resolves the old lines.
- Confidence: `read`, `inferred`, or `docs-drift`. Only `read` claims are drawn as facts. If a claim is inferred, say so in the map takeaway.

The shipped evidence is the map's `证据` (`Evidence`) line plus the flowchart's `path:line` labels. The report header's `提交` (`Commit`) field pins the atlas to one commit. If a claim cannot be tied to a code location, it does not go in a diagram.

## Mermaid code references

The flow map repeats the trace in its node labels. Keep the two in sync:

- The Mermaid label carries the shortest unambiguous file name plus `:start-end` in plain text, for example `check-frontmatter.mjs:27`. The full path belongs in the label only when the short name is not unique. Wrap code symbols in the label in backticks.
- The report `证据` (`Evidence`) line carries the full repo-relative path with backticks, plus the symbol when useful.
- There is no separate evidence table. The map's evidence line is the evidence anchor.
- For flowcharts, wrap the traced nodes and edges in the outer `CARD` subgraph, with `direction` first inside it matching the `flowchart` line. The card is the diagram's canvas, not a code step. For native diagrams, put code references in the evidence line.

## Redaction

The atlas is a snapshot, not a leak.

- Never copy tokens, passwords, private URLs, customer names, internal hostnames, or secret values into a Mermaid label or the report.
- If a mechanism depends on a secret, describe the mechanism and cite the config key or file, not the value.
- Redact at read time. Do not write a secret into a draft and remove it later; the draft may be saved.
- A redacted claim still needs a code location. Use the path and symbol, not the value.

## Docs drift

Docs drift is a finding, not a problem to fix.

- Trust the code.
- Note the conflict in the map takeaway.
- Add one line to the report: "Docs say X; code does Y." Do not edit the docs.
- If the drift changes the reader's mental model, make it a map question.

## Stop condition

Stop reading when:

- You can answer the five questions in your own words.
- You know which three to five mechanisms matter, and which are detail.
- Every candidate map has a verified code path.
- Every flow map has a traced code path that fits in one readable map.
- You can name what you are deliberately not covering.

Then go to [STORYBOARD.md](STORYBOARD.md).
