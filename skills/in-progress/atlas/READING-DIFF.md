# Reading a Diff

The atlas is only as good as the reading behind it. This file is the evidence pass for diff mode. It ends when you can answer the five questions below without guessing. The Mermaid maps come after.

## The five questions

1. What does this change do, in one sentence?
2. Which behavior or contract changed?
3. Where does the changed behavior enter, flow, and exit?
4. What is affected outside the changed lines: callers, data, tests, config?
5. What would a reviewer get wrong if they only read the diff?

If you cannot answer one, keep reading. Do not draw.

## 1. Pin the target

There are three target modes. Resolve the mode before running any other command.

### Commit

```bash
git rev-parse --verify --short '<target>^{commit}'
git show --no-ext-diff --stat --summary --format=fuller <sha>
git rev-parse --verify '<sha>^'
git diff --no-ext-diff --no-textconv --stat <sha>^ <sha>
git diff --no-ext-diff --no-textconv --name-status -M <sha>^ <sha>
```

- The head is `<sha>`. The base is `<sha>^`.
- The commit subject and body are context, not evidence. The diff wins when they disagree.
- If `<sha>^` does not resolve, the commit is a root commit. See the root commit case below.

### Range

Ask or infer which range form the user gave.

- `A..B` is two-dot: the net difference between the two endpoints. Use `git diff A B`.
- `A...B` is three-dot: the changes on `B` since it diverged from `A`. Use `git merge-base A B`, then `git diff <merge-base> B`.
- If the user says "this branch", "this PR", or "since main", default to three-dot and record it in the header.
- If the merge base does not resolve, the repository may be shallow. Fall back to two-dot and say so. Do not fetch.

```bash
git rev-parse --verify --short <base> <head>
git log --oneline --no-merges <range>
git diff --no-ext-diff --no-textconv --stat <base> <head>
git diff --no-ext-diff --no-textconv --name-status -M <base> <head>
```

### Worktree

The working tree has no commit SHA of its own. Pin the base to `HEAD` and label the head as the worktree.

```bash
git rev-parse --short HEAD
git status --porcelain=v1
git diff --no-ext-diff --no-textconv --stat HEAD
git diff --no-ext-diff --no-textconv --cached
git diff --no-ext-diff --no-textconv
```

- `git status --porcelain` gives the full picture: staged, unstaged, untracked, deleted, renamed.
- `git diff --cached` is staged only. `git diff` is unstaged only. `git diff HEAD` is both, but it loses the staged/unstaged split.
- Untracked files appear as `?? <path>`. Read them directly; `git diff` does not include them.
- Do not run `git diff --no-index /dev/null <file>` as a shortcut. It is platform-sensitive and produces a different path shape.
- Label the atlas `worktree @ <short-sha>+dirty`. If there are untracked files, say `+untracked` in the prose.

### Merge commits

Default to the first-parent diff:

```bash
git rev-list --parents -n 1 <sha>
git diff --no-ext-diff --no-textconv --stat <sha>^1 <sha>
git show --no-ext-diff --no-textconv --first-parent <sha>
```

If the merge has a non-empty combined diff, read it for conflict resolutions and mention them separately. Do not present the first-parent diff as the whole merge.

### Root commits

A root commit has no parent. Use the empty tree as the base:

```bash
git rev-list --max-parents=0 <sha>
git diff --no-ext-diff --no-textconv --stat 4b825dc642cb6eb9a060e54bf8d69288fbee4904 <sha>
```

Only head references exist. Do not invent a base reference.

### Shallow clones

If `git merge-base` or `<sha>^` fails because history is missing, fall back to the closest available comparison and say so in `Not covered`. Do not run `git fetch`.

## 2. Measure before reading

Run the stats first. They tell you whether the diff is worth reading in full.

```bash
git diff --no-ext-diff --no-textconv --stat <base> <head>
git diff --no-ext-diff --no-textconv --numstat <base> <head>
git diff --no-ext-diff --no-textconv --name-status -M <base> <head>
git diff --no-ext-diff --no-textconv --dirstat=files,0 <base> <head>
```

- If the diff is empty, stop. Do not draw an empty atlas.
- Do not degrade a large diff to one overview map. A large added module is one responsibility area: fold it into one map that shows its entry point, public API, and tests, and put the remaining files, internals, and generated files in `Not covered`.
- If a change spans several areas, fold each large new module the same way. The other areas still get the maps their questions need.
- A file with a huge number of changed lines is usually generated, vendored, or a lockfile. Check `--name-status` before reading it.

## 3. Triage files

Read in this order:

| Priority | Files | Action |
| --- | --- | --- |
| 1 | Entry points, public APIs, core logic, schema, migrations | Read the hunks and enough context to see the enclosing function |
| 2 | Tests that cover the changed behavior | Read the changed tests and the assertions they exercise |
| 3 | Config, build, CI | Read the changed keys and how the code consumes them |
| 4 | Docs, comments | Read only changed hunks or one short grep window for intent and vocabulary |
| 5 | Lockfiles, generated files, vendored code, minified bundles, snapshots | Record the path and size, do not read line by line |
| 6 | Binary files, submodule pointers | Record the path and mode, do not diff |

- Read at most 15 source files in depth. Put the rest in `Not covered`.
- Read source in narrow windows: `grep -n` the symbol first, then read the enclosing function plus a few lines, or use `git diff -U8 --function-context`. Do not `cat` whole files.
- Do not read a whole design, architecture, or migration doc in diff mode. Use `git diff -- <doc>` for its changed part, or grep a heading or keyword and read one window of a few dozen lines. Keep the total prose doc reading to a few hundred lines. A design doc gives intent and vocabulary, not evidence.
- If a command output is persisted to a file, read only the slice you need, not the whole file.
- A rename appears as `R100 old new` in `--name-status`. Read the old path at the base and the new path at the head.
- A deletion appears as `D <path>`. Read it at the base.
- An addition appears as `A <path>`. Read it at the head.

