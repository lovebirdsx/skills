# Reading Code for an Atlas

The atlas is only as good as the reading behind it. This file is the evidence pass. It ends when you can answer the five questions below without guessing. The drawing comes after.

## The five questions

1. What is the system for, in one sentence?
2. Where is the boundary: what is inside, what is outside, who uses it?
3. What is the main flow through the system, from input to outcome?
4. What are the three to five concepts a new maintainer must hold in their head?
5. Where would a new maintainer make a wrong change if they only read the docs?

If you cannot answer these, keep reading. Do not draw.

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

### 3. History third

- `git log --oneline -n 50` for the recent shape of the repo.
- `git log --follow --oneline <path>` for the spine files.
- `git log --grep` for renames, migrations, "remove", "replace", "split".
- Release tags and changelog entries for when behavior changed.

Use history to answer "why is it like this?", not to draw a timeline. A history map is optional and only when the current design is unintelligible without it.

## Parallel scouts

For a repo too large to read in one pass, spawn up to three scouts in parallel, each with a fresh context window:

1. Docs scout: purpose, vocabulary, claimed architecture, ADRs.
2. Code scout: entry points, spine files, core abstractions, data and external calls.
3. History scout: key commits, renames, migrations, hot spots.

Each scout returns at most 40 lines:

```
FINDING: <one line>
EVIDENCE: <path:line-or-range> (<symbol>) @ <short-sha>
CONFIDENCE: read | grep-only | inferred
```

Rules:

- The main agent reads every spine file itself. A scout's paraphrase is a pointer, not evidence.
- Scouts do not write the atlas. They return findings.
- If a scout returns `grep-only`, treat it as unverified until you read the file.

## Source rows

Keep `sources.md` open while reading. Add a row when a claim becomes likely to be drawn.

```
| ID | Claim | Evidence | Kind | Status |
| S1 | A skill is linked only if it has a SKILL.md. | `scripts/link-skills.sh:27-31` (`find`) @ `abc1234` | code | verified |
```

- Claim: one sentence a reader could act on.
- Evidence: repo-relative path with a line or line range plus a symbol, or a commit subject, plus the short SHA. The commit pins the lines.
- Line: the smallest range that supports the claim. Use `path:12` for one line and `path:12-34` for a block. If the file moves, the commit still resolves the old lines.
- Kind: `code`, `docs`, `history`.
- Status:
  - `verified`: you read the definition or ran the code.
  - `docs-drift`: docs say one thing, code does another. Code wins. Add a note.
  - `inferred`: the code does not state it directly. Maximum 3 rows. Add a note explaining the inference.

If a claim cannot get a row, it does not go in a drawing.

## Redaction

The atlas is a snapshot, not a leak.

- Never copy tokens, passwords, private URLs, customer names, internal hostnames, or secret values into an SVG, the README, or `sources.md`.
- If a mechanism depends on a secret, describe the mechanism and cite the config key or file, not the value.
- Redact at read time. Do not write a secret into a draft and remove it later; the draft may be saved.
- A redacted claim still needs a source row. Use the path and symbol, not the value.

## Docs drift

Docs drift is a finding, not a problem to fix.

- Trust the code.
- Mark the row `docs-drift`.
- Add one line to the README: "Docs say X; code does Y (S12)." Do not edit the docs.
- If the drift changes the reader's mental model, make it a map question.

## Stop condition

Stop reading when:

- You can answer the five questions in your own words.
- You know which three to five mechanisms matter, and which are detail.
- Every candidate map has at least one source row.
- You can name what you are deliberately not covering.

Then go to [STORYBOARD.md](STORYBOARD.md).
