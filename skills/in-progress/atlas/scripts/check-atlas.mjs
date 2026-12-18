#!/usr/bin/env node
// Validate an atlas report in code or diff mode. Uses only Node built-ins.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { strict as assert } from "node:assert";

const DIRECTIONS = new Set(["TB", "TD", "LR", "RL"]);
const LEVELS = new Set(["L0", "L1", "L2"]);
const CARD_SUBGRAPH = 'subgraph CARD[" "]';
const CARD_STYLE = "style CARD fill:#FFFFFF,stroke:#6B7280,stroke-width:1px";
const EDGE_LINK_STYLE = "linkStyle default stroke:#374151";
const MAX_LABEL_WIDTH = 40;
const MAX_DECISION_WIDTH = 24;
const MAX_SEQUENCE_LABEL = 50;
const MAX_RANKS = 6;
const MAX_WIDE = 4;
const MAX_SHAPES = 3;
const MAX_LOOK_FOR = 3;

const INIT_LINE = "%%{init: {'theme':'base','themeVariables':{'fontFamily':'Segoe UI, Microsoft YaHei, PingFang SC, Noto Sans CJK SC, sans-serif','fontSize':'16px','primaryColor':'#FFFFFF','primaryTextColor':'#1A1A1A','primaryBorderColor':'#4B5563','lineColor':'#374151','tertiaryColor':'#F9FAFB'}}}%%";

const CLASS_STYLES = {
  accent: "fill:#C7D2FE,stroke:#3730A3,stroke-width:2px,color:#1A1A1A",
  context: "fill:#F9FAFB,stroke:#6B7280,stroke-width:1px,color:#1A1A1A",
  external: "fill:#FFFFFF,stroke:#374151,stroke-width:1px,stroke-dasharray:6 3,color:#1A1A1A",
  boundary: "fill:#FCA5A5,stroke:#B91C1C,stroke-width:2px,color:#1A1A1A",
  async: "fill:#FDE68A,stroke:#92400E,stroke-width:1px,stroke-dasharray:6 3,color:#1A1A1A",
  data: "fill:#A5F3FC,stroke:#155E75,stroke-width:1px,color:#1A1A1A",
  output: "fill:#86EFAC,stroke:#166534,stroke-width:2px,color:#1A1A1A",
  rule: "fill:#FFFFFF,stroke:#B91C1C,stroke-width:1px,color:#B91C1C",
};
const CLASS_NAMES = Object.keys(CLASS_STYLES);
const INIT_HEX = ["#FFFFFF", "#1A1A1A", "#4B5563", "#374151", "#F9FAFB"];
const ALLOWED_HEX = new Set(
  [
    ...INIT_HEX,
    ...Object.values(CLASS_STYLES).flatMap((value) => value.match(/#[0-9A-Fa-f]{6}/g) || []),
  ].map((value) => value.toUpperCase()),
);

const SECRET_PATTERNS = [
  /ghp_[A-Za-z0-9]{20,}/,
  /github_pat_[A-Za-z0-9_]{20,}/,
  /sk-[A-Za-z0-9]{20,}/,
  /AKIA[0-9A-Z]{16}/,
  /-----BEGIN [A-Z ]+-----/,
];

const LABELS = {
  zh: {
    howToRead: "## 如何阅读这张图谱",
    mapIndex: "## 地图索引",
    target: "## 目标",
    indexHeader: "| # | 问题 | 层级 | 类型 | 证据 |",
    scope: "范围",
    commit: "提交",
    audience: "读者",
    maps: "图谱数",
    object: "对象",
    base: "基线",
    change: "变更",
    level: "层级",
    type: "类型",
    takeaway: "结论",
    lookFor: "看图要点",
    evidence: "证据",
    next: "下一张",
    notCovered: "## 未覆盖",
  },
  en: {
    howToRead: "## How to read this atlas",
    mapIndex: "## Map index",
    target: "## Target",
    indexHeader: "| # | Question | Level | Type | Evidence |",
    scope: "Scope",
    commit: "Commit",
    audience: "Audience",
    maps: "Maps",
    object: "Object",
    base: "Base",
    change: "Change",
    level: "Level",
    type: "Type",
    takeaway: "Takeaway",
    lookFor: "Look for",
    evidence: "Evidence",
    next: "Next",
    notCovered: "## Not covered",
  },
};

function issue(level, file, line, message) {
  return { level, file, line: line || 0, message };
}

function fatal(message) {
  console.error(message);
  process.exit(2);
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const RULES_TEXT = `Atlas validator rules. Do not read this script's source; this list is the rule set.

Usage:
  code: node check-atlas.mjs <draft.md> --repo <repo> --mode code
  diff: node check-atlas.mjs <draft.md> --repo <repo> --mode diff --target commit|range|worktree --base <sha> --head <sha>
  options: --skip-repo (skip git path and line checks), --self-test, --rules, --help
Exit code is 1 when any error is reported. Fix every error and explain or fix every warning.

REPORT-WIDE (error unless marked warning)
- One language only: the Chinese label set or the English label set, never both.
  zh labels: 如何阅读这张图谱, 地图索引, 目标, 范围, 提交, 读者, 图谱数, 对象, 基线, 变更, 层级, 类型, 结论, 看图要点, 证据, 下一张, 未覆盖
  en labels: How to read this atlas, Map index, Target, Scope, Commit, Audience, Maps, Object, Base, Change, Level, Type, Takeaway, Look for, Evidence, Next, Not covered
- No em-dash or en-dash anywhere.
- No placeholder text: TODO, TBD, FIXME, XXX, {{...}}, <question>, <path>, <sha>, <module>.
- No secret patterns (ghp_, github_pat_, sk-, AKIA, -----BEGIN), no http(s):// URLs, no ![...] images or <svg>, <script>, <iframe>.

CODE MODE
- Starts with a # title. Has "## 如何阅读这张图谱" and "## 地图索引" (or the English pair).
- Metadata: **范围:**, **提交:** (7-40 hex SHA, optional +dirty), **读者:** (warning when missing), **图谱数:** equal to the map count.
- At least 3 maps: one L0, one L1, one or more L2. Map numbers start at 1 and are contiguous.
- Map index header: | # | 问题 | 层级 | 类型 | 证据 | (English: | # | Question | Level | Type | Evidence |).
- One index row per map. Question, level, type, and first evidence ref match the map section.
- Every evidence ref needs path:line or path:start-end and must resolve at the header commit with in-range lines (skipped with --skip-repo).
- L0 diagrams must not contain file names or line numbers.
- Flowchart display names must resolve to one file at the commit; ambiguous or unknown names warn.

DIFF MODE
- Starts with "## 目标" (or "## Target") and a header with **对象:**, **基线:**, **变更:**, **图谱数:**.
- **对象:** starts with the --target word: commit, range, or worktree.
- At least 1 map; header map count matches.
- Every map needs at least one ref that resolves and points to a changed file; a ref to an unchanged file warns.
- Bare file paths are allowed in Evidence in diff mode. Code mode needs path:line or path:start-end.
- @base, @head, and @worktree select the revision; default is head (worktree for target worktree).
- Short paths resolve by unique suffix; ambiguous paths warn, missing paths and out-of-range lines error.

MAP SECTION (every map)
- <a id="N"></a> on the line directly before "## N. <question>".
- The question ends with ? or ？.
- **层级:** L0|L1|L2 in code mode. **类型:** <label> (<mermaid-type>) in both modes; label is non-empty.
- Exactly one closed mermaid block. Its first non-comment line is the declaration and equals <mermaid-type>.
- **结论:** one non-empty line.
- **看图要点:** optional. When present it needs 1 to 3 numbered items; each backticked label or symbol should appear in the diagram (warning).
- **证据:** at least one backticked path:line or path:start-end, optional (symbol) after the ref. The symbol is backticked inside parentheses.
- **下一张:** required on every map except the last and should point to #<next number> (warning). With a Not covered section, the last map must point to #not-covered (error); without one, a #not-covered link errors.
- "## 未覆盖" or "## Not covered" needs <a id="not-covered"></a> on the line before it and at least one list item. Code mode items need a backticked path ending in / or with :line or :start-end.
- accTitle must match the heading after case and trailing punctuation are normalized (error for flowchart, warning for native). accDescr is required and warns above 200 characters.

LABELS AND SYMBOLS
- Wrap code identifiers in backticks in prose and in Mermaid labels for clickable symbol links. Backticks work in composite flowchart node labels, edge labels, and subgraph titles, and in native diagram text and notes. A whole-label backticked node (Id["\`HostDialogs\`"]) is valid.
- Backticks are markup: they do not count toward label width limits. Backticks around non-symbol text are allowed and do not error.
- Unbalanced backticks on a Mermaid content line are an error.
- Flowchart: the validator warns when a symbol named in the Evidence line (\`path:line\` (\`symbol\`)) appears unbackticked in a node label, edge label, or subgraph title.

FLOWCHART (error unless marked warning)
- Line 1 is the shared %%{init...}%% line exactly; one flowchart TB|TD|LR|RL declaration.
- Exactly one subgraph CARD[" "] wrapping every node and edge; first line inside is direction <same as flowchart>.
- Exactly one style CARD fill:#FFFFFF,stroke:#6B7280,stroke-width:1px; exactly one linkStyle default stroke:#374151, as the last line.
- All 8 classDef lines (accent, context, external, boundary, async, data, output, rule) match exactly; no extra or duplicate classDef.
- One node per line: id[...]:::class, unique ids, every node has a palette class.
- One edge per line: A -->|"label"| B, every edge labeled, endpoints declared.
- No click, href, link, external URL, javascript:, href=, script, or iframe; only <br/> is allowed as HTML; hex colors only from the palette.
- Exactly 1 accent node; at most 3 shape kinds (rectangle, stadium, diamond, cylinder, circle).
- Node label line at most 40 width units (CJK counts as 2; backticks do not count); diamond line at most 24; a diamond carries no path:line.
- Main axis at most 6 ranks; at most 4 nodes side by side in a rank (longest-path estimate; cycles skip the rank check).
- A subgraph with 3 or more nodes warns when its direction repeats the parent axis or when edges cross its boundary; verify the render.

NATIVE DIAGRAMS
- sequenceDiagram: no rect, box, click, href, link, classDef, style, or %%{init. One level of alt/else/end only. At least 1 message. Undeclared participants warn. Message label at most 50 units. Diff mode warns when no Note marks the change.
- stateDiagram-v2: same forbidden list. At least 1 transition. Transition label at most 40 units. Diff mode warns when no note marks the change.
- classDiagram: same forbidden list. Diff mode needs at least one <<changed>> class. Relation label at most 40 units.
- Other native types: no %%{init, style, classDef, custom colors, click, href, link, script, or iframe; must have content.
- Missing accTitle or accDescr on native diagrams warns.
- Unrecognized lines in flowchart, sequence, state, and class diagrams warn.

Visual checks the validator does not run: Mermaid rendering, label clipping, aspect ratio, grayscale legibility, symbol-link coverage beyond Evidence symbols, and the four review tests. Run those by hand when a renderer is available.
`;

function main() {
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h") || args.includes("--rules")) {
    console.log(RULES_TEXT);
    return;
  }
  if (args.includes("--self-test")) {
    runSelfTest();
    return;
  }
  const options = parseArgs(args);
  const text = readFileSync(options.file, "utf8");
  const issues =
    options.mode === "code"
      ? checkCodeReport(text, options)
      : checkDiffReport(text, options);
  report(issues, options.file);
  process.exitCode = issues.some((item) => item.level === "error") ? 1 : 0;
}

function parseArgs(args) {
  const options = {
    file: null,
    repo: process.cwd(),
    mode: null,
    target: null,
    base: null,
    head: null,
    skipRepo: false,
  };
  const positional = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--repo") options.repo = args[++i];
    else if (arg === "--mode") options.mode = args[++i];
    else if (arg === "--target") options.target = args[++i];
    else if (arg === "--base") options.base = args[++i];
    else if (arg === "--head") options.head = args[++i];
    else if (arg === "--skip-repo") options.skipRepo = true;
    else if (arg.startsWith("--")) fatal(`Unknown option: ${arg}`);
    else positional.push(arg);
  }
  if (positional.length !== 1) {
    fatal(
      "Usage: node check-atlas.mjs <report.md> --repo <repo> --mode code|diff [--target commit|range|worktree --base <sha> --head <sha>] [--skip-repo] [--self-test] [--rules]",
    );
  }
  options.file = resolve(positional[0]);
  options.repo = resolve(options.repo);
  if (!["code", "diff"].includes(options.mode)) {
    fatal("--mode must be code or diff");
  }
  if (options.mode === "diff") {
    if (!["commit", "range", "worktree"].includes(options.target)) {
      fatal("--target must be commit, range, or worktree");
    }
    if (!options.base || !options.head) {
      fatal("--base and --head are required for diff mode");
    }
  }
  return options;
}

function report(issues, file) {
  for (const item of issues) {
    console.log(`${item.level} ${item.file}${item.line ? `:${item.line}` : ""} ${item.message}`);
  }
  const errors = issues.filter((item) => item.level === "error").length;
  const warnings = issues.length - errors;
  console.log(`\n${errors} error(s), ${warnings} warning(s).`);
  if (errors === 0) console.log("Atlas checks passed.");
}

function atlasLanguage(text) {
  const prose = (text || "")
    .replace(/```[\s\S]*?```/g, "")
    .replace(/`[^`]*`/g, "");
  const cjk = (prose.match(/[一-鿿]/g) || []).length;
  const latin = (prose.match(/[A-Za-z]{2,}/g) || []).length;
  return cjk > latin ? "zh" : "en";
}

function languageSignals(set) {
  return [
    set.howToRead,
    set.mapIndex,
    set.target,
    set.notCovered,
    `**${set.scope}:**`,
    `**${set.commit}:**`,
    `**${set.audience}:**`,
    `**${set.maps}:**`,
    `**${set.object}:**`,
    `**${set.base}:**`,
    `**${set.change}:**`,
    `**${set.level}:**`,
    `**${set.type}:**`,
    `**${set.takeaway}:**`,
    `**${set.lookFor}:**`,
    `**${set.evidence}:**`,
    `**${set.next}:**`,
  ];
}

function detectLabels(text, issues) {
  const zh = languageSignals(LABELS.zh).some((signal) => text.includes(signal));
  const en = languageSignals(LABELS.en).some((signal) => text.includes(signal));
  if (zh && en) {
    issues.push(issue("error", "report", 0, "mixed Chinese and English headings or labels"));
    return null;
  }
  if (zh) return LABELS.zh;
  if (en) return LABELS.en;
  return LABELS[atlasLanguage(text)];
}

function checkCommon(text, issues) {
  const dashes = String.fromCharCode(0x2014, 0x2013);
  if ([...text].some((char) => dashes.includes(char))) {
    issues.push(issue("error", "report", 0, "em-dash or en-dash is not allowed"));
  }
  if (/\b(TODO|TBD|FIXME|XXX)\b|\{\{|<question>|<path>|<sha>|<module>/i.test(text)) {
    issues.push(issue("error", "report", 0, "placeholder text is not allowed"));
  }
  for (const pattern of SECRET_PATTERNS) {
    const match = text.match(pattern);
    if (match) {
      issues.push(
        issue(
          "error",
          "report",
          0,
          `possible secret value detected (${match[0].slice(0, 12)}); redact it before delivery`,
        ),
      );
      break;
    }
  }
  if (/https?:\/\//i.test(text)) {
    issues.push(issue("error", "report", 0, "external URL is not allowed"));
  }
  if (/!\[|<svg|<script|<iframe/i.test(text)) {
    issues.push(issue("error", "report", 0, "images, SVG, script, and iframe are not allowed"));
  }
  return detectLabels(text, issues);
}

function fieldValue(text, label) {
  const re = new RegExp(`\\*\\*${escapeRegExp(label)}:\\*\\*\\s*([^·\\n]*)`);
  const match = text.match(re);
  return match ? match[1].trim() : null;
}

function sectionBody(text, heading) {
  const start = text.indexOf(heading);
  if (start === -1) return "";
  const rest = text.slice(start + heading.length);
  const next = rest.search(/\n##\s+/);
  return next === -1 ? rest : rest.slice(0, next);
}

function normalizeText(text) {
  return text.replace(/\s+/g, " ").trim().replace(/[?.!。？！]+$/g, "").toLowerCase();
}

function displayWidth(text) {
  let width = 0;
  for (const char of text.replace(/`/g, "")) {
    width += isWideChar(char.codePointAt(0)) ? 2 : 1;
  }
  return width;
}