### Optional scouts

For a multi-area diff, triage the diff into independent functional areas before reading every file in depth. An area is a behavior, module, or call path that can be read without the others.

- Dispatch at most one scout per area. Start each scout with a fresh context window.
- Give the scout the area name, its files, the base and head revisions, and [SCOUT-BRIEF.md](SCOUT-BRIEF.md).
- The scout gathers evidence only. It returns claims with `path:line`, `confidence`, and its own `Not covered` list. It does not draw maps or propose changes.
- The main agent merges and deduplicates the claims, then reads the cited lines for every key claim that reaches a map. A scout summary is a pointer, not evidence.
- If the diff has one functional area, skip the scouts and read it directly.

## 4. Read hunks with context

For each high-value file:

```bash
git diff --no-ext-diff --no-textconv --unified=8 --function-context <base> <head> -- <path>
git show <base>:<path>
git show <head>:<path>
```

- `--function-context` shows the enclosing function, which is usually the smallest unit that explains the change.
- Read the whole function, not only the changed lines. A one-line change can change the contract of the function around it.
- For a deleted function, read it at the base. For a new function, read it at the head.
- If a file has many hunks, read the hunks that change behavior, not every formatting or import change.
- For prose or config where line diff is noisy, try `git diff --word-diff`.

## 5. Search the impact

The diff shows what changed. The impact lives outside it.

- Callers: `git grep -n '<symbol>' <head> --`. For a deleted symbol, search at the base.
- Callees: read the functions the changed code calls. If the changed code only forwards to a helper, the helper may be the real behavior change.
- Tests: `git diff --no-ext-diff --name-only <base> <head> -- '*test*' '*spec*'`. A behavior change with no test change is a risk worth naming.
- Config and schema: `git diff --no-ext-diff --name-only <base> <head> -- '*.json' '*.yaml' '*.yml' '*.toml' '*.sql'`.
- A grep hit is a pointer, not evidence. Read the call site before you draw an edge.
- If the caller search is not exhaustive, say so in `Not covered`. Do not imply the map is complete.

## 6. Keep a claim ledger

Write claims to `ledger.md` while reading, in the temp directory from SKILL.md. The ledger does not ship, but it survives a context compaction, so append to it as you go and read it instead of re-reading source after a compaction.

| Field | Meaning |
| --- | --- |
| Claim | One sentence a reader could act on |
| Kind | `added`, `removed`, `changed`, or `impact` |
| File | Repo-relative path |
| Line | The smallest line or range that supports the claim |
| Symbol | Function, class, config key, or state |
| Revision | `head`, `base`, or `worktree` |
| Confidence | `read`, `inferred`, or `docs-drift` |

- Only `read` claims with a path and line enter a diagram.
- `inferred` claims go in prose and carry the word "inferred".
- `docs-drift` claims go in prose only. Code wins; do not edit the docs.
- A claim that cannot be tied to a location is not evidence. Cut it or put it in `Not covered`.

## 7. Evidence formats

- In a Mermaid flowchart label: the shortest unambiguous file name plus the line, for example `parser.ts:12-34`. Keep the file reference bare (no backticks). Wrap code symbols in the label in backticks.
- In the section `证据` (`Evidence`) line: the repo-relative path plus the line, for example `src/parser.ts:12-34`.
- Old behavior: append `@base`, for example `src/parser.ts:12-34@base`.
- Worktree: a current file uses `src/parser.ts:12-34`. A deleted file uses `src/parser.ts:12-34@base`.
- A file path without a line is allowed in an overview map, for example `src/parser.ts`.
- A decision node carries the question only, with no path or line. Put the reference on the step before the decision.
- Old or removed paths use a `boundary` node and a solid edge labeled `旧路径`, `删除`, or `removed`. Never use `-.->` for an old path; `-.->` means async or optional.

## 8. Redact secrets

Never copy any of these into a map, a label, or the prose:

- Tokens and keys: `ghp_`, `github_pat_`, `sk-`, `AKIA`, `-----BEGIN`.
- Assignments: `password=`, `passwd=`, `token=`, `secret=`, `api_key=`.
- Private URLs, internal hostnames, customer names, and account identifiers.
- Connection strings with credentials.

If a diff contains a secret value, name the file and the key, say that the value was redacted, and recommend rotating it. Do not reproduce the value even partially.

## 9. Stop conditions

Stop reading when all of these are true:

- The five questions can be answered without guessing.
- Every planned map has at least one verifiable reference.
- The last two files you read did not reveal new behavior.
- `Not covered` names the files and flows you skipped.

If a map still has no evidence, cut the map. Do not fill it with context nodes.

## 10. Edge cases

| Case | Handling |
| --- | --- |
| Empty diff | Stop and say there is nothing to map |
| Conflict markers in the worktree | Report the conflicted files. Do not infer the resolved behavior |
| Submodule pointer change | Record the path and the old/new pointer. Do not enter the submodule |
| Binary file | Record the path and size. Do not claim line-level behavior |
| File mode change | Record it. It is rarely worth a map |
| Rename plus edit | Read the old path at the base and the new path at the head. Mention the rename |
| Path with spaces | Quote it in every command |
| Windows path | Use `/` in the output. Keep backslashes out of labels |
| Shallow clone | Fall back and warn. Do not fetch |
| Unresolved submodule or LFS pointer | Record it in `Not covered` |
