# Scout Brief

A scout gathers evidence for one independent area of an atlas, in code mode or diff mode. It does not draw maps, make decisions, or edit files. The main agent merges the evidence and draws.

Start it with a fresh context window so it does not inherit the main conversation.

## Assignment

Fill in these fields before dispatching a scout:

| Field | Content |
| --- | --- |
| Mode | `code` or `diff` |
| Scope or target | The system or flow in code mode, or the commit, range, or worktree in diff mode |
| Area | One independent reading area: docs, code spine, history, a candidate L2 mechanism, or one functional area of a diff |
| Question | The behavior question this area should answer |
| Files | The repo-relative paths to read first |
| Revision | The pinned commit SHA in code mode, or the base and head in diff mode |

## Commands

Use the reading rules in [READING-CODE.md](READING-CODE.md) for code mode or [READING-DIFF.md](READING-DIFF.md) for diff mode.

```bash
# Both modes
git show <revision>:<path>
git grep -n '<symbol>' <revision> --

# Code mode
git log --oneline -n 50 -- <path>
git log --follow --oneline -- <path>

# Diff mode
git diff --no-ext-diff --no-textconv --unified=8 --function-context <base> <head> -- <path>
git show <base>:<path>
```

For a worktree, diff against `HEAD` and read untracked files directly.

## Return format

Return a short list of claims and a `Not covered` list. Keep the response under 40 lines.

```text
AREA: <area>
CLAIM: <one line a reader could act on>
EVIDENCE: <path:line-or-range> (<symbol>) @ <short-sha or head/base/worktree>
CONFIDENCE: read | grep-only | inferred
NOT COVERED: <path, flow, or question>
```

Repeat the `CLAIM` block for each finding in the area.

## Rules

- Read at the stated revision. Do not report a line that does not exist there.
- Read the actual definitions. A grep hit is a pointer, not evidence.
- Use `read` only for a fact you saw in the code. Use `grep-only` for a search hit you did not open, and `inferred` for a conclusion you did not verify.
- For a flow candidate, trace entry, hops, branches, and output. If it does not fit in one readable map, report the split or put the rest in `NOT COVERED`.
- Do not draw Mermaid maps. Do not write the report. Do not propose refactors, reviews, or edits.
- Do not copy secrets, tokens, passwords, private URLs, customer names, or internal hostnames. Cite the config key or path only.
- Put anything you did not read or could not verify in `NOT COVERED`. Do not guess.
- If you find work outside your area, note it in `NOT COVERED` instead of expanding the task.
- Return at most 20 claims. If the area needs more, split the area or move the rest to `NOT COVERED`.