function hasUnbalancedBackticks(text) {
  return (text.match(/`/g) || []).length % 2 === 1;
}

function unbacktickedLabelText(text) {
  return text
    .replace(/`[^`\n]*`/g, " ")
    .replace(/[A-Za-z0-9_./-]+:\d+(?:-\d+)?(?:@(?:base|head|worktree))?/g, " ")
    .replace(/[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)+/g, " ")
    .replace(
      /[A-Za-z0-9_./-]+\.(?:tsx?|jsx?|mjs|cjs|json|ya?ml|md|txt|css|html|py|go|rs|java|kt|cs|cpp|cc|h|hpp|sh|bash|ps1|sql|toml|xml|svg)\b/g,
      " ",
    );
}

function isWideChar(code) {
  return (
    (code >= 0x1100 && code <= 0x115f) ||
    (code >= 0x2e80 && code <= 0xa4cf) ||
    (code >= 0xac00 && code <= 0xd7a3) ||
    (code >= 0xf900 && code <= 0xfaff) ||
    (code >= 0xfe30 && code <= 0xfe4f) ||
    (code >= 0xff00 && code <= 0xff60) ||
    (code >= 0xffe0 && code <= 0xffe6)
  );
}

function splitEvidenceItems(text) {
  const items = [];
  let current = "";
  let inTick = false;
  let paren = 0;
  for (const char of text) {
    if (char === "`") inTick = !inTick;
    if (!inTick) {
      if (char === "(") paren += 1;
      else if (char === ")") paren = Math.max(0, paren - 1);
    }
    if (char === "," && !inTick && paren === 0) {
      items.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  if (current.trim()) items.push(current);
  return items.map((item) => item.trim()).filter(Boolean);
}

function parseRefToken(token) {
  const value = token.trim().replace(/^`|`$/g, "");
  const match = value.match(/^(.+?)(?::(\d+)(?:-(\d+))?)?(?:@(base|head|worktree))?$/);
  if (!match) return null;
  const path = match[1];
  if (!path || /\s/.test(path)) return null;
  const start = match[2] ? Number(match[2]) : null;
  const end = match[3] ? Number(match[3]) : start;
  return { path, start, end, rev: match[4] || null };
}

function parseEvidenceLine(text, mode, issues, line) {
  const refs = [];
  for (const item of splitEvidenceItems(text)) {
    const tick = item.match(/^`([^`]+)`/);
    const token = tick ? tick[1].trim() : item.split(/\s+/)[0].replace(/^`|`$/g, "");
    const ref = parseRefToken(token);
    if (!ref) {
      issues.push(issue("error", "report", line, `cannot parse evidence reference: ${item}`));
      continue;
    }
    if (mode === "code" && ref.start === null) {
      issues.push(issue("error", "report", line, `code evidence reference needs a line or line range: ${token}`));
    }
    const symbol = item.match(/\(\s*`([^`]+)`\s*\)/);
    if (symbol) ref.symbol = symbol[1].trim();
    refs.push(ref);
  }
  return refs;
}

function parseFirstRef(text) {
  const items = splitEvidenceItems(text);
  if (items.length === 0) return null;
  const tick = items[0].match(/^`([^`]+)`/);
  const token = tick ? tick[1].trim() : items[0].split(/\s+/)[0].replace(/^`|`$/g, "");
  return parseRefToken(token);
}

function extractLineRefs(text) {
  const refs = [];
  const pattern = /([A-Za-z0-9_./-]+):(\d+)(?:-(\d+))?(?:@(base|head|worktree))?/g;
  let match;
  while ((match = pattern.exec(text))) {
    const path = match[1];
    if (!/[./]/.test(path)) continue;
    if (/^(https?|ftp)$/i.test(path)) continue;
    refs.push({
      path,
      start: Number(match[2]),
      end: match[3] ? Number(match[3]) : Number(match[2]),
      rev: match[4] || null,
    });
  }
  return refs;
}

function parseTypeField(raw) {
  const match = raw.match(/^(.+?)\s*\(([^()]+)\)\s*$/);
  if (!match) return { label: raw.trim(), diagramType: null, raw: raw.trim() };
  return {
    label: match[1].trim(),
    diagramType: match[2].trim(),
    raw: raw.trim(),
  };
}

function checkMapAnchors(lines, issues) {
  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].trim().match(/^##\s+(\d+)\.\s+(.+)$/);
    if (!match) continue;
    let previous = i - 1;
    while (previous >= 0 && !lines[previous].trim()) previous--;
    if (previous < 0 || lines[previous].trim() !== `<a id="${match[1]}"></a>`) {
      issues.push(
        issue(
          "error",
          "report",
          i + 1,
          `map ${match[1]} is missing <a id="${match[1]}"></a> on the line before its heading`,
        ),
      );
    }
  }
}

function extractMaps(lines, labels, mode, issues) {
  const maps = [];
  for (let i = 0; i < lines.length; i++) {
    const anchor = lines[i].trim().match(/^<a id="(\d+)"><\/a>$/);
    if (!anchor) continue;
    let headingLine = i + 1;
    while (headingLine < lines.length && !lines[headingLine].trim()) headingLine++;
    const heading = (lines[headingLine] || "").trim().match(/^##\s+(\d+)\.\s+(.+)$/);
    if (!heading) {
      issues.push(issue("error", "report", i + 1, "anchor is not followed by a numbered question heading"));
      continue;
    }
    if (Number(anchor[1]) !== Number(heading[1])) {
      issues.push(issue("error", "report", i + 1, "anchor number does not match the heading number"));
    }
    let end = lines.length;
    for (let j = headingLine + 1; j < lines.length; j++) {
      const trimmed = lines[j].trim();
      if (
        /^<a id="\d+"><\/a>$/.test(trimmed) ||
        trimmed === '<a id="not-covered"></a>' ||
        trimmed === labels.notCovered
      ) {
        end = j;
        break;
      }
    }
    maps.push(parseMap(lines, i, headingLine, end, labels, mode, issues));
  }
  return maps;
}

function parseMap(lines, anchorLine, headingLine, endLine, labels, mode, issues) {
  const headingMatch = lines[headingLine].trim().match(/^##\s+(\d+)\.\s+(.+)$/);
  const map = {
    anchorLine: anchorLine + 1,
    headingLine: headingLine + 1,
    number: Number(headingMatch[1]),
    question: headingMatch[2].trim(),
    typeRaw: "",
    typeLabel: "",
    diagramType: null,
    level: "",
    mermaid: [],
    mermaidLine: headingLine + 1,
    accTitle: "",
    accDescr: "",
    takeaway: "",
    lookForItems: [],
    evidenceRefs: [],
    evidenceLine: 0,
    next: false,
    nextText: "",
    declaredType: "",
  };
  const bodyLines = lines.slice(headingLine + 1, endLine);
  const bodyText = bodyLines.join("\n");

  if (!/[?？]\s*$/.test(map.question)) {
    issues.push(issue("error", "report", map.headingLine, "map heading must be a question ending with ? or ？"));
  }

  if (mode === "code") {
    const levelMatch = bodyText.match(new RegExp(`\\*\\*${escapeRegExp(labels.level)}:\\*\\*\\s*([A-Za-z0-9]+)`));
    if (!levelMatch) {
      issues.push(issue("error", "report", map.headingLine, `map is missing **${labels.level}:**`));
    } else {
      map.level = levelMatch[1];
      if (!LEVELS.has(map.level)) {
        issues.push(issue("error", "report", map.headingLine, `invalid Level: ${map.level}`));
      }
    }
  }

  const typePrefix = `**${labels.type}:**`;
  const typeIndex = bodyLines.findIndex((line) => line.trim().includes(typePrefix));
  if (typeIndex < 0) {
    issues.push(issue("error", "report", map.headingLine, `map is missing **${labels.type}:**`));
  } else {
    const typeLine = bodyLines[typeIndex].trim();
    const typeStart = typeLine.indexOf(typePrefix) + typePrefix.length;
    const rawType = typeLine.slice(typeStart).split("·")[0].trim();
    map.typeRaw = rawType;
    map.typeLine = headingLine + typeIndex + 2;
    const parsed = parseTypeField(rawType);
    map.typeLabel = parsed.label;
    map.diagramType = parsed.diagramType;
    if (!parsed.label) {
      issues.push(issue("error", "report", map.typeLine, "type label is empty"));
    }
    if (!parsed.diagramType) {
      issues.push(issue("error", "report", map.typeLine, "type field must include the mermaid type in parentheses"));
    } else if (!/^[A-Za-z][\w-]*$/.test(parsed.diagramType)) {
      issues.push(issue("error", "report", map.typeLine, `invalid mermaid type: ${parsed.diagramType}`));
    }
  }

  const mermaidStarts = bodyLines
    .map((line, index) => (line.trim() === "```mermaid" ? index : -1))
    .filter((index) => index >= 0);
  if (mermaidStarts.length === 0) {
    issues.push(issue("error", "report", map.headingLine, "map is missing a mermaid block"));
  } else if (mermaidStarts.length > 1) {
    issues.push(issue("error", "report", map.headingLine, "map has more than one mermaid block"));
  } else {
    const start = mermaidStarts[0];
    const finish = bodyLines.findIndex((line, index) => index > start && line.trim() === "```");
    if (finish < 0) {
      issues.push(issue("error", "report", map.headingLine, "mermaid block is not closed"));
    } else {
      map.mermaid = bodyLines.slice(start + 1, finish);
      map.mermaidLine = headingLine + start + 2;
    }
  }

  if (map.mermaid.length > 0) {
    const content = map.mermaid.map((line) => line.trim()).filter(Boolean);
    for (const line of content) {
      if (line.startsWith("accTitle:")) map.accTitle = line.slice("accTitle:".length).trim();
      if (line.startsWith("accDescr:")) map.accDescr = line.slice("accDescr:".length).trim();
    }
    const declaration = content.find((line) => !line.startsWith("%%"));
    map.declaredType = declaration ? declaration.split(/\s+/)[0] : "";
    if (!map.declaredType || !/^[A-Za-z][\w-]*$/.test(map.declaredType)) {
      issues.push(issue("error", "report", map.mermaidLine, "mermaid block has no diagram declaration"));
    } else if (map.diagramType && map.diagramType !== map.declaredType) {
      issues.push(
        issue(
          "error",
          "report",
          map.typeLine || map.mermaidLine,
          `type field says ${map.diagramType}, diagram is ${map.declaredType}`,
        ),
      );
    }
    if (map.accTitle && map.accDescr && map.accDescr.length > 200) {
      issues.push(issue("warning", "report", map.mermaidLine, "accDescr is longer than 200 characters"));
    }
    if (map.accTitle && normalizeText(map.accTitle) !== normalizeText(map.question)) {
      const level = map.declaredType === "flowchart" ? "error" : "warning";
      issues.push(issue(level, "report", map.mermaidLine, "accTitle does not match the heading"));
    }
  }

  const takeawayMatch = bodyText.match(
    new RegExp(`\\*\\*${escapeRegExp(labels.takeaway)}:\\*\\*\\s*([^\\n]+)`),
  );
  if (!takeawayMatch || !takeawayMatch[1].trim()) {
    issues.push(issue("error", "report", map.headingLine, `map is missing **${labels.takeaway}:**`));
  } else {
    map.takeaway = takeawayMatch[1].trim();
  }

  const lookForPrefix = `**${labels.lookFor}:**`;
  const lookIndex = bodyLines.findIndex((line) => line.trim().startsWith(lookForPrefix));
  if (lookIndex >= 0) {
    const items = [];
    for (let i = lookIndex + 1; i < bodyLines.length; i++) {
      const trimmed = bodyLines[i].trim();
      if (!trimmed) continue;
      if (/^\d+\.\s+/.test(trimmed)) items.push(trimmed);
      else break;
    }
    map.lookForItems = items;
    if (items.length === 0) {
      issues.push(issue("error", "report", map.headingLine, `**${labels.lookFor}:** needs at least one item`));
    }
    if (items.length > MAX_LOOK_FOR) {
      issues.push(
        issue(
          "error",
          "report",
          map.headingLine,
          `has ${items.length} ${labels.lookFor} items; the maximum is ${MAX_LOOK_FOR}`,
        ),
      );
    }
  }

  const evidencePrefix = `**${labels.evidence}:**`;
  const evidenceIndex = bodyLines.findIndex((line) => line.trim().startsWith(evidencePrefix));
  if (evidenceIndex < 0) {
    issues.push(issue("error", "report", map.headingLine, `map is missing **${labels.evidence}:**`));
  } else {
    map.evidenceLine = headingLine + evidenceIndex + 2;
    const rawEvidence = bodyLines[evidenceIndex].trim().slice(evidencePrefix.length).trim();
    map.evidenceRefs = parseEvidenceLine(rawEvidence, mode, issues, map.evidenceLine);
    if (map.evidenceRefs.length === 0) {
      issues.push(issue("error", "report", map.evidenceLine, "map has no evidence references"));
    }
  }

  const nextPrefix = `**${labels.next}:**`;
  const nextIndex = bodyLines.findIndex((line) => line.trim().startsWith(nextPrefix));
  if (nextIndex >= 0) {
    map.next = true;
    map.nextText = bodyLines[nextIndex].trim().slice(nextPrefix.length).trim();
  }

  return map;
}

function checkNotCovered(lines, labels, mode, issues) {
  const headingIndex = lines.findIndex((line) => line.trim() === labels.notCovered);
  if (headingIndex < 0) {
    const anchorIndex = lines.findIndex((line) => line.trim() === '<a id="not-covered"></a>');
    if (anchorIndex >= 0) {
      issues.push(issue("error", "report", anchorIndex + 1, "not-covered anchor has no Not covered heading"));
    }
    return { found: false };
  }
  let previous = headingIndex - 1;
  while (previous >= 0 && !lines[previous].trim()) previous--;
  if (previous < 0 || lines[previous].trim() !== '<a id="not-covered"></a>') {
    issues.push(
      issue(
        "error",
        "report",
        headingIndex + 1,
        'missing <a id="not-covered"></a> on the line before the Not covered heading',
      ),
    );
  }
  const items = [];
  for (let i = headingIndex + 1; i < lines.length; i++) {
    if (/^##\s/.test(lines[i])) break;
    if (/^\s*[-*]\s+\S/.test(lines[i])) items.push(lines[i].trim());
  }
  if (items.length === 0) {
    issues.push(issue("error", "report", headingIndex + 1, "Not covered section has no items"));
  }
  if (mode === "code") {
    for (const item of items) {
      const tick = item.match(/`([^`]+)`/);
      if (!tick) {
        issues.push(issue("error", "report", headingIndex + 1, `Not covered item needs a code entry: ${item}`));
        continue;
      }
      if (!tick[1].endsWith("/") && !/:\d+(?:-\d+)?$/.test(tick[1])) {
        issues.push(
          issue("error", "report", headingIndex + 1, `Not covered file entry needs a line or line range: ${tick[1]}`),
        );
      }
    }
  }
  return { found: true, headingLine: headingIndex + 1, items };
}

function checkMapNextLinks(maps, notCoveredFound, labels, issues) {
  maps.forEach((map, index) => {
    const isLast = index === maps.length - 1;
    if (!isLast) {
      if (!map.next) {
        issues.push(issue("error", "report", map.headingLine, `map ${map.number} is missing **${labels.next}:**`));
      } else if (!map.nextText.includes(`#${maps[index + 1].number}`)) {
        issues.push(
          issue(
            "warning",
            "report",
            map.headingLine,
            `map ${map.number} ${labels.next} does not point to map ${maps[index + 1].number}`,
          ),
        );
      }
      return;
    }
    if (notCoveredFound) {
      if (!map.next || !map.nextText.includes("#not-covered")) {
        issues.push(issue("error", "report", map.headingLine, "last map's next link must point to #not-covered"));
      }
    } else if (map.nextText && map.nextText.includes("#not-covered")) {
      issues.push(
        issue("error", "report", map.headingLine, "next link points to #not-covered but there is no Not covered section"),
      );
    }
  });
}

