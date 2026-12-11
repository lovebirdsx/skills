# Output Contract

The atlas is a directory of plain files. The reader opens `README.md`; the SVGs carry the explanation; `sources.md` carries the evidence. No HTML, no build step, no external assets.

## Directory

```
<repo>/atlas/<scope-slug>/
  README.md
  01-overview.svg
  02-skeleton.svg
  03-<mechanism>.svg
  ...
  sources.md
```

- Pick the output directory from the user's request. If none was given, follow the repo's existing explainer convention. If there is none, use `atlas/<scope-slug>/` at the repo root.
- Never write into an existing atlas directory. If it exists, ask for a new scope slug or a new parent.
- `scope-slug` is kebab-case, 2 to 5 words, and names the system or flow, not the output (`skill-release`, not `code-atlas-2026`).
- Maps use a two-digit prefix and a kebab-case question slug: `03-frontmatter-check.svg`.
- 3 to 8 maps. Default 5. The map list is approved before drawing.

## Map metadata

Every SVG root carries the map metadata:

```svg
<svg xmlns="http://www.w3.org/2000/svg"
     width="1280" height="800" viewBox="0 0 1280 800"
     role="img" aria-labelledby="title desc"
     data-question="What does the frontmatter check reject?"
     data-level="L2"
     data-type="sequence"
     data-sources="S10 S11 S12">
  <title id="title">What does the frontmatter check reject?</title>
  <desc id="desc">A sequence with rule labels showing the three rejection cases and the exit result.</desc>
  ...
</svg>
```

- `data-question`: exactly the question the map answers. It must match the README heading.
- `data-level`: `L0`, `L1`, or `L2`.
- `data-type`: one of `system-context`, `skeleton`, `sequence`, `state`, `layers`, `zoom`. A question about what a check rejects, allows, or requires still uses the layout that carries the cases: `sequence` or `state` with rule labels, not a bare call sequence.
- `data-sources`: space-separated source IDs used anywhere in the map.
- Nodes carry `data-node="true"`; callouts carry `data-callout="N"`; a node or callout may carry `data-source="S10"`.
- SVG is XML, not HTML. Every attribute needs a quoted value, and attribute names are unique within a tag. Write `data-node="true"`, not `data-node`. The validator rejects bare, unquoted, and duplicate attributes, plus raw `&` or `<`.
- The footer carries the repo name, the short commit SHA, the date, `map N/M`, and the scope.

## README

The README is the reading path, not the explanation. It should take under ten minutes to read end to end.

```markdown
# <Scope> code atlas

<One sentence: what this atlas explains, and for whom.>

**Scope:** <what is inside> · **Commit:** `<sha>` · **Audience:** <reader> · **Maps:** <n>

## How to read this atlas

1. Start with map 1 and read the drawing before the text.
2. Use the numbered callouts to connect the drawing to the three things worth noticing.
3. Open the code entry only when you want the detail. The atlas is an index, not a replacement for the code.

## Map index

| # | Question | Level | Code entry |
| --- | --- | --- | --- |
| 1 | <question> | L0 | `path:12-34` (`Symbol`) |

## 1. <Question>

![Map 1: <short title>](01-overview.svg)

**Takeaway:** <one sentence.>

**Look for:**
1. <phrase>
2. <phrase>

**Code entry:** `path:12-34` (`Symbol`) @ `<sha>`

**Next:** [2. <next question>](#2-<slug>)

## Not covered

- <what was deliberately left out, with a code entry>

## Sources

Every drawn claim has a row in [sources.md](sources.md).
```

Rules:

- The heading is the question. Use the same words as `data-question`.
- `Takeaway` is one sentence. It states the answer, not what the map shows.
- `Look for` has one item per callout, same count, same order. Each item is a phrase, not a paragraph. If the map title asks what a check rejects or allows, the items name the cases and the drawing shows them; a callout number alone is not enough.
- `Code entry` is a repo-relative path with a line or line range, a symbol name, and the short commit SHA: `path:12` or `path:12-34`. The commit pins the lines.
- `Next` points to the next map's anchor. The last map points to `#not-covered`.
- `Not covered` is mandatory and lists 3 to 6 deliberate omissions, each with a code entry. A file entry carries a line or line range; a whole directory can stay a directory. An empty list means the atlas is pretending to be complete.
- The README is 250 lines or fewer. If it grows, cut prose, not maps.
- Write in the user's language. Keep code identifiers, paths, commit subjects, and domain terms in their original language.
- Keep the four section headings and the bold labels (`Takeaway`, `Look for`, `Code entry`, `Next`) in English so the validator and readers share anchors. The prose under them follows the user's language.

## sources.md

```markdown
# Sources

Snapshot: `<sha>` on <date>.

| ID | Claim | Evidence | Kind | Status |
| --- | --- | --- | --- | --- |
| S1 | A skill directory is linked only if it has a `SKILL.md`. | `scripts/link-skills.sh:27-31` (`find`) @ `abc1234` | code | verified |
| S2 | The README says the plugin ships the promoted set. | `README.md:40-52`, section "Install" @ `abc1234` | docs | verified |
| S3 | The marketplace version is synced on release. | commit `abc1234` "plugin: declare the version..." | history | verified |
```

Rules:

- One row per drawn claim. A claim is anything a reader could act on: a flow, a rule, a boundary, a state, a responsibility.
- `Evidence` uses a repo-relative path with a line or line range plus a symbol, or a commit subject, plus the short SHA. The commit pins the lines. A range should cover the claim, not the whole file.
- Never write a secret value, token, private URL, customer name, or internal hostname into a Claim or Evidence cell. Cite the config key or path instead.
- `Kind` is `code`, `docs`, or `history`.
- `Status` is `verified` (read in the code), `docs-drift` (docs disagree, code wins, note the conflict), or `inferred` (the code does not state it directly, max 3 rows, each with a note).
- If `Status` is `inferred`, put the note in parentheses in the Claim cell, for example `The retry loop doubles the timeout (inferred from the backoff table).`
- Every `data-source` in every SVG resolves to a row. Every row is referenced by at least one map or README section.
- Do not edit the target repo's docs to resolve a drift. Record it and move on.

## Limits

| Item | Limit |
| --- | --- |
| Maps | 3 to 8, default 5 |
| Nodes per map | 5 to 9, layer budgets in `STORYBOARD.md` |
| Callouts per map | 0 to 3 |
| Text size | 11px minimum |
| README | 250 lines |
| sources.md | 200 lines |
| SVG file | 80KB, 400 lines |
| Inferred claims | 3 |

## Done when

- The directory contains only `README.md`, numbered SVGs, and `sources.md`.
- Every map has a question, a level, a type, a source list, a footer commit, and a code entry with a line or line range.
- The README has the index, one section per map, `Not covered`, and a link to sources.
- Every drawn claim has a source row with a path and a line or line range, and every source ID resolves.
- Every SVG parses as strict XML: no bare attributes, unquoted values, duplicate attributes, or raw `&`.
- Every code entry and every code or docs source row has a path with a line or line range. No placeholders, no em-dash or en-dash.
- The atlas opens from the file system with no server and no network.