function parseSubgraphs(lines, outerDirection) {
  const subgraphs = [];
  const stack = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith("subgraph ")) {
      const id = line.match(/^subgraph\s+([A-Za-z_][\w-]*)/)?.[1] || "";
      const parent = stack[stack.length - 1] || null;
      const entry = {
        id,
        start: i,
        end: -1,
        direction: "",
        parent,
        effectiveDirection: "",
        nodeCount: 0,
        nodes: new Set(),
      };
      stack.push(entry);
      subgraphs.push(entry);
      continue;
    }
    if (line === "end") {
      const entry = stack.pop();
      if (entry) entry.end = i;
      continue;
    }
    if (line.startsWith("direction ") && stack.length > 0) {
      stack[stack.length - 1].direction = line.slice("direction ".length).trim();
      continue;
    }
    const node = parseFlowNode(line);
    if (node) {
      for (const entry of stack) {
        entry.nodeCount++;
        entry.nodes.add(node.id);
      }
    }
  }
  for (const entry of subgraphs) {
    const parentDirection = entry.parent ? entry.parent.effectiveDirection : outerDirection;
    entry.effectiveDirection = entry.direction || parentDirection;
  }
  return subgraphs;
}

function countCrossingEdges(subgraph, edges) {
  let count = 0;
  for (const edge of edges) {
    const fromInside = subgraph.nodes.has(edge.from);
    const toInside = subgraph.nodes.has(edge.to);
    if (fromInside !== toInside) count++;
  }
  return count;
}

function estimateRanks(nodes, edges) {
  if (nodes.size === 0) return { depth: 0, widest: 0, cyclic: false };
  const outgoing = new Map([...nodes].map((id) => [id, []]));
  const indegree = new Map([...nodes].map((id) => [id, 0]));
  for (const edge of edges) {
    if (!outgoing.has(edge.from) || !indegree.has(edge.to)) continue;
    outgoing.get(edge.from).push(edge.to);
    indegree.set(edge.to, indegree.get(edge.to) + 1);
  }
  const rank = new Map();
  const queue = [...indegree].filter(([, degree]) => degree === 0).map(([id]) => id);
  for (const id of queue) rank.set(id, 0);
  for (let i = 0; i < queue.length; i++) {
    const id = queue[i];
    for (const next of outgoing.get(id) || []) {
      rank.set(next, Math.max(rank.get(next) ?? 0, (rank.get(id) ?? 0) + 1));
      indegree.set(next, indegree.get(next) - 1);
      if (indegree.get(next) === 0) queue.push(next);
    }
  }
  let maxRank = 0;
  let unranked = 0;
  const rankCounts = new Map();
  for (const id of nodes) {
    if (!rank.has(id)) {
      unranked++;
      rank.set(id, 0);
    }
    const value = rank.get(id);
    maxRank = Math.max(maxRank, value);
    rankCounts.set(value, (rankCounts.get(value) || 0) + 1);
  }
  return { depth: maxRank + 1, widest: Math.max(0, ...rankCounts.values()), cyclic: unranked > 0 };
}

function axis(direction) {
  if (direction === "LR" || direction === "RL") return "horizontal";
  if (direction === "TD" || direction === "TB") return "vertical";
  return "";
}

function perpendicular(direction) {
  return axis(direction) === "horizontal" ? "TB" : "LR";
}

function parseFlowNode(line) {
  const clean = line.replace(/;\s*$/, "").trim();
  const match = clean.match(
    /^([A-Za-z_][\w-]*)\s*([\[\(\{]+)\s*"([^"]*)"\s*[\]\)\}]+\s*(\s*:::\s*([A-Za-z_][\w-]*))?\s*$/,
  );
  if (!match) return null;
  return {
    id: match[1],
    label: match[3],
    cls: match[5] || "",
    shape: nodeShape(match[2]),
  };
}

function nodeShape(open) {
  if (open.startsWith("{")) return "diamond";
  if (open.startsWith("((")) return "circle";
  if (open.startsWith("([")) return "stadium";
  if (open.startsWith("[(")) return "cylinder";
  return "rect";
}

function parseFlowEdge(line) {
  const clean = line.replace(/;\s*$/, "").trim();
  const match = clean.match(
    /^([A-Za-z_][\w-]*)\s*(-->|-\.->|==>)\s*\|([^|]*)\|\s*([A-Za-z_][\w-]*)\s*$/,
  );
  if (!match) return null;
  return {
    from: match[1],
    op: match[2],
    label: match[3].replace(/^["']|["']$/g, "").trim(),
    to: match[4],
  };
}

function parseClassDef(line) {
  const clean = line.replace(/;\s*$/, "").trim();
  const match = clean.match(/^classDef\s+([A-Za-z_][\w-]*)\s+(.+)$/);
  if (!match) return null;
  const props = {};
  for (const part of match[2].split(",")) {
    const index = part.indexOf(":");
    if (index === -1) continue;
    props[part.slice(0, index).trim()] = part.slice(index + 1).trim();
  }
  return { name: match[1], props };
}

function compareClassDef(name, props, issues, line) {
  const expected = parseClassDef(`classDef ${name} ${CLASS_STYLES[name]}`).props;
  const normalize = (value) => (value || "").toUpperCase().replace(/\s+/g, " ").trim();
  for (const key of ["fill", "stroke", "stroke-width", "stroke-dasharray", "color"]) {
    if (normalize(props[key]) !== normalize(expected[key])) {
      issues.push(
        issue("error", "report", line, `classDef ${name} ${key} must be ${expected[key] || "empty"}`),
      );
    }
  }
}

function checkBacktickBalance(map, issues) {
  const lineBase = map.mermaidLine || map.headingLine;
  const lines = map.mermaid.map((line) => line.trim()).filter(Boolean);
  for (const line of lines) {
    if (line.startsWith("%%") || /^(classDef|style|linkStyle)\b/.test(line)) continue;
    if (hasUnbalancedBackticks(line)) {
      issues.push(issue("error", "report", lineBase, `unbalanced backtick in Mermaid line: ${line}`));
    }
  }
}

function checkEvidenceSymbols(map, result, issues) {
  if (!result.labelTexts || result.labelTexts.length === 0) return;
  const symbols = new Set();
  for (const ref of map.evidenceRefs) {
    if (!ref.symbol) continue;
    const name = ref.symbol.replace(/\([^)]*\)\s*$/, "").trim();
    if (name) symbols.add(name);
  }
  if (symbols.size === 0) return;
  const text = unbacktickedLabelText(result.labelTexts.join("\n"));
  for (const symbol of symbols) {
    const pattern = new RegExp(`(?<![A-Za-z0-9_$])${escapeRegExp(symbol)}(?![A-Za-z0-9_$])`);
    if (pattern.test(text)) {
      issues.push(
        issue(
          "warning",
          "report",
          map.mermaidLine || map.headingLine,
          `Evidence symbol \`${symbol}\` appears unbackticked in the diagram; wrap it in backticks`,
        ),
      );
    }
  }
}

function checkDiagram(map, labels, mode, issues) {
  checkBacktickBalance(map, issues);
  const declared = map.declaredType;
  if (declared === "flowchart") return checkFlowchart(map, labels, mode, issues);
  if (declared === "sequenceDiagram") {
    checkSequence(map, mode, issues);
    return { codeRefs: [] };
  }
  if (declared === "stateDiagram-v2" || declared === "stateDiagram") {
    checkState(map, mode, issues);
    return { codeRefs: [] };
  }
  if (declared === "classDiagram") {
    checkClass(map, mode, issues);
    return { codeRefs: [] };
  }
  checkGenericDiagram(map, issues);
  return { codeRefs: [] };
}

function checkFlowchart(map, labels, mode, issues) {
  const lineBase = map.mermaidLine || map.headingLine;
  const result = { codeRefs: [], labels: [], labelTexts: [], nodes: new Set(), edges: [] };
  const lines = map.mermaid.map((line) => line.trim()).filter(Boolean);
  if (lines.length === 0) {
    issues.push(issue("error", "report", lineBase, "empty mermaid block"));
    return result;
  }
  if (lines[0] !== INIT_LINE) {
    issues.push(issue("error", "report", lineBase, "mermaid block must start with the shared init line"));
  }
  const flowLines = lines.filter((line) => /^flowchart\b/.test(line));
  let direction = "";
  if (flowLines.length === 0) {
    issues.push(issue("error", "report", lineBase, "missing flowchart declaration"));
  } else if (flowLines.length > 1) {
    issues.push(issue("error", "report", lineBase, "more than one flowchart declaration"));
  } else {
    const match = flowLines[0].match(/^flowchart\s+(LR|RL|TD|TB)$/);
    if (!match) {
      issues.push(issue("error", "report", lineBase, "flowchart needs a direction: LR, RL, TD, or TB"));
    } else {
      direction = match[1];
    }
  }
  if (!map.accTitle) issues.push(issue("error", "report", lineBase, "mermaid block is missing accTitle"));
  if (!map.accDescr) issues.push(issue("error", "report", lineBase, "mermaid block is missing accDescr"));

  const cardIndexes = lines
    .map((line, index) => (line === CARD_SUBGRAPH ? index : -1))
    .filter((index) => index !== -1);
  let cardFound = false;
  if (cardIndexes.length === 0) {
    issues.push(issue("error", "report", lineBase, `must wrap the map in ${CARD_SUBGRAPH}`));
  } else if (cardIndexes.length > 1) {
    issues.push(issue("error", "report", lineBase, "has more than one outer CARD subgraph"));
  } else {
    cardFound = true;
    const cardStart = cardIndexes[0];
    let depth = 0;
    let cardEnd = -1;
    for (let i = cardStart; i < lines.length; i++) {
      if (lines[i].startsWith("subgraph ")) depth++;
      else if (lines[i] === "end") {
        depth--;
        if (depth === 0) {
          cardEnd = i;
          break;
        }
      }
    }
    if (cardEnd === -1) {
      issues.push(issue("error", "report", lineBase, "outer CARD subgraph has no matching end"));
    } else {
      const firstInside = lines[cardStart + 1] || "";
      if (!firstInside.startsWith("direction ")) {
        issues.push(issue("error", "report", lineBase, "CARD must start with a direction line"));
      } else if (direction && firstInside !== `direction ${direction}`) {
        issues.push(issue("error", "report", lineBase, `CARD direction must be: direction ${direction}`));
      }
    }
  }
  const cardStyles = lines.filter((line) => line.startsWith("style CARD "));
  if (cardStyles.length !== 1) {
    issues.push(issue("error", "report", lineBase, `must have exactly one ${CARD_STYLE}`));
  } else if (cardStyles[0] !== CARD_STYLE) {
    issues.push(issue("error", "report", lineBase, `CARD style must be: ${CARD_STYLE}`));
  }
  const linkStyles = lines.filter((line) => line.startsWith("linkStyle "));
  if (linkStyles.length !== 1) {
    issues.push(issue("error", "report", lineBase, `must end with exactly one ${EDGE_LINK_STYLE}`));
  } else if (linkStyles[0] !== EDGE_LINK_STYLE) {
    issues.push(issue("error", "report", lineBase, `linkStyle must be: ${EDGE_LINK_STYLE}`));
  } else if (lines[lines.length - 1] !== EDGE_LINK_STYLE) {
    issues.push(issue("error", "report", lineBase, "linkStyle must be the last Mermaid line"));
  }

  for (const line of lines) {
    if (/^(click|href|link)\b/i.test(line)) {
      issues.push(issue("error", "report", lineBase, `forbidden flowchart syntax: ${line.split(/\s+/)[0]}`));
    }
    if (/https?:\/\//i.test(line) || /javascript:/i.test(line) || /\bhref\s*=/i.test(line)) {
      issues.push(issue("error", "report", lineBase, "must not use external URLs or href"));
    }
    if (/<script|<iframe/i.test(line)) {
      issues.push(issue("error", "report", lineBase, "must not use script or iframe tags"));
    }
    const withoutBreaks = line.replace(/<br\s*\/?>/gi, "");
    if (/</.test(withoutBreaks)) {
      issues.push(issue("error", "report", lineBase, "allows only <br/> as HTML"));
    }
    for (const hex of line.match(/#[0-9A-Fa-f]{6}/g) || []) {
      if (!ALLOWED_HEX.has(hex.toUpperCase())) {
        issues.push(issue("error", "report", lineBase, `uses a color outside the palette: ${hex}`));
      }
    }
  }

  const classDefs = new Map();
  for (const line of lines) {
    if (!line.startsWith("classDef ")) continue;
    const def = parseClassDef(line);
    if (!def) {
      issues.push(issue("error", "report", lineBase, "malformed classDef"));
      continue;
    }
    if (classDefs.has(def.name)) {
      issues.push(issue("error", "report", lineBase, `duplicate classDef: ${def.name}`));
    }
    classDefs.set(def.name, def.props);
  }
  for (const name of CLASS_NAMES) {
    if (!classDefs.has(name)) {
      issues.push(issue("error", "report", lineBase, `missing classDef ${name}`));
      continue;
    }
    compareClassDef(name, classDefs.get(name), issues, lineBase);
  }
  for (const name of classDefs.keys()) {
    if (!CLASS_STYLES[name]) {
      issues.push(issue("error", "report", lineBase, `unknown classDef: ${name}`));
    }
  }

  const nodes = new Map();
  const edges = [];
  const nodeLabels = [];
  const stack = [];
  for (const line of lines) {
    if (
      line === lines[0] ||
      line.startsWith("flowchart ") ||
      line.startsWith("accTitle:") ||
      line.startsWith("accDescr:") ||
      line.startsWith("classDef ") ||
      line.startsWith("style ") ||
      line.startsWith("linkStyle ") ||
      line.startsWith("direction ") ||
      line.startsWith("%%")
    ) {
      continue;
    }
    const subgraph = line.match(/^subgraph\s+([A-Za-z_][\w-]*)(?:\s*\[\s*"([^"]*)"\s*\])?/);
    if (subgraph) {
      stack.push(subgraph[1]);
      if (subgraph[2]) result.labelTexts.push(subgraph[2]);
      continue;
    }
    if (line === "end") {
      if (stack.length) stack.pop();
      continue;
    }
    const edge = parseFlowEdge(line);
    if (edge) {
      if (cardFound && !stack.includes("CARD")) {
        issues.push(issue("error", "report", lineBase, `edge ${edge.from} -> ${edge.to} is outside the outer CARD subgraph`));
      }
      if (!edge.label) {
        issues.push(issue("error", "report", lineBase, `edge ${edge.from} -> ${edge.to} needs a label`));
      }
      result.codeRefs.push(...extractLineRefs(edge.label));
      result.labelTexts.push(edge.label);
      edges.push(edge);
      continue;
    }
    if (/-->|-\.->|==>/.test(line)) {
      issues.push(issue("error", "report", lineBase, `edge must be one edge per line, with a label: ${line}`));
      continue;
    }
    const node = parseFlowNode(line);
    if (node) {
      if (cardFound && !stack.includes("CARD")) {
        issues.push(issue("error", "report", lineBase, `node ${node.id} is outside the outer CARD subgraph`));
      }
      if (nodes.has(node.id)) {
        issues.push(issue("error", "report", lineBase, `duplicate node id: ${node.id}`));
      }
      nodes.set(node.id, node);
      nodeLabels.push(node.label);
      result.labelTexts.push(node.label);
      if (!node.cls) {
        issues.push(issue("error", "report", lineBase, `node ${node.id} needs :::class`));
      } else if (!CLASS_STYLES[node.cls]) {
        issues.push(issue("error", "report", lineBase, `node ${node.id} uses unknown class ${node.cls}`));
      }
      continue;
    }
    issues.push(issue("warning", "report", lineBase, `unrecognized Mermaid line: ${line}`));
  }
  if (nodes.size === 0) issues.push(issue("error", "report", lineBase, "flowchart has no nodes"));
  if (edges.length === 0) issues.push(issue("error", "report", lineBase, "flowchart has no edges"));
  for (const edge of edges) {
    if (!nodes.has(edge.from) || !nodes.has(edge.to)) {
      issues.push(issue("error", "report", lineBase, `edge ${edge.from} -> ${edge.to} uses an undefined node`));
    }
  }
  const accents = [...nodes.values()].filter((node) => node.cls === "accent");
  if (accents.length !== 1) {
    issues.push(issue("error", "report", lineBase, `flowchart has ${accents.length} accent nodes, expected 1`));
  }
  const shapes = new Set([...nodes.values()].map((node) => node.shape));
  if (shapes.size > MAX_SHAPES) {
    issues.push(issue("error", "report", lineBase, `flowchart uses ${shapes.size} shape kinds, limit is ${MAX_SHAPES}`));
  }
  for (const node of nodes.values()) {
    const parts = node.label.split(/<br\s*\/?>/i);
    for (const part of parts) {
      const width = displayWidth(part.trim());
      if (width > MAX_LABEL_WIDTH) {
        issues.push(
          issue("error", "report", lineBase, `node ${node.id} label line is ${width} wide, limit is ${MAX_LABEL_WIDTH}`),
        );
      }
      if (node.shape === "diamond" && width > MAX_DECISION_WIDTH) {
        issues.push(
          issue(
            "error",
            "report",
            lineBase,
            `decision ${node.id} line is ${width} wide, limit is ${MAX_DECISION_WIDTH}`,
          ),
        );
      }
    }
    const refs = extractLineRefs(node.label);
    if (node.shape === "diamond" && refs.length > 0) {
      issues.push(issue("error", "report", lineBase, `decision ${node.id} carries a path:line`));
    }
    result.codeRefs.push(...refs);
  }
  result.labels = nodeLabels;
  result.nodes = new Set(nodes.keys());
  result.edges = edges;
  checkFlowLayout(lines, result, edges, issues, lineBase);
  return result;
}

function checkFlowLayout(lines, result, edges, issues, lineBase) {
  const outerDirection = lines.find((line) => /^flowchart\s+/.test(line))?.split(/\s+/)[1] || "";
  if (!outerDirection) return;
  for (const subgraph of parseSubgraphs(lines, outerDirection)) {
    if (subgraph.id === "CARD" || subgraph.nodeCount < 3) continue;
    if (subgraph.end === -1) {
      issues.push(issue("error", "report", lineBase, `subgraph ${subgraph.id} has no matching end`));
      continue;
    }
    const crossing = countCrossingEdges(subgraph, edges);
    if (crossing > 0) {
      issues.push(
        issue(
          "warning",
          "report",
          lineBase,
          `subgraph ${subgraph.id} has ${subgraph.nodeCount} nodes and ${crossing} edge(s) crossing its boundary; Mermaid may ignore a subgraph direction with cross-boundary edges, so verify the render.`,
        ),
      );
      continue;
    }
    const parentDirection = subgraph.parent ? subgraph.parent.effectiveDirection : outerDirection;
    if (!parentDirection) continue;
    if (axis(subgraph.effectiveDirection) === axis(parentDirection)) {
      issues.push(
        issue(
          "warning",
          "report",
          lineBase,
          `subgraph ${subgraph.id} has ${subgraph.nodeCount} nodes and repeats its parent direction ${parentDirection}; use ${perpendicular(parentDirection)} to keep the map compact`,
        ),
      );
    }
  }
  const { depth, widest, cyclic } = estimateRanks(result.nodes, edges);
  if (cyclic) return;
  if (depth > MAX_RANKS) {
    issues.push(
      issue(
        "error",
        "report",
        lineBase,
        `flowchart has ${depth} ranks along the main axis; limit is ${MAX_RANKS}. Split the map or change the outer direction.`,
      ),
    );
  }
  if (widest > MAX_WIDE) {
    issues.push(
      issue(
        "error",
        "report",
        lineBase,
        `flowchart has ${widest} nodes side by side in one rank; limit is ${MAX_WIDE}. Group siblings, split the map, or change the outer direction.`,
      ),
    );
  }
}

function checkSequence(map, mode, issues) {
  const lineBase = map.mermaidLine || map.headingLine;
  const lines = map.mermaid.map((line) => line.trim()).filter(Boolean);
  const participants = new Set();
  const messages = [];
  let notes = 0;
  let altDepth = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (i === 0 && line === "sequenceDiagram") continue;
    if (line.startsWith("accTitle:") || line.startsWith("accDescr:")) continue;
    if (/^(rect|box|click|href|link|classDef|style)\b/.test(line) || line.startsWith("%%{init")) {
      issues.push(issue("error", "report", lineBase, `forbidden sequence syntax: ${line.split(/\s+/)[0]}`));
      continue;
    }
    if (/^alt\b/.test(line)) {
      altDepth++;
      if (altDepth > 1) issues.push(issue("error", "report", lineBase, "nested alt blocks are not allowed"));
      continue;
    }
    if (/^else\b/.test(line)) {
      if (altDepth !== 1) issues.push(issue("error", "report", lineBase, "else without a matching alt"));
      continue;
    }
    if (line === "end") {
      if (altDepth === 0) issues.push(issue("error", "report", lineBase, "end without a matching alt"));
      else altDepth--;
      continue;
    }
    const participant = line.match(/^(?:participant|actor)\s+(\w+)(?:\s+as\s+.+)?$/);
    if (participant) {
      participants.add(participant[1]);
      continue;
    }
    if (/^Note\s/.test(line)) {
      notes++;
      continue;
    }
    const message = line.match(/^(\w+)\s*(->>|-->>|->|-->|-x|--x)\s*(\w+)\s*:\s*(.+)$/);
    if (message) {
      messages.push({ from: message[1], to: message[3], label: message[4].trim() });
      continue;
    }
    if (line !== "sequenceDiagram") {
      issues.push(issue("warning", "report", lineBase, `unrecognized sequence line: ${line}`));
    }
  }
  if (altDepth !== 0) issues.push(issue("error", "report", lineBase, "unclosed alt block"));
  if (messages.length === 0) issues.push(issue("error", "report", lineBase, "sequence has no messages"));
  for (const message of messages) {
    const width = displayWidth(message.label);
    if (width > MAX_SEQUENCE_LABEL) {
      issues.push(
        issue("error", "report", lineBase, `sequence message is ${width} wide, limit is ${MAX_SEQUENCE_LABEL}`),
      );
    }
    if (!participants.has(message.from) || !participants.has(message.to)) {
      issues.push(
        issue(
          "warning",
          "report",
          lineBase,
          `message uses an undeclared participant: ${message.from} -> ${message.to}`,
        ),
      );
    }
  }
  if (mode === "diff" && notes === 0) {
    issues.push(issue("warning", "report", lineBase, "sequence has no note marking the change"));
  }
  if (!map.accTitle) issues.push(issue("warning", "report", lineBase, "sequence is missing accTitle"));
  if (!map.accDescr) issues.push(issue("warning", "report", lineBase, "sequence is missing accDescr"));
}

function checkState(map, mode, issues) {
  const lineBase = map.mermaidLine || map.headingLine;
  const lines = map.mermaid.map((line) => line.trim()).filter(Boolean);
  const states = new Set();
  const transitions = [];
  let transitionCount = 0;
  let notes = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (i === 0 && line === "stateDiagram-v2") continue;
    if (line.startsWith("accTitle:") || line.startsWith("accDescr:")) continue;
    if (/^(rect|box|click|href|link|classDef|style)\b/.test(line) || line.startsWith("%%{init")) {
      issues.push(issue("error", "report", lineBase, `forbidden state syntax: ${line.split(/\s+/)[0]}`));
      continue;
    }
    const declaration = line.match(/^state\s+"([^"]+)"\s+as\s+(\w+)$/);
    if (declaration) {
      states.add(declaration[2]);
      continue;
    }
    if (/^note\s/i.test(line)) {
      notes++;
      continue;
    }
    const transition = line.match(/^(\[\*\]|\w+)\s*-->\s*(\[\*\]|\w+)(?:\s*:\s*(.+))?$/);
    if (transition) {
      transitionCount++;
      if (transition[3]) transitions.push(transition[3].trim());
      if (transition[1] !== "[*]") states.add(transition[1]);
      if (transition[2] !== "[*]") states.add(transition[2]);
      continue;
    }
    if (line !== "stateDiagram-v2") {
      issues.push(issue("warning", "report", lineBase, `unrecognized state line: ${line}`));
    }
  }
  if (transitionCount === 0) issues.push(issue("error", "report", lineBase, "state diagram has no transitions"));
  for (const transition of transitions) {
    const width = displayWidth(transition);
    if (width > MAX_LABEL_WIDTH) {
      issues.push(
        issue("error", "report", lineBase, `state transition is ${width} wide, limit is ${MAX_LABEL_WIDTH}`),
      );
    }
  }
  if (mode === "diff" && notes === 0) {
    issues.push(issue("warning", "report", lineBase, "state has no note marking the change"));
  }
  if (!map.accTitle) issues.push(issue("warning", "report", lineBase, "state is missing accTitle"));
  if (!map.accDescr) issues.push(issue("warning", "report", lineBase, "state is missing accDescr"));
}

function checkClass(map, mode, issues) {
  const lineBase = map.mermaidLine || map.headingLine;
  const lines = map.mermaid.map((line) => line.trim()).filter(Boolean);
  const classes = new Set();
  const changed = new Set();
  const relations = [];
  let notes = 0;
  let inClass = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (i === 0 && line === "classDiagram") continue;
    if (line.startsWith("accTitle:") || line.startsWith("accDescr:")) continue;
    if (/^(rect|box|click|href|link|classDef|style)\b/.test(line) || line.startsWith("%%{init")) {
      issues.push(issue("error", "report", lineBase, `forbidden class syntax: ${line.split(/\s+/)[0]}`));
      continue;
    }
    const declaration = line.match(/^class\s+(\w+)\s*\{?$/);
    if (declaration) {
      classes.add(declaration[1]);
      inClass = line.endsWith("{");
      continue;
    }
    if (inClass && line === "}") {
      inClass = false;
      continue;
    }
    if (inClass) {
      if (/^[+\-#~]\w/.test(line)) {
        // Members are shown for context. There is no member count limit.
      }
      continue;
    }
    const change = line.match(/^<<changed>>\s+(\w+)$/);
    if (change) {
      changed.add(change[1]);
      classes.add(change[1]);
      continue;
    }
    if (/^note for\s/.test(line)) {
      notes++;
      continue;
    }
    const relation = line.match(
      /^(\w+)\s*(-->|<\|--|\*--|o--|\.\.>|\.\.\|>|--\|>)\s*(\w+)\s*:\s*(.+)$/,
    );
    if (relation) {
      relations.push(relation[4].trim());
      classes.add(relation[1]);
      classes.add(relation[3]);
      continue;
    }
    if (line !== "classDiagram") {
      issues.push(issue("warning", "report", lineBase, `unrecognized class line: ${line}`));
    }
  }
  if (mode === "diff" && changed.size < 1) {
    issues.push(issue("error", "report", lineBase, "class diagram has no <<changed>> class"));
  }
  for (const relation of relations) {
    const width = displayWidth(relation);
    if (width > MAX_LABEL_WIDTH) {
      issues.push(
        issue("error", "report", lineBase, `class relation is ${width} wide, limit is ${MAX_LABEL_WIDTH}`),
      );
    }
  }
  if (!map.accTitle) issues.push(issue("warning", "report", lineBase, "class is missing accTitle"));
  if (!map.accDescr) issues.push(issue("warning", "report", lineBase, "class is missing accDescr"));
}

function checkGenericDiagram(map, issues) {
  const lineBase = map.mermaidLine || map.headingLine;
  const lines = map.mermaid.map((line) => line.trim()).filter(Boolean);
  let content = 0;
  for (const line of lines) {
    if (line.startsWith("accTitle:") || line.startsWith("accDescr:")) continue;
    if (line.startsWith("%%{init")) {
      issues.push(issue("error", "report", lineBase, "non-flowchart diagrams must not use init overrides"));
      continue;
    }
    if (line.startsWith("%%")) continue;
    if (line.startsWith("classDef ") || line.startsWith("style ")) {
      issues.push(issue("error", "report", lineBase, "non-flowchart diagrams must not use custom styles"));
      continue;
    }
    if (/^(click|href|link)\b/i.test(line) || /javascript:/i.test(line) || /https?:\/\//i.test(line)) {
      issues.push(issue("error", "report", lineBase, "must not use external URLs or href"));
      continue;
    }
    if (/<script|<iframe/i.test(line)) {
      issues.push(issue("error", "report", lineBase, "must not use script or iframe tags"));
      continue;
    }
    if (/#[0-9A-Fa-f]{6}/.test(line)) {
      issues.push(issue("error", "report", lineBase, "non-flowchart diagrams must not use custom colors"));
      continue;
    }
    if (line !== map.declaredType) content++;
  }
  if (content === 0) issues.push(issue("error", "report", lineBase, "diagram has no content"));
  if (!map.accTitle) issues.push(issue("warning", "report", lineBase, `${map.declaredType} is missing accTitle`));
  if (!map.accDescr) issues.push(issue("warning", "report", lineBase, `${map.declaredType} is missing accDescr`));
}

function checkLookForLabels(map, issues) {
  if (map.lookForItems.length === 0 || map.mermaid.length === 0) return;
  const text = map.mermaid.join("\n").toLowerCase();
  for (const item of map.lookForItems) {
    const ticks = [...item.matchAll(/`([^`]+)`/g)].map((match) => match[1]);
    if (ticks.length === 0) {
      issues.push(issue("warning", "report", map.headingLine, "Look for item needs a backticked label or symbol"));
      continue;
    }
    for (const tick of ticks) {
      if (!text.includes(tick.toLowerCase())) {
        issues.push(
          issue("warning", "report", map.headingLine, `Look for label \`${tick}\` is not in the diagram`),
        );
      }
    }
  }
}

function parseIndexRows(body, labels, issues) {
  const rows = [];
  if (!body) return rows;
  for (const raw of body.split(/\r?\n/)) {
    const line = raw.trim();
    if (!/^\|\s*\d+\s*\|/.test(line)) continue;
    const parts = line.split("|").map((part) => part.trim());
    if (parts.length < 7) {
      issues.push(issue("error", "report", 0, `malformed Map index row: ${line}`));
      continue;
    }
    const row = {
      n: Number(parts[1]),
      question: parts[2],
      level: parts[3],
      type: parts[4],
      evidence: parts[5],
    };
    if (!LEVELS.has(row.level)) {
      issues.push(issue("error", "report", 0, `Map index row ${row.n} has an invalid Level: ${row.level}`));
    }
    if (!row.type) {
      issues.push(issue("error", "report", 0, `Map index row ${row.n} has an empty Type`));
    }
    if (!row.evidence) {
      issues.push(issue("error", "report", 0, `Map index row ${row.n} needs an Evidence reference`));
    }
    rows.push(row);
  }
  if (rows.length === 0) {
    issues.push(issue("error", "report", 0, "Map index has no map rows"));
  }
  return rows;
}

function sameRef(a, b) {
  return a && b && a.path === b.path && a.start === b.start && a.end === b.end;
}

function checkCodeReport(text, options) {
  const issues = [];
  const labels = checkCommon(text, issues);
  if (!labels) return issues;
  const lines = text.split(/\r?\n/);

  if (!/^#\s+/m.test(text)) issues.push(issue("error", "report", 0, "missing # title"));
  for (const heading of [labels.howToRead, labels.mapIndex]) {
    if (!text.includes(heading)) {
      issues.push(issue("error", "report", 0, `missing section: ${heading}`));
    }
  }
  const scope = fieldValue(text, labels.scope);
  if (!scope) issues.push(issue("error", "report", 0, `missing **${labels.scope}:** line`));
  const audience = fieldValue(text, labels.audience);
  if (!audience) issues.push(issue("warning", "report", 0, `missing **${labels.audience}:** line`));
  const commitRaw = fieldValue(text, labels.commit);
  const commitMatch = commitRaw ? commitRaw.match(/`?([0-9a-f]{7,40})(?:\+dirty)?`?/i) : null;
  const globalSha = commitMatch ? commitMatch[1] : null;
  if (!commitMatch) {
    issues.push(
      issue("error", "report", 0, `missing **${labels.commit}:** with a 7 to 40 character hexadecimal SHA`),
    );
  }
  const mapsRaw = fieldValue(text, labels.maps);
  const mapsCount = mapsRaw ? Number((mapsRaw.match(/\d+/) || [])[0]) : null;
  if (!mapsRaw || mapsCount === null || Number.isNaN(mapsCount)) {
    issues.push(issue("error", "report", 0, `missing **${labels.maps}:**`));
  }

  checkMapAnchors(lines, issues);
  const maps = extractMaps(lines, labels, "code", issues);
  if (maps.length < 3) {
    issues.push(issue("error", "report", 0, `expected at least 3 map sections, saw ${maps.length}`));
  }
  for (let i = 0; i < maps.length; i++) {
    if (maps[i].number !== i + 1) {
      issues.push(
        issue(
          "error",
          "report",
          0,
          `map sections must start at 1 and be contiguous; saw ${maps.map((map) => map.number).join(", ")}`,
        ),
      );
      break;
    }
  }
  for (const level of ["L0", "L1", "L2"]) {
    if (!maps.some((map) => map.level === level)) {
      issues.push(issue("error", "report", 0, `code atlas needs at least one ${level} map`));
    }
  }
  if (mapsCount !== null && mapsCount !== maps.length) {
    issues.push(
      issue("error", "report", 0, `**${labels.maps}:** says ${mapsCount} but the report has ${maps.length} map sections`),
    );
  }

  const indexBody = sectionBody(text, labels.mapIndex);
  if (indexBody && !indexBody.includes(labels.indexHeader)) {
    issues.push(issue("error", "report", 0, `Map index header must be: ${labels.indexHeader}`));
  }
  const indexRows = parseIndexRows(indexBody, labels, issues);
  for (const row of indexRows) {
    if (!row.question) {
      issues.push(issue("error", "report", 0, `Map index row ${row.n} has an empty Question`));
    }
    const rowRef = parseFirstRef(row.evidence);
    if (!rowRef) {
      issues.push(issue("error", "report", 0, `Map index row ${row.n} has an unparseable Evidence reference`));
    } else if (rowRef.start === null) {
      issues.push(issue("error", "report", 0, `Map index row ${row.n} Evidence needs a line or line range`));
    }
  }
  if (indexRows.length !== maps.length) {
    issues.push(
      issue(
        "error",
        "report",
        0,
        `Map index has ${indexRows.length} row(s) but the report has ${maps.length} map section(s)`,
      ),
    );
  }

  const notCovered = checkNotCovered(lines, labels, "code", issues);
  checkMapNextLinks(maps, notCovered.found, labels, issues);

  const ranges = [];
  for (const map of maps) {
    const row = indexRows.find((entry) => entry.n === map.number);
    if (!row) {
      issues.push(issue("error", "report", 0, `Map index has no row for section ${map.number}`));
    } else {
      if (normalizeText(row.question) !== normalizeText(map.question)) {
        issues.push(issue("error", "report", 0, `section ${map.number} heading does not match the Map index question`));
      }
      if (row.level !== map.level) {
        issues.push(issue("error", "report", 0, `section ${map.number} Level does not match the Map index row`));
      }
      if (row.type.trim() !== map.typeRaw.trim()) {
        issues.push(issue("error", "report", 0, `section ${map.number} Type does not match the Map index row`));
      }
      const rowRef = parseFirstRef(row.evidence);
      if (rowRef && map.evidenceRefs[0] && !sameRef(rowRef, map.evidenceRefs[0])) {
        issues.push(issue("error", "report", 0, `section ${map.number} Evidence does not match the Map index row`));
      }
    }
    const result = checkDiagram(map, labels, "code", issues);
    checkLookForLabels(map, issues);
    checkEvidenceSymbols(map, result, issues);
    if (map.level === "L0") {
      const blockText = map.mermaid.join("\n");
      if (extractLineRefs(blockText).length > 0) {
        issues.push(
          issue("error", "report", map.headingLine, "section is L0 and must not carry file names or line numbers in the diagram"),
        );
      }
    }
    if (globalSha) {
      for (const ref of map.evidenceRefs) {
        if (ref.start !== null) {
          ranges.push({
            path: ref.path,
            start: ref.start,
            end: ref.end,
            sha: globalSha,
            file: "report",
            line: map.evidenceLine,
            strict: true,
          });
        }
      }
      if (map.declaredType === "flowchart") {
        for (const ref of result.codeRefs || []) {
          if (ref.start !== null) {
            ranges.push({
              path: ref.path,
              start: ref.start,
              end: ref.end,
              sha: globalSha,
              file: "report",
              line: map.mermaidLine,
              strict: false,
              display: true,
            });
          }
        }
      }
    }
  }
  if (!options.skipRepo) {
    issues.push(...checkCodeRanges(options.repo, ranges));
  }
  return issues;
}

function checkDiffReport(text, options) {
  const issues = [];
  const labels = checkCommon(text, issues);
  if (!labels) return issues;
  const lines = text.split(/\r?\n/);

  const headerLine = lines.findIndex((line) => line.trim() === labels.target);
  if (headerLine < 0) {
    issues.push(issue("error", "report", 0, `missing header ${labels.target}`));
    return issues;
  }
  let endLine = lines.length;
  for (let i = headerLine + 1; i < lines.length; i++) {
    if (/^##\s/.test(lines[i])) {
      endLine = i;
      break;
    }
  }
  const headerBody = lines.slice(headerLine + 1, endLine).join("\n");
  const object = fieldValue(headerBody, labels.object);
  const base = fieldValue(headerBody, labels.base);
  const change = fieldValue(headerBody, labels.change);
  const mapsRaw = fieldValue(headerBody, labels.maps);
  const mapCount = mapsRaw ? Number((mapsRaw.match(/\d+/) || [])[0]) : null;
  if (!object) issues.push(issue("error", "report", headerLine + 1, `header is missing **${labels.object}:**`));
  if (!base) issues.push(issue("error", "report", headerLine + 1, `header is missing **${labels.base}:**`));
  if (!change) issues.push(issue("error", "report", headerLine + 1, `header is missing **${labels.change}:**`));
  if (!mapsRaw || mapCount === null || Number.isNaN(mapCount)) {
    issues.push(issue("error", "report", headerLine + 1, `header is missing **${labels.maps}:**`));
  }
  if (object && options.target && !new RegExp(`^${escapeRegExp(options.target)}\\b`).test(object)) {
    issues.push(
      issue("error", "report", headerLine + 1, `object does not match --target ${options.target}`),
    );
  }

  checkMapAnchors(lines, issues);
  const maps = extractMaps(lines, labels, "diff", issues);
  if (maps.length < 1) {
    issues.push(issue("error", "report", 0, `atlas has ${maps.length} maps; add at least 1`));
  }
  if (mapCount !== null && mapCount !== maps.length) {
    issues.push(
      issue("error", "report", headerLine + 1, `header says ${mapCount} maps, found ${maps.length}`),
    );
  }
  const notCovered = checkNotCovered(lines, labels, "diff", issues);
  checkMapNextLinks(maps, notCovered.found, labels, issues);

  const changedFiles = options.skipRepo ? new Set() : readChangedFiles(options, issues);
  for (const map of maps) {
    const result = checkDiagram(map, labels, "diff", issues);
    checkLookForLabels(map, issues);
    checkEvidenceSymbols(map, result, issues);
    const refs = [...map.evidenceRefs];
    if (map.declaredType === "flowchart") {
      refs.push(...(result.codeRefs || []));
    }
    const uniqueRefs = [
      ...new Map(refs.map((ref) => [`${ref.path}:${ref.start}-${ref.end}@${ref.rev || ""}`, ref])).values(),
    ];
    if (!options.skipRepo) {
      if (uniqueRefs.length === 0) {
        issues.push(issue("error", "report", map.evidenceLine || map.headingLine, "map has no evidence references"));
      } else {
        checkDiffRefs(uniqueRefs, map, options, changedFiles, issues);
      }
    }
  }
  return issues;
}

const treeCache = new Map();

function git(repo, args) {
  return execFileSync("git", ["-C", repo, ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  }).trim();
}

function treeFiles(repo, revision) {
  const key = `${repo}@${revision}`;
  if (!treeCache.has(key)) {
    treeCache.set(key, git(repo, ["ls-tree", "-r", "--name-only", revision]).split("\n").filter(Boolean));
  }
  return treeCache.get(key);
}

function worktreeFiles(repo) {
  const files = new Set(git(repo, ["ls-files"]).split("\n").filter(Boolean));
  for (const line of git(repo, ["ls-files", "--others", "--exclude-standard"]).split("\n").filter(Boolean)) {
    files.add(line);
  }
  return [...files];
}

function countLines(content) {
  if (content === "") return 0;
  return content.split(/\r?\n/).length - (content.endsWith("\n") ? 1 : 0);
}

function readChangedFiles(options, issues) {
  try {
    const files = new Set();
    const addStatus = (args) => {
      for (const line of git(options.repo, args).split("\n").filter(Boolean)) {
        const parts = line.split("\t");
        if (parts.length >= 3 && /^[RC]/.test(parts[0])) {
          files.add(parts[1]);
          files.add(parts[2]);
        } else if (parts.length >= 2) {
          files.add(parts[1]);
        }
      }
    };
    if (options.target === "worktree") {
      addStatus(["diff", "--name-status", "-M", "HEAD"]);
      for (const line of git(options.repo, ["ls-files", "--others", "--exclude-standard"]).split("\n").filter(Boolean)) {
        files.add(line);
      }
    } else {
      addStatus(["diff", "--name-status", "-M", options.base, options.head]);
    }
    return files;
  } catch {
    issues.push(issue("error", "report", 0, "cannot read the diff; check --repo, --base, and --head"));
    return new Set();
  }
}

function checkDiffRefs(refs, map, options, changedFiles, issues) {
  let changedCount = 0;
  for (const ref of refs) {
    const revision =
      ref.rev === "base"
        ? options.base
        : ref.rev === "worktree"
          ? "WORKTREE"
          : ref.rev === "head"
            ? options.target === "worktree"
              ? "WORKTREE"
              : options.head
            : options.target === "worktree"
              ? "WORKTREE"
              : options.head;
    if (!revision) {
      issues.push(
        issue("error", "report", map.evidenceLine, `reference ${ref.path} needs @base but --base is missing`),
      );
      continue;
    }
    const path = resolveDiffRefPath(ref.path, revision, options, map, issues);
    if (!path) continue;
    if (!checkDiffRefRange(path, revision, ref, options, map, issues)) continue;
    if (changedFiles.size) {
      if (changedFiles.has(path)) changedCount++;
      else {
        issues.push(
          issue("warning", "report", map.evidenceLine, `reference ${path} is not in the diff`),
        );
      }
    }
  }
  if (changedFiles.size && changedCount === 0) {
    issues.push(issue("error", "report", map.evidenceLine, "no reference points to a changed file"));
  }
}

function resolveDiffRefPath(refPath, revision, options, map, issues) {
  const files = revision === "WORKTREE" ? worktreeFiles(options.repo) : treeFiles(options.repo, revision);
  if (files.includes(refPath)) return refPath;
  const matches = files.filter((file) => file.endsWith(`/${refPath}`));
  if (matches.length === 1) return matches[0];
  if (matches.length > 1) {
    issues.push(
      issue(
        "warning",
        "report",
        map.evidenceLine,
        `short path ${refPath} is ambiguous: ${matches.slice(0, 3).join(", ")}`,
      ),
    );
  } else {
    issues.push(
      issue("error", "report", map.evidenceLine, `cannot resolve path ${refPath} at ${revision}`),
    );
  }
  return null;
}

function checkDiffRefRange(refPath, revision, ref, options, map, issues) {
  try {
    if (revision === "WORKTREE") {
      const full = join(options.repo, refPath);
      if (!existsSync(full)) {
        issues.push(issue("error", "report", map.evidenceLine, `file ${refPath} does not exist in the worktree`));
        return false;
      }
      const count = countLines(readFileSync(full, "utf8"));
      return checkRefLine(count, ref, refPath, map, issues);
    }
    git(options.repo, ["cat-file", "-e", `${revision}:${refPath}`]);
    if (ref.start === null) return true;
    const content = git(options.repo, ["show", `${revision}:${refPath}`]);
    const count = countLines(content);
    return checkRefLine(count, ref, refPath, map, issues);
  } catch {
    issues.push(issue("error", "report", map.evidenceLine, `cannot read ${refPath} at ${revision}`));
    return false;
  }
}

function checkRefLine(count, ref, refPath, map, issues) {
  if (ref.start === null) return true;
  const end = ref.end || ref.start;
  if (ref.start < 1 || end < ref.start || end > count) {
    issues.push(
      issue("error", "report", map.evidenceLine, `${refPath}:${ref.start}-${end} is outside the file (${count} lines)`),
    );
    return false;
  }
  return true;
}

const repoTreeCache = new Map();

function repoTree(repo, sha) {
  const key = `${repo}:${sha}`;
  if (!repoTreeCache.has(key)) {
    let files = [];
    try {
      files = execFileSync("git", ["-C", repo, "ls-tree", "-r", "--name-only", sha], {
        encoding: "utf8",
        maxBuffer: 20 * 1024 * 1024,
      })
        .split(/\r?\n/)
        .filter(Boolean);
    } catch {
      files = [];
    }
    repoTreeCache.set(key, files);
  }
  return repoTreeCache.get(key);
}

function checkCodeRanges(repo, ranges) {
  const issues = [];
  try {
    execFileSync("git", ["-C", repo, "rev-parse", "--is-inside-work-tree"], { stdio: "ignore" });
  } catch {
    return [issue("warning", "report", 0, `repo is not a git work tree: ${repo}`)];
  }
  const seen = new Set();
  for (const item of ranges) {
    const key = `${item.sha}:${item.path}:${item.start}-${item.end}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (item.path.includes("..") || item.path.includes("*") || item.path.startsWith("/")) continue;
    if (item.start < 1 || item.start > item.end) {
      issues.push(
        issue("error", "report", item.line, `invalid line range: ${item.path}:${item.start}-${item.end}`),
      );
      continue;
    }
    let path = item.path;
    if (item.display) {
      const matches = repoTree(repo, item.sha).filter((file) => file === path || file.endsWith(`/${path}`));
      if (matches.length === 1) {
        path = matches[0];
      } else if (matches.length > 1) {
        issues.push(
          issue(
            "warning",
            "report",
            item.line,
            `display name ${path} matches ${matches.length} files at ${item.sha}; use a longer suffix or the full path in Evidence`,
          ),
        );
        continue;
      } else {
        issues.push(
          issue(
            "warning",
            "report",
            item.line,
            `display name ${path} does not match a file at ${item.sha}; the Evidence line must carry the full path`,
          ),
        );
        continue;
      }
    }
    try {
      execFileSync("git", ["-C", repo, "cat-file", "-e", `${item.sha}:${path}`], { stdio: "ignore" });
    } catch {
      issues.push(issue("error", "report", item.line, `path not found at ${item.sha}: ${path}`));
      continue;
    }
    try {
      const content = execFileSync("git", ["-C", repo, "show", `${item.sha}:${path}`], {
        encoding: "utf8",
        maxBuffer: 10 * 1024 * 1024,
      });
      const lineCount = countLines(content);
      if (item.end > lineCount) {
        issues.push(
          issue(
            "error",
            "report",
            item.line,
            `line range ${item.start}-${item.end} is outside ${path} at ${item.sha} (${lineCount} lines)`,
          ),
        );
      }
    } catch {
      // Directory or binary. The path exists at the commit, so leave it.
    }
  }
  return issues;
}

function runSelfTest() {
  const codeDoc = makeValidCodeDoc();
  const diffDoc = makeValidDiffDoc();
  const codeOptions = { repo: "", mode: "code", skipRepo: true };
  const diffOptions = { repo: "", mode: "diff", target: "commit", base: "abc1234^", head: "abc1234", skipRepo: true };
  let passed = 0;
  let failed = 0;

  const check = (name, doc, options, expect) => {
    const issues = options.mode === "code" ? checkCodeReport(doc, options) : checkDiffReport(doc, options);
    if (expect(issues)) {
      passed++;
      console.log(`ok ${name}`);
    } else {
      failed++;
      console.log(`FAIL ${name}`);
      for (const item of issues) console.log(`  ${item.level} ${item.file} ${item.message}`);
    }
  };
  const hasError = (issues, needle) =>
    issues.some((item) => item.level === "error" && item.message.toLowerCase().includes(needle.toLowerCase()));
  const hasWarning = (issues, needle) =>
    issues.some((item) => item.level === "warning" && item.message.toLowerCase().includes(needle.toLowerCase()));
  const clean = (issues) => !issues.some((item) => item.level === "error");

  check("valid code atlas", codeDoc, codeOptions, clean);
  check("valid diff atlas", diffDoc, diffOptions, clean);

  const withManyNodes = codeDoc.replace(
    '  SKILL["SKILL.md<br/>frontmatter"]:::context',
    [
      '  SKILL["SKILL.md<br/>frontmatter"]:::context',
      '  N1["N1"]:::context',
      '  N2["N2"]:::context',
      '  N3["N3"]:::context',
      '  N4["N4"]:::context',
      '  N5["N5"]:::context',
      '  N6["N6"]:::context',
      '  SKILL -->|"a"| N1',
      '  N1 -->|"b"| N2',
      '  N2 -->|"c"| N3',
      '  N3 -->|"d"| N4',
      '  N4 -->|"e"| N5',
      '  N5 -->|"f"| N6',
    ].join("\n"),
  );
  check("many nodes allowed", withManyNodes, codeOptions, clean);

  const genericDoc = diffDoc
    .replace("**类型:** 结构变化 (classDiagram)", "**类型:** 数据模型 (erDiagram)")
    .replace(/```mermaid\nclassDiagram[\s\S]*?```/, [
      "```mermaid",
      "erDiagram",
      "  accTitle: 哪些类型和关系发生了变化？",
      "  accDescr: 解析器现在产出 Token，Token 携带 kind。",
      "  Parser ||--o{ Token : produces",
      "  Token ||--o{ Result : becomes",
      "```",
    ].join("\n"));
  check("any mermaid diagram type allowed", genericDoc, diffOptions, clean);

  check(
    "range target accepted",
    diffDoc
      .replace("commit abc1234 test change", "range abc1233..abc1234 test change")
      .replace("**基线:** abc1234^", "**基线:** abc1233"),
    { ...diffOptions, target: "range", base: "abc1233", head: "abc1234" },
    clean,
  );
  check(
    "worktree target accepted",
    diffDoc
      .replace("commit abc1234 test change", "worktree @ abc1234+dirty")
      .replace("**基线:** abc1234^", "**基线:** abc1234+dirty"),
    { ...diffOptions, target: "worktree", head: "WORKTREE" },
    clean,
  );

  check(
    "missing init",
    codeDoc.replace(/%%\{init:[^\n]*\n/, ""),
    codeOptions,
    (issues) => hasError(issues, "shared init line"),
  );
  check("unknown class color", codeDoc.replace("#C7D2FE", "#000000"), codeOptions, (issues) => hasError(issues, "outside the palette"));
  check("missing CARD", codeDoc.replace('  subgraph CARD[" "]\n', ""), codeOptions, (issues) => hasError(issues, "wrap the map"));
  check(
    "wrong card direction",
    codeDoc.replace("  direction TB\n  IN[", "  direction LR\n  IN["),
    codeOptions,
    (issues) => hasError(issues, "card direction"),
  );
  check(
    "decision path line",
    codeDoc.replace('  APP["`App`<br/>src/app.ts:10-20"]:::accent', '  APP{"App?<br/>a.ts:1"}:::accent'),
    codeOptions,
    (issues) => hasError(issues, "decision"),
  );
  check(
    "wide label",
    codeDoc.replace('  APP["`App`<br/>src/app.ts:10-20"]:::accent', '  APP["App<br/>EditorCommon/Operations/ShowTimelineConfigOperation.ts:304-313"]:::accent'),
    codeOptions,
    (issues) => hasError(issues, "wide"),
  );
  check(
    "backticks do not count toward label width",
    codeDoc.replace(
      '  APP["`App`<br/>src/app.ts:10-20"]:::accent',
      '  APP["`App` `App` `App` `App` `App` `App` `App` `App`"]:::accent',
    ),
    codeOptions,
    clean,
  );
  check(
    "evidence symbol unbackticked warns",
    codeDoc.replace('  APP["`App`<br/>src/app.ts:10-20"]:::accent', '  APP["App<br/>src/app.ts:10-20"]:::accent'),
    codeOptions,
    (issues) => hasWarning(issues, "appears unbackticked"),
  );
  check(
    "subgraph title backticks",
    codeDoc.replace(
      '  OUT["Output<br/>src/output.ts:30"]:::output\n  ERR["Error<br/>src/check.ts:40"]:::boundary',
      '  subgraph TAIL["`App` 输出"]\n  OUT["Output<br/>src/output.ts:30"]:::output\n  ERR["Error<br/>src/check.ts:40"]:::boundary\n  end',
    ),
    codeOptions,
    clean,
  );
  check(
    "unbalanced backtick",
    codeDoc.replace('  APP["`App`<br/>src/app.ts:10-20"]:::accent', '  APP["`App<br/>src/app.ts:10-20"]:::accent'),
    codeOptions,
    (issues) => hasError(issues, "unbalanced backtick"),
  );
  check(
    "em-dash",
    codeDoc.replace("One sentence.", `One sentence ${String.fromCharCode(0x2014)} here.`),
    codeOptions,
    (issues) => hasError(issues, "em-dash"),
  );
  check("secret", codeDoc.replace("One sentence.", "One sentence ghp_000000000000000000000000000000000000."), codeOptions, (issues) => hasError(issues, "secret"));
  check(
    "mixed language",
    diffDoc.replace("## 目标", "## Target"),
    diffOptions,
    (issues) => hasError(issues, "mixed Chinese and English"),
  );
  check(
    "missing evidence",
    codeDoc.replace("**Evidence:** `src/index.ts:1-5` (`main`)\n", ""),
    codeOptions,
    (issues) => hasError(issues, "missing **Evidence"),
  );
  check(
    "missing type parentheses",
    codeDoc.replace("**Type:** system-context (flowchart)", "**Type:** system-context"),
    codeOptions,
    (issues) => hasError(issues, "parentheses"),
  );
  check(
    "type diagram mismatch",
    codeDoc.replace("**Type:** system-context (flowchart)", "**Type:** system-context (sequenceDiagram)"),
    codeOptions,
    (issues) => hasError(issues, "diagram is"),
  );
  check(
    "L0 code ref",
    codeDoc.replace('  S["System<br/>owns the boundary"]:::accent', '  S["System<br/>src/index.ts:1-5"]:::accent'),
    codeOptions,
    (issues) => hasError(issues, "L0"),
  );
  check(
    "too few maps",
    codeDoc.replace(/\n<a id="3"><\/a>[\s\S]*?(?=\n## 未覆盖|$)/, "").replace(/\| 3 \|[^\n]*\n/, ""),
    codeOptions,
    (issues) => hasError(issues, "at least 3"),
  );
  check(
    "missing title",
    codeDoc.replace("# Test code atlas\n", ""),
    codeOptions,
    (issues) => hasError(issues, "missing # title"),
  );
  check(
    "diff class missing changed",
    diffDoc.replace("<<changed>> Parser\n", "").replace("<<changed>> Token\n", ""),
    diffOptions,
    (issues) => hasError(issues, "changed"),
  );
  check(
    "diff missing maps",
    diffDoc.replace("- **图谱数:** 4 张\n", ""),
    diffOptions,
    (issues) => hasError(issues, "missing **图谱数"),
  );
  const withNotCovered = codeDoc.replace(
    "**Evidence:** `src/app.ts:10-20`, `src/check.ts:40`\n",
    "**Evidence:** `src/app.ts:10-20`, `src/check.ts:40`\n\n**Next:** [Not covered](#not-covered)\n\n<a id=\"not-covered\"></a>\n## Not covered\n\n- Tests: `src/test.ts:1-10`.",
  );
  check("not covered valid", withNotCovered, codeOptions, clean);
  check(
    "not covered missing anchor",
    withNotCovered.replace('<a id="not-covered"></a>\n', ""),
    codeOptions,
    (issues) => hasError(issues, "not-covered"),
  );
  check(
    "too many ranks",
    codeDoc.replace(
      '  APP -->|"3. fail"| ERR',
      [
        '  APP -->|"3. fail"| ERR',
        '  R1["R1"]:::context',
        '  R2["R2"]:::context',
        '  R3["R3"]:::context',
        '  R4["R4"]:::context',
        '  R5["R5"]:::context',
        '  OUT -->|"a"| R1',
        '  R1 -->|"b"| R2',
        '  R2 -->|"c"| R3',
        '  R3 -->|"d"| R4',
        '  R4 -->|"e"| R5',
      ].join("\n"),
    ),
    codeOptions,
    (issues) => hasError(issues, "ranks"),
  );

  assert.equal(displayWidth("abc"), 3);
  assert.equal(displayWidth("中文"), 4);
  assert.equal(displayWidth("`Foo`"), 3);
  assert.equal(displayWidth("`Foo` bar"), 7);
  assert.equal(parseEvidenceLine("`src/a.ts:1-2` (`run`), `src/b.ts:3`", "code", [], 0)[0].symbol, "run");
  assert.equal(parseRefToken("src/a.ts:10-12@base").rev, "base");
  assert.equal(parseTypeField("sequence (sequenceDiagram)").diagramType, "sequenceDiagram");
  assert.equal(parseEvidenceLine("`src/a.ts:1-2` (`run`), `src/b.ts:3`", "code", [], 0).length, 2);
  console.log(`selftest summary: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exitCode = 1;
}

function makeValidCodeDoc() {
  const init = INIT_LINE;
  const classDefs = [
    "  classDef accent fill:#C7D2FE,stroke:#3730A3,stroke-width:2px,color:#1A1A1A",
    "  classDef context fill:#F9FAFB,stroke:#6B7280,stroke-width:1px,color:#1A1A1A",
    "  classDef external fill:#FFFFFF,stroke:#374151,stroke-width:1px,stroke-dasharray:6 3,color:#1A1A1A",
    "  classDef boundary fill:#FCA5A5,stroke:#B91C1C,stroke-width:2px,color:#1A1A1A",
    "  classDef async fill:#FDE68A,stroke:#92400E,stroke-width:1px,stroke-dasharray:6 3,color:#1A1A1A",
    "  classDef data fill:#A5F3FC,stroke:#155E75,stroke-width:1px,color:#1A1A1A",
    "  classDef output fill:#86EFAC,stroke:#166534,stroke-width:2px,color:#1A1A1A",
    "  classDef rule fill:#FFFFFF,stroke:#B91C1C,stroke-width:1px,color:#B91C1C",
  ];
  const mermaid = (direction, title, desc, body) =>
    [
      init,
      `flowchart ${direction}`,
      `  accTitle: ${title}`,
      `  accDescr: ${desc}`,
      ...classDefs,
      `  ${CARD_SUBGRAPH}`,
      `  direction ${direction}`,
      ...body,
      "  end",
      `  ${CARD_STYLE}`,
      `  ${EDGE_LINK_STYLE}`,
    ].join("\n");
  const l0 = mermaid("LR", "What is this system?", "A small test system with a boundary and one external caller.", [
    '  C(("Actor")):::context',
    '  S["System<br/>owns the boundary"]:::accent',
    '  D[("Data<br/>stored locally")]:::data',
    '  E["External<br/>third party"]:::external',
    '  O["Output<br/>published result"]:::output',
    '  C -->|"uses"| S',
    '  S -->|"reads"| D',
    '  S -->|"calls"| E',
    '  S -->|"writes"| O',
  ]);
  const l1 = mermaid("TB", "How does work move?", "Work moves from the input through the app to the output.", [
    '  IN["Input<br/>src/index.ts:1-5"]:::context',
    '  APP["`App`<br/>src/app.ts:10-20"]:::accent',
    '  OUT["Output<br/>src/output.ts:30"]:::output',
    '  ERR["Error<br/>src/check.ts:40"]:::boundary',
    '  IN ==>|"1. start"| APP',
    '  APP ==>|"2. run"| OUT',
    '  APP -->|"3. fail"| ERR',
  ]);
  const l2 = [
    "sequenceDiagram",
    "  accTitle: Who calls whom, and in what order?",
    "  accDescr: The app calls the check and writes the output.",
    "  participant A as `App`",
    "  participant C as Check",
    "  participant O as Output",
    "  A->>C: 调用 `check`",
    "  C-->>A: result",
    "  A->>O: write",
  ].join("\n");
  return [
    "# Test code atlas",
    "",
    "One sentence.",
    "",
    "**Scope:** test · **Commit:** `abc1234` · **Audience:** reader · **Maps:** 3",
    "",
    "## How to read this atlas",
    "",
    "1. Read the diagram before the text.",
    "",
    "## Map index",
    "",
    "| # | Question | Level | Type | Evidence |",
    "| --- | --- | --- | --- | --- |",
    "| 1 | What is this system? | L0 | system-context (flowchart) | `src/index.ts:1-5` |",
    "| 2 | How does work move? | L1 | skeleton (flowchart) | `src/app.ts:10-20` |",
    "| 3 | Who calls whom, and in what order? | L2 | sequence (sequenceDiagram) | `src/app.ts:10-20` |",
    "",
    '<a id="1"></a>',
    "## 1. What is this system?",
    "",
    "**Level:** L0 · **Type:** system-context (flowchart)",
    "",
    "```mermaid",
    l0,
    "```",
    "",
    "**Takeaway:** It is a test system.",
    "",
    "**Look for:**",
    "1. `System` shows the boundary.",
    "",
    "**Evidence:** `src/index.ts:1-5` (`main`)",
    "",
    "**Next:** [2. How does work move?](#2)",
    "",
    '<a id="2"></a>',
    "## 2. How does work move?",
    "",
    "**Level:** L1 · **Type:** skeleton (flowchart)",
    "",
    "```mermaid",
    l1,
    "```",
    "",
    "**Takeaway:** Work moves through the app.",
    "",
    "**Look for:**",
    "1. `App` is the spine.",
    "",
    "**Evidence:** `src/app.ts:10-20` (`App`)",
    "",
    "**Next:** [3. Who calls whom, and in what order?](#3)",
    "",
    '<a id="3"></a>',
    "## 3. Who calls whom, and in what order?",
    "",
    "**Level:** L2 · **Type:** sequence (sequenceDiagram)",
    "",
    "```mermaid",
    l2,
    "```",
    "",
    "**Takeaway:** The app calls the check and writes the output.",
    "",
    "**Evidence:** `src/app.ts:10-20`, `src/check.ts:40`",
    "",
  ].join("\n");
}

function makeValidDiffDoc() {
  const init = INIT_LINE;
  const flow = [
    init,
    "flowchart TB",
    "  accTitle: 这次改动整体在做什么？",
    "  accDescr: 这次改动在解析器里增加了校验。",
    ...Object.entries(CLASS_STYLES).map(([name, props]) => `  classDef ${name} ${props}`),
    `  ${CARD_SUBGRAPH}`,
    "  direction TB",
    '  A["`Parser`<br/>src/a.ts:1-2"]:::accent',
    '  B["`Store`<br/>src/b.ts:3"]:::context',
    '  C["Test<br/>src/c.ts:4"]:::context',
    '  D["Output<br/>src/d.ts:5"]:::output',
    '  A -->|"1. 调用 `Store`"| B',
    '  B -->|"2. returns"| C',
    '  C -->|"3. writes"| D',
    "  end",
    `  ${CARD_STYLE}`,
    `  ${EDGE_LINK_STYLE}`,
  ];
  const sequence = [
    "sequenceDiagram",
    "  accTitle: 谁按什么顺序调用谁？",
    "  accDescr: 解析器先校验再写入。",
    "  participant A as Client",
    "  participant B as `Parser`",
    "  participant C as Store",
    "  A->>B: parse",
    "  B->>C: 调用 `validate`",
    "  Note over B,C: 改动: 新增校验",
    "  C-->>B: ok",
    "  B-->>A: result",
  ];
  const state = [
    "stateDiagram-v2",
    "  accTitle: 哪些状态发生了变化？",
    "  accDescr: 运行中的任务现在可以超时失败。",
    "  [*] --> Idle",
    '  state "Idle" as Idle',
    '  state "Running" as Running',
    '  state "Done" as Done',
    '  state "Failed" as Failed',
    "  Idle --> Running: start",
    "  Running --> Done: finish",
    "  Running --> Failed: timeout",
    "  Failed --> [*]",
    "  note right of Running : 改动: 新增超时分支",
  ];
  const klass = [
    "classDiagram",
    "  accTitle: 哪些类型和关系发生了变化？",
    "  accDescr: 解析器现在产出 Token，Token 携带 kind。",
    "  class Parser {",
    "    +parse(input)",
    "    -tokenize(text)",
    "  }",
    "  class Token {",
    "    +kind",
    "    +value",
    "  }",
    "  class Result {",
    "    +value",
    "    +error",
    "  }",
    "  <<changed>> Parser",
    "  <<changed>> Token",
    "  Parser --> Token : produces",
    "  Token --> Result : becomes",
    '  note for Parser "改动: 新增 tokenize"',
  ];
  return [
    "## 目标",
    "",
    "- **对象:** commit abc1234 test change",
    "- **基线:** abc1234^",
    "- **变更:** 4 files, +20/-4",
    "- **图谱数:** 4 张",
    "",
    '<a id="1"></a>',
    "## 1. 这次改动整体在做什么？",
    "",
    "**类型:** 变更总览 (flowchart)",
    "",
    "```mermaid",
    ...flow,
    "```",
    "",
    "**结论:** 这次改动在解析器里增加了校验。",
    "",
    "**证据:** `src/a.ts:1-2`, `src/b.ts:3`, `src/c.ts:4`, `src/d.ts:5`",
    "",
    "**下一张:** [2. 谁按什么顺序调用谁？](#2)",
    "",
    '<a id="2"></a>',
    "## 2. 谁按什么顺序调用谁？",
    "",
    "**类型:** 时序交互 (sequenceDiagram)",
    "",
    "```mermaid",
    ...sequence,
    "```",
    "",
    "**结论:** 解析器先校验再写入。",
    "",
    "**证据:** `src/a.ts:1-2`, `src/b.ts:3`",
    "",
    "**下一张:** [3. 哪些状态发生了变化？](#3)",
    "",
    '<a id="3"></a>',
    "## 3. 哪些状态发生了变化？",
    "",
    "**类型:** 状态变化 (stateDiagram-v2)",
    "",
    "```mermaid",
    ...state,
    "```",
    "",
    "**结论:** 运行中的任务现在可以超时失败。",
    "",
    "**证据:** `src/state.ts:1-3`, `src/state.ts:5`",
    "",
    "**下一张:** [4. 哪些类型和关系发生了变化？](#4)",
    "",
    '<a id="4"></a>',
    "## 4. 哪些类型和关系发生了变化？",
    "",
    "**类型:** 结构变化 (classDiagram)",
    "",
    "```mermaid",
    ...klass,
    "```",
    "",
    "**结论:** 解析器现在产出 Token，Token 携带 kind。",
    "",
    "**证据:** `src/types.ts:10-18`, `src/types.ts:20`",
    "",
  ].join("\n");
}

main();
