#!/usr/bin/env node
// Validate a code-atlas directory. Uses only Node built-ins.
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";

const FLOW_TYPES = new Set(["sequence", "state", "layers"]);
const LEVELS = new Set(["L0", "L1", "L2"]);
const LEVEL_NODES = { L0: [5, 7], L1: [6, 8], L2: [5, 9] };
const MAX_README_LINES = 280;
const MAX_MERMAID_LINES = 60;
const MAX_LABEL_WIDTH = 40;
const MAX_DECISION_WIDTH = 24;
const CARD_SUBGRAPH = 'subgraph CARD[" "]';
const CARD_STYLE = "style CARD fill:#FFFFFF,stroke:#6B7280,stroke-width:1px";
const EDGE_LINK_STYLE = "linkStyle default stroke:#374151";

const CLASS_STYLES = {
  accent: { fill: "#C7D2FE", stroke: "#3730A3", width: "2px", dash: "", color: "#1A1A1A" },
  context: { fill: "#F9FAFB", stroke: "#6B7280", width: "1px", dash: "", color: "#1A1A1A" },
  external: { fill: "#FFFFFF", stroke: "#374151", width: "1px", dash: "6 3", color: "#1A1A1A" },
  boundary: { fill: "#FCA5A5", stroke: "#B91C1C", width: "2px", dash: "", color: "#1A1A1A" },
  async: { fill: "#FDE68A", stroke: "#92400E", width: "1px", dash: "6 3", color: "#1A1A1A" },
  data: { fill: "#A5F3FC", stroke: "#155E75", width: "1px", dash: "", color: "#1A1A1A" },
  output: { fill: "#86EFAC", stroke: "#166534", width: "2px", dash: "", color: "#1A1A1A" },
  rule: { fill: "#FFFFFF", stroke: "#B91C1C", width: "1px", dash: "", color: "#B91C1C" },
};
const CLASS_NAMES = Object.keys(CLASS_STYLES);
const INIT_HEX = ["#FFFFFF", "#1A1A1A", "#4B5563", "#374151", "#F9FAFB"];
const ALLOWED_HEX = new Set([
  ...INIT_HEX,
  ...Object.values(CLASS_STYLES).flatMap((style) => [style.fill, style.stroke, style.color]),
].map((value) => value.toUpperCase()));

function issue(level, file, line, message) {
  return { level, file, line: line || 0, message };
}

const LABELS = {
  en: {
    howToRead: "## How to read this atlas",
    mapIndex: "## Map index",
    notCovered: "## Not covered",
    indexHeader: "| # | Question | Level | Type | Code entry |",
    scope: "Scope",
    commit: "Commit",
    audience: "Audience",
    maps: "Maps",
    level: "Level",
    type: "Type",
    takeaway: "Takeaway",
    lookFor: "Look for",
    codeEntry: "Code entry",
    next: "Next",
    typeNames: {
      "system-context": "system-context",
      skeleton: "skeleton",
      sequence: "sequence",
      state: "state",
      layers: "layers",
      zoom: "zoom",
    },
  },
  zh: {
    howToRead: "## 如何阅读这张图谱",
    mapIndex: "## 地图索引",
    notCovered: "## 未覆盖",
    indexHeader: "| # | 问题 | 层级 | 类型 | 代码入口 |",
    scope: "范围",
    commit: "提交",
    audience: "读者",
    maps: "地图数",
    level: "层级",
    type: "类型",
    takeaway: "结论",
    lookFor: "看图要点",
    codeEntry: "代码入口",
    next: "下一张",
    typeNames: {
      "system-context": "系统上下文",
      skeleton: "骨架",
      sequence: "时序",
      state: "状态",
      layers: "分层",
      zoom: "放大",
    },
  },
};

function atlasLanguage(text) {
  const prose = (text || "")
    .replace(/```[\s\S]*?```/g, "")
    .replace(/`[^`]*`/g, "");
  const cjk = (prose.match(/[一-鿿]/g) || []).length;
  const latin = (prose.match(/[A-Za-z]{2,}/g) || []).length;
  return cjk > latin ? "zh" : "en";
}

function checkLanguageConsistency(text, labels, issues) {
  const other = labels === LABELS.zh ? LABELS.en : LABELS.zh;
  const signals = [
    other.howToRead,
    other.mapIndex,
    other.notCovered,
    `**${other.scope}:**`,
    `**${other.commit}:**`,
    `**${other.audience}:**`,
    `**${other.maps}:**`,
    `**${other.level}:**`,
    `**${other.type}:**`,
    `**${other.takeaway}:**`,
    `**${other.lookFor}:**`,
    `**${other.codeEntry}:**`,
    `**${other.next}:**`,
  ];
  if (signals.some((signal) => text.includes(signal))) {
    issues.push(
      issue(
        "error",
        "README.md",
        0,
        `the atlas prose is ${labels === LABELS.zh ? "Chinese" : "English"} but uses ${labels === LABELS.zh ? "English" : "Chinese"} headings or labels; use one language for both`,
      ),
    );
  }
}

function canonicalType(value, labels) {
  for (const [canonical, label] of Object.entries(labels.typeNames)) {
    if (label === value) return canonical;
  }
  return null;
}

function typeHint(labels) {
  return Object.values(labels.typeNames).join(", ");
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes("--self-test")) {
    runSelfTest();
    return;
  }
  const options = { repo: null };
  const positional = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--repo") options.repo = args[++i];
    else if (arg.startsWith("--")) fatal(`Unknown option: ${arg}`);
    else positional.push(arg);
  }
  if (positional.length !== 1) {
    fatal("Usage: node check-atlas.mjs <atlas-dir> [--repo <repo>] [--self-test]");
  }
  const dir = resolve(positional[0]);
  const issues = checkDirectory(dir, options);
  report(issues);
  process.exitCode = issues.some((item) => item.level === "error") ? 1 : 0;
}

function fatal(message) {
  console.error(message);
  process.exit(2);
}

function report(issues) {
  for (const item of issues) {
    const where = item.line ? `${item.file}:${item.line}` : item.file;
    console.log(`${item.level} ${where} ${item.message}`);
  }
  const errors = issues.filter((item) => item.level === "error").length;
  const warnings = issues.length - errors;
  console.log(`\n${errors} error(s), ${warnings} warning(s).`);
  if (errors === 0) console.log("Atlas checks passed.");
}

function checkDirectory(dir, options) {
  const issues = [];
  let files = [];
  try {
    files = readdirSync(dir).sort();
  } catch {
    return [issue("error", "atlas", 0, `cannot read directory: ${dir}`)];
  }
  const atlas = { readme: "", files };
  try {
    atlas.readme = readFileSync(join(dir, "README.md"), "utf8");
  } catch {
    issues.push(issue("error", "README.md", 0, "missing"));
  }
  const result = checkAtlas(atlas, options);
  issues.push(...result.issues);
  if (options.repo) {
    issues.push(...checkRepoRanges(options.repo, result.ranges));
  } else {
    issues.push(issue("warning", "atlas", 0, "no --repo given; code references were not verified against git"));
  }
  return issues;
}

function checkFiles(files, issues) {
  for (const file of files) {
    if (file !== "README.md") {
      issues.push(issue("error", file, 0, "unexpected file; the atlas contains only README.md"));
    }
  }
}

function checkAtlas(atlas, options = {}) {
  const issues = [];
  if (atlas.files) checkFiles(atlas.files, issues);
  const labels = LABELS[atlasLanguage(atlas.readme)];
  const readmeInfo = checkReadme(atlas.readme, labels, issues);
  checkTypeMix(readmeInfo, issues);
  return { issues, readmeInfo, ranges: readmeInfo.ranges };
}

function checkReadme(text, labels, issues) {
  const info = { maps: [], ranges: [], globalSha: null, text };
  if (!text) {
    issues.push(issue("error", "README.md", 0, "missing"));
    return info;
  }
  const lines = text.split(/\r?\n/);
  if (lines.length > MAX_README_LINES) {
    issues.push(issue("error", "README.md", 0, `README is longer than ${MAX_README_LINES} lines (${lines.length})`));
  }
  if (!/^#\s+/m.test(text)) issues.push(issue("error", "README.md", 0, "missing # title"));
  checkLanguageConsistency(text, labels, issues);
  if (!text.includes(`**${labels.scope}:**`)) {
    issues.push(issue("warning", "README.md", 0, `missing **${labels.scope}:** line`));
  }
  for (const heading of [labels.howToRead, labels.mapIndex, labels.notCovered]) {
    if (!text.includes(heading)) issues.push(issue("error", "README.md", 0, `missing section: ${heading}`));
  }
  if (/!\[/.test(text)) issues.push(issue("error", "README.md", 0, "image links are not allowed; every map is an embedded Mermaid block"));
  if (/\.svg\b/i.test(text) || /<svg\b/i.test(text)) issues.push(issue("error", "README.md", 0, "SVG is not allowed; every map is an embedded Mermaid block"));
  if (/[—–]/.test(text)) issues.push(issue("error", "README.md", 0, "em-dash or en-dash is not allowed"));
  if (/\bTODO\b|\bTBD\b|\{\{|<question>|<path>|<sha>|<module>/i.test(text)) {
    issues.push(issue("error", "README.md", 0, "placeholder text found"));
  }
  if (text.includes("**Flow:**")) {
    issues.push(issue("warning", "README.md", 0, "**Flow:** is deprecated; the Mermaid diagram is the flow"));
  }
  const commit = text.match(new RegExp(`\\*\\*${labels.commit}:\\*\\*\\s*\`?([0-9a-f]{7,40})\`?`, "i"));
  if (!commit) {
    issues.push(issue("error", "README.md", 0, `missing **${labels.commit}:** with a 7 to 40 character hexadecimal SHA`));
  } else {
    info.globalSha = commit[1];
  }
  const mapsCount = text.match(new RegExp(`\\*\\*${labels.maps}:\\*\\*\\s*(\\d+)`));

  const indexBody = sectionBody(text, labels.mapIndex);
  if (indexBody && !indexBody.includes(labels.indexHeader)) {
    issues.push(issue("error", "README.md", 0, `Map index header must be: ${labels.indexHeader}`));
  }
  const indexRows = parseIndexRows(indexBody, labels, issues);

  const sections = [];
  const sectionRe = /^##\s+(\d+)\.\s+(.+)$/gm;
  let match;
  while ((match = sectionRe.exec(text))) {
    sections.push({ n: Number(match[1]), title: match[2].trim(), index: match.index });
  }
  for (let i = 0; i < sections.length; i++) {
    sections[i].body = text.slice(sections[i].index, i + 1 < sections.length ? sections[i + 1].index : text.length);
  }
  if (sections.length < 3 || sections.length > 8) {
    issues.push(issue("error", "README.md", 0, `expected 3 to 8 map sections, saw ${sections.length}`));
  }
  if (mapsCount && Number(mapsCount[1]) !== sections.length) {
    issues.push(issue("warning", "README.md", 0, `**${labels.maps}:** says ${mapsCount[1]} but the README has ${sections.length} map sections`));
  }
  info.totalMaps = sections.length;
  for (let i = 0; i < sections.length; i++) {
    if (sections[i].n !== i + 1) {
      issues.push(issue("error", "README.md", 0, `map sections must start at 1 and be contiguous; saw ${sections.map((s) => s.n).join(", ")}`));
      break;
    }
  }
  for (const section of sections) {
    const before = text.slice(Math.max(0, section.index - 80), section.index);
    if (!new RegExp(`<a id="${section.n}"></a>\\s*$`).test(before)) {
      issues.push(issue("error", "README.md", 0, `map ${section.n} is missing <a id="${section.n}"></a> on the line before its heading`));
    }
  }
  const notCoveredIndex = text.indexOf(labels.notCovered);
  if (notCoveredIndex >= 0) {
    const before = text.slice(Math.max(0, notCoveredIndex - 80), notCoveredIndex);
    if (!/<a id="not-covered"><\/a>\s*$/.test(before)) {
      issues.push(issue("error", "README.md", 0, 'missing <a id="not-covered"></a> on the line before the Not covered heading'));
    }
  }
  if (indexRows.length !== sections.length) {
    issues.push(issue("error", "README.md", 0, `Map index has ${indexRows.length} row(s) but the README has ${sections.length} map section(s)`));
  }
  for (const section of sections) {
    const row = indexRows.find((entry) => entry.n === section.n);
    checkMapSection(section, row, labels, info, issues);
  }

  const notCovered = sectionBody(text, labels.notCovered);
  const items = notCovered.split(/\r?\n/).filter((line) => /^\s*-\s+/.test(line));
  if (items.length < 3 || items.length > 6) {
    issues.push(issue("error", "README.md", 0, `Not covered must have 3 to 6 items, saw ${items.length}`));
  }
  for (const item of items) {
    const tick = item.match(/`([^`]+)`/);
    if (!tick) {
      issues.push(issue("error", "README.md", 0, `Not covered item needs a code entry: ${item.trim()}`));
      continue;
    }
    if (!tick[1].endsWith("/") && !/:\d+(?:-\d+)?$/.test(tick[1])) {
      issues.push(issue("error", "README.md", 0, `Not covered file entry needs a line or line range: ${tick[1]}`));
    }
  }
  return info;
}

function parseIndexRows(body, labels, issues) {
  const rows = [];
  if (!body) return rows;
  for (const raw of body.split(/\r?\n/)) {
    const line = raw.trim();
    if (!/^\|\s*\d+\s*\|/.test(line)) continue;
    const parts = line.split("|").map((part) => part.trim());
    if (parts.length < 7) {
      issues.push(issue("error", "README.md", 0, `malformed Map index row: ${line}`));
      continue;
    }
    const typeValue = parts[4];
    const type = canonicalType(typeValue, labels);
    const row = {
      n: Number(parts[1]),
      question: parts[2],
      level: parts[3],
      type: type || "",
      codeEntry: parts[5],
    };
    if (!LEVELS.has(row.level)) issues.push(issue("error", "README.md", 0, `Map index row ${row.n} has an invalid Level: ${row.level}`));
    if (!type) issues.push(issue("error", "README.md", 0, `Map index row ${row.n} has an invalid Type: ${typeValue}; use ${typeHint(labels)}`));
    if (!lineToken(row.codeEntry)) {
      issues.push(issue("error", "README.md", 0, `Map index row ${row.n} Code entry needs a line or line range`));
    }
    rows.push(row);
  }
  if (rows.length === 0) issues.push(issue("error", "README.md", 0, "Map index has no map rows"));
  return rows;
}

function checkMapSection(section, indexRow, labels, info, issues) {
  const n = section.n;
  const body = section.body;
  const levelMatch = body.match(new RegExp(`\\*\\*${labels.level}:\\*\\*\\s*([A-Za-z0-9]+)`));
  const typeMatch = body.match(new RegExp(`\\*\\*${labels.type}:\\*\\*\\s*([^\\s·]+)`));
  let level = "";
  let type = "";

  if (!levelMatch) {
    issues.push(issue("error", "README.md", 0, `section ${n} is missing **${labels.level}:**`));
  } else {
    level = levelMatch[1];
    if (!LEVELS.has(level)) issues.push(issue("error", "README.md", 0, `section ${n} has an invalid Level: ${level}`));
  }
  if (!typeMatch) {
    issues.push(issue("error", "README.md", 0, `section ${n} is missing **${labels.type}:**`));
  } else {
    const typeValue = typeMatch[1];
    const canonical = canonicalType(typeValue, labels);
    if (!canonical) {
      issues.push(issue("error", "README.md", 0, `section ${n} has an invalid Type: ${typeValue}; use ${typeHint(labels)}`));
    } else {
      type = canonical;
    }
  }

  const takeaway = body.match(new RegExp(`\\*\\*${labels.takeaway}:\\*\\*\\s*([^\\n]+)`));
  if (!takeaway || !takeaway[1].trim()) issues.push(issue("error", "README.md", 0, `section ${n} is missing **${labels.takeaway}:**`));

  const lookForBlock = body.match(new RegExp(`\\*\\*${labels.lookFor}:\\*\\*\\s*\\n?([\\s\\S]*?)(?=\\n\\*\\*|\\n## |$)`));
  let lookForItems = [];
  if (lookForBlock) {
    lookForItems = lookForBlock[1].split(/\r?\n/).filter((line) => /^\s*\d+\.\s+/.test(line));
    if (lookForItems.length === 0) issues.push(issue("error", "README.md", 0, `section ${n} **${labels.lookFor}:** needs at least one item`));
    if (lookForItems.length > 3) issues.push(issue("error", "README.md", 0, `section ${n} has ${lookForItems.length} ${labels.lookFor} items; the maximum is 3`));
  }

  const codeEntry = body.match(new RegExp(`\\*\\*${labels.codeEntry}:\\*\\*\\s*([^\\n]+)`));
  let codeToken = null;
  let codeSha = null;
  if (!codeEntry) {
    issues.push(issue("error", "README.md", 0, `section ${n} is missing **${labels.codeEntry}:**`));
  } else {
    codeToken = lineToken(codeEntry[1]);
    if (!codeToken) {
      issues.push(issue("error", "README.md", 0, `section ${n} ${labels.codeEntry} needs a line or line range, for example \`path:12\` or \`path:12-34\``));
    } else if (codeToken.start > codeToken.end) {
      issues.push(issue("error", "README.md", 0, `section ${n} ${labels.codeEntry} has a reversed line range`));
    }
    const shaMatch = codeEntry[1].match(/@\s*`?([0-9a-f]{7,40})`?/i);
    if (!shaMatch) {
      issues.push(issue("error", "README.md", 0, `section ${n} ${labels.codeEntry} needs a commit SHA, for example @ \`abc1234\``));
    } else {
      codeSha = shaMatch[1];
      if (info.globalSha && codeSha !== info.globalSha) {
        issues.push(issue("warning", "README.md", 0, `section ${n} ${labels.codeEntry} SHA ${codeSha} differs from the atlas commit ${info.globalSha}`));
      }
    }
  }
  if (codeToken && codeSha) {
    info.ranges.push({ path: codeToken.path, start: codeToken.start, end: codeToken.end, sha: codeSha, file: "README.md", line: 0, strict: true });
  }

  const next = body.match(new RegExp(`\\*\\*${labels.next}:\\*\\*\\s*([^\\n]+)`));
  if (!next) {
    issues.push(issue("error", "README.md", 0, `section ${n} is missing **${labels.next}:**`));
  }

  const fences = [...body.matchAll(/```mermaid\r?\n([\s\S]*?)```/g)];
  let mermaid = null;
  if (fences.length === 0) {
    issues.push(issue("error", "README.md", 0, `section ${n} has no mermaid block`));
  } else if (fences.length > 1) {
    issues.push(issue("error", "README.md", 0, `section ${n} has ${fences.length} mermaid blocks; use exactly one`));
  } else {
    mermaid = checkMermaid(fences[0][1], n, level, type, issues);
    if (mermaid.accTitle && normalizeText(mermaid.accTitle) !== normalizeText(section.title)) {
      issues.push(issue("error", "README.md", 0, `section ${n} accTitle does not match the heading`));
    }
    const [minNodes, maxNodes] = LEVEL_NODES[level] || [5, 9];
    if (mermaid.nodes.size < minNodes || mermaid.nodes.size > maxNodes) {
      issues.push(issue("error", "README.md", 0, `section ${n} has ${mermaid.nodes.size} nodes; ${level} expects ${minNodes} to ${maxNodes}`));
    }
    const distinctRefs = new Set(mermaid.codeRefs.map((ref) => `${ref.path}:${ref.start}-${ref.end}`));
    if (level === "L0") {
      if (distinctRefs.size > 0) {
        issues.push(issue("error", "README.md", 0, `section ${n} is L0 and must not carry file names or line numbers in the diagram`));
      }
    } else if (level === "L1" || FLOW_TYPES.has(type)) {
      if (distinctRefs.size < 3 || distinctRefs.size > 6) {
        issues.push(issue("error", "README.md", 0, `section ${n} is a flow map and needs 3 to 6 distinct path:line references, saw ${distinctRefs.size}`));
      }
    } else if (level === "L2" && type === "zoom" && distinctRefs.size > 3) {
      issues.push(issue("error", "README.md", 0, `section ${n} is a zoom map and allows at most 3 path:line references, saw ${distinctRefs.size}`));
    }
    if (codeSha) {
      for (const ref of mermaid.codeRefs) {
        info.ranges.push({ ...ref, sha: codeSha, file: "README.md", line: 0, strict: true, display: true });
      }
    }
    const nodeLabels = mermaid.labels.map((label) => label.toLowerCase());
    for (const item of lookForItems) {
      const ticks = [...item.matchAll(/`([^`]+)`/g)].map((match) => match[1]);
      if (ticks.length === 0) {
        issues.push(issue("warning", "README.md", 0, `section ${n} ${labels.lookFor} item needs a backticked node label`));
        continue;
      }
      for (const tick of ticks) {
        if (!nodeLabels.some((label) => label.includes(tick.toLowerCase()))) {
          issues.push(issue("warning", "README.md", 0, `section ${n} ${labels.lookFor} label \`${tick}\` is not a node label in the diagram`));
        }
      }
    }
    info.maps.push({ n, title: section.title, level, type, codeToken, codeSha, mermaid });
  }

  if (indexRow) {
    if (normalizeText(indexRow.question) !== normalizeText(section.title)) {
      issues.push(issue("error", "README.md", 0, `section ${n} heading does not match the Map index question`));
    }
    if (indexRow.level !== level) {
      issues.push(issue("error", "README.md", 0, `section ${n} Level does not match the Map index row`));
    }
    if (indexRow.type !== type) {
      issues.push(issue("error", "README.md", 0, `section ${n} Type does not match the Map index row`));
    }
    const rowToken = lineToken(indexRow.codeEntry);
    if (rowToken && codeToken) {
      if (rowToken.path !== codeToken.path || rowToken.start !== codeToken.start || rowToken.end !== codeToken.end) {
        issues.push(issue("error", "README.md", 0, `section ${n} Code entry does not match the Map index row`));
      }
    }
  } else {
    issues.push(issue("error", "README.md", 0, `Map index has no row for section ${n}`));
  }

  if (next) {
    if (n === info.totalMaps) {
      if (!next[1].includes("#not-covered")) issues.push(issue("error", "README.md", 0, `last section ${n} must point ${labels.next} to #not-covered`));
    } else if (!next[1].includes(`#${n + 1}`)) {
      issues.push(issue("warning", "README.md", 0, `section ${n} ${labels.next} does not point to map ${n + 1}`));
    }
  }
}

function checkMermaid(block, n, level, type, issues) {
  const result = {
    nodes: new Set(),
    edges: [],
    labels: [],
    codeRefs: [],
    accTitle: "",
    accDescr: "",
    direction: "",
    classDefs: new Map(),
    nodeClasses: new Map(),
    nodeLabels: new Map(),
    nodeShapes: new Map(),
  };
  const lines = block.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (lines.length === 0) {
    issues.push(issue("error", "README.md", 0, `section ${n} has an empty mermaid block`));
    return result;
  }
  if (lines.length > MAX_MERMAID_LINES) {
    issues.push(issue("error", "README.md", 0, `section ${n} mermaid block is longer than ${MAX_MERMAID_LINES} lines (${lines.length})`));
  }
  const init = lines[0];
  if (!init.startsWith("%%{init:")) {
    issues.push(issue("error", "README.md", 0, `section ${n} mermaid block must start with the shared %%{init}%% line`));
  } else {
    if (!/['"]?theme['"]?\s*:\s*['"]base['"]/i.test(init)) issues.push(issue("error", "README.md", 0, `section ${n} init must set theme to base`));
    if (!/['"]?fontSize['"]?\s*:\s*['"]16px['"]/i.test(init)) issues.push(issue("error", "README.md", 0, `section ${n} init must set fontSize to 16px`));
    if (!/fontFamily/i.test(init)) issues.push(issue("error", "README.md", 0, `section ${n} init must set fontFamily`));
  }
  const diagramLines = lines.filter((line) => /^flowchart\b/.test(line));
  if (diagramLines.length === 0) {
    issues.push(issue("error", "README.md", 0, `section ${n} must use a flowchart diagram`));
  } else if (diagramLines.length > 1) {
    issues.push(issue("error", "README.md", 0, `section ${n} has more than one flowchart declaration`));
  } else if (!/^flowchart\s+(LR|RL|TD|TB)\s*$/.test(diagramLines[0])) {
    issues.push(issue("error", "README.md", 0, `section ${n} flowchart needs a direction: LR, RL, TD, or TB`));
  } else {
    result.direction = diagramLines[0].split(/\s+/)[1];
    if (type === "layers" && result.direction === "LR") {
      issues.push(issue("warning", "README.md", 0, `section ${n} is a layers map; use TB or TD`));
    }
  }

  for (const line of lines) {
    const title = line.match(/^accTitle:\s*(.+)$/);
    if (title) result.accTitle = title[1].trim();
    const desc = line.match(/^accDescr:\s*(.+)$/);
    if (desc) result.accDescr = desc[1].trim();
  }
  if (!result.accTitle) issues.push(issue("error", "README.md", 0, `section ${n} mermaid block is missing accTitle`));
  if (!result.accDescr) issues.push(issue("error", "README.md", 0, `section ${n} mermaid block is missing accDescr`));
  if (result.accDescr.length > 200) issues.push(issue("warning", "README.md", 0, `section ${n} accDescr is longer than 200 characters`));

  const cardIndexes = lines
    .map((line, index) => (line === CARD_SUBGRAPH ? index : -1))
    .filter((index) => index !== -1);
  if (cardIndexes.length === 0) {
    issues.push(issue("error", "README.md", 0, `section ${n} must wrap the map in ${CARD_SUBGRAPH}`));
  } else if (cardIndexes.length > 1) {
    issues.push(issue("error", "README.md", 0, `section ${n} has more than one outer CARD subgraph`));
  } else {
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
      issues.push(issue("error", "README.md", 0, `section ${n} outer CARD subgraph has no matching end`));
    } else {
      if (result.direction && lines[cardStart + 1] !== `direction ${result.direction}`) {
        issues.push(issue("error", "README.md", 0, `section ${n} CARD direction must be: direction ${result.direction}`));
      }
      for (let i = 0; i < lines.length; i++) {
        if (i === cardStart || i === cardEnd) continue;
        if ((i < cardStart || i > cardEnd) && (parseNode(lines[i]) || parseEdge(lines[i]))) {
          issues.push(issue("error", "README.md", 0, `section ${n} has a node or edge outside the outer CARD subgraph`));
        }
      }
    }
  }
  const cardStyles = lines.filter((line) => line.startsWith("style CARD "));
  if (cardStyles.length !== 1) {
    issues.push(issue("error", "README.md", 0, `section ${n} must have exactly one ${CARD_STYLE}`));
  } else if (cardStyles[0] !== CARD_STYLE) {
    issues.push(issue("error", "README.md", 0, `section ${n} CARD style must be: ${CARD_STYLE}`));
  }
  const linkStyles = lines.filter((line) => line.startsWith("linkStyle "));
  if (linkStyles.length !== 1) {
    issues.push(issue("error", "README.md", 0, `section ${n} must end with exactly one ${EDGE_LINK_STYLE}`));
  } else if (linkStyles[0] !== EDGE_LINK_STYLE) {
    issues.push(issue("error", "README.md", 0, `section ${n} linkStyle must be: ${EDGE_LINK_STYLE}`));
  } else if (lines[lines.length - 1] !== EDGE_LINK_STYLE) {
    issues.push(issue("error", "README.md", 0, `section ${n} linkStyle must be the last Mermaid line`));
  }

  for (const line of lines) {
    if (/^\s*click\b/i.test(line)) issues.push(issue("error", "README.md", 0, `section ${n} must not use Mermaid click directives`));
    if (/https?:\/\//i.test(line) || /javascript:/i.test(line) || /\bhref\s*=/i.test(line)) {
      issues.push(issue("error", "README.md", 0, `section ${n} must not use external URLs or href`));
    }
    if (/<script|<iframe/i.test(line)) issues.push(issue("error", "README.md", 0, `section ${n} must not use script or iframe tags`));
    const withoutBreaks = line.replace(/<br\s*\/?>/gi, "");
    if (/</.test(withoutBreaks)) issues.push(issue("error", "README.md", 0, `section ${n} allows only <br/> as HTML`));
    if (line.includes("&")) issues.push(issue("error", "README.md", 0, `section ${n} must not use raw & in a Mermaid line`));
    for (const hex of line.match(/#[0-9A-Fa-f]{6}/g) || []) {
      if (!ALLOWED_HEX.has(hex.toUpperCase())) {
        issues.push(issue("error", "README.md", 0, `section ${n} uses a color outside the palette: ${hex}`));
      }
    }
  }

  for (const line of lines) {
    if (!line.startsWith("classDef ")) continue;
    const def = parseClassDef(line);
    if (!def) {
      issues.push(issue("error", "README.md", 0, `section ${n} has a malformed classDef`));
      continue;
    }
    if (result.classDefs.has(def.name)) issues.push(issue("error", "README.md", 0, `section ${n} has a duplicate classDef: ${def.name}`));
    result.classDefs.set(def.name, def.props);
  }
  for (const name of CLASS_NAMES) {
    if (!result.classDefs.has(name)) {
      issues.push(issue("error", "README.md", 0, `section ${n} is missing classDef ${name}`));
      continue;
    }
    compareClassDef(name, result.classDefs.get(name), n, issues);
  }
  for (const name of result.classDefs.keys()) {
    if (!CLASS_STYLES[name]) issues.push(issue("error", "README.md", 0, `section ${n} has an unknown classDef: ${name}`));
  }

  for (const line of lines) {
    if (isSkippableMermaidLine(line)) continue;
    const edge = parseEdge(line);
    if (edge) {
      result.edges.push(edge);
      continue;
    }
    if (/-->|-\.->|==>/.test(line)) {
      issues.push(issue("error", "README.md", 0, `section ${n} edge must be one edge per line, with a label: ${line}`));
      continue;
    }
    const node = parseNode(line);
    if (node) {
      if (result.nodes.has(node.id)) issues.push(issue("error", "README.md", 0, `section ${n} has a duplicate node id: ${node.id}`));
      result.nodes.add(node.id);
      result.nodeClasses.set(node.id, node.cls);
      result.nodeLabels.set(node.id, node.label);
      result.nodeShapes.set(node.id, node.shape);
      result.labels.push(node.label);
      for (const ref of mermaidCodeRefs(node.label)) result.codeRefs.push(ref);
      if (!node.cls) {
        issues.push(issue("error", "README.md", 0, `section ${n} node ${node.id} needs :::class`));
      } else if (!CLASS_STYLES[node.cls]) {
        issues.push(issue("error", "README.md", 0, `section ${n} node ${node.id} uses unknown class ${node.cls}`));
      }
      continue;
    }
    issues.push(issue("warning", "README.md", 0, `section ${n} has an unrecognized Mermaid line: ${line}`));
  }

  for (const edge of result.edges) {
    if (!edge.label) issues.push(issue("error", "README.md", 0, `section ${n} edge ${edge.from} to ${edge.to} needs a label`));
    if (!result.nodes.has(edge.from)) issues.push(issue("error", "README.md", 0, `section ${n} edge starts at undefined node ${edge.from}`));
    if (!result.nodes.has(edge.to)) issues.push(issue("error", "README.md", 0, `section ${n} edge ends at undefined node ${edge.to}`));
  }
  if (result.nodes.size === 0) issues.push(issue("error", "README.md", 0, `section ${n} has no nodes`));
  if (result.edges.length === 0) issues.push(issue("error", "README.md", 0, `section ${n} has no edges`));
  if (![...result.nodeClasses.values()].includes("accent")) {
    issues.push(issue("error", "README.md", 0, `section ${n} needs at least one accent node`));
  }
  checkLayout(lines, result, n, issues);
  return result;
}

function checkLayout(lines, result, n, issues) {
  if (!result.direction) return;
  for (const subgraph of parseSubgraphs(lines, result.direction)) {
    if (subgraph.id === "CARD" || subgraph.nodeCount < 3) continue;
    if (subgraph.end === -1) {
      issues.push(issue("error", "README.md", 0, `section ${n} subgraph ${subgraph.id} has no matching end`));
      continue;
    }
    const crossing = countCrossingEdges(subgraph, result.edges);
    if (crossing > 0) {
      issues.push(
        issue(
          "warning",
          "README.md",
          0,
          `section ${n} subgraph ${subgraph.id} has ${subgraph.nodeCount} nodes and ${crossing} edge(s) crossing its boundary; Mermaid may ignore a subgraph direction with cross-boundary edges, so verify the render. Collapse the boundary, move the parts to a zoom map, or choose the outer direction from the whole map.`,
        ),
      );
      continue;
    }
    const parentDirection = subgraph.parent ? subgraph.parent.effectiveDirection : result.direction;
    if (!parentDirection) continue;
    if (axis(subgraph.effectiveDirection) === axis(parentDirection)) {
      issues.push(
        issue(
          "warning",
          "README.md",
          0,
          `section ${n} subgraph ${subgraph.id} has ${subgraph.nodeCount} nodes and repeats its parent direction ${parentDirection}; use ${perpendicular(parentDirection)} to keep the map compact`,
        ),
      );
    }
  }
  const { depth, widest, cyclic } = estimateRanks(result.nodes, result.edges);
  if (depth > 6) {
    issues.push(issue("warning", "README.md", 0, `section ${n} has ${depth} ranks along the main axis; the limit is 6. Split the map or change the outer direction.`));
  }
  if (!cyclic && widest > 4) {
    issues.push(issue("warning", "README.md", 0, `section ${n} has ${widest} nodes side by side in one rank; the limit is 4. Group siblings, split the map, or change the outer direction.`));
  }
  for (const [id, label] of result.nodeLabels) {
    const shape = result.nodeShapes.get(id);
    const limit = shape === "diamond" ? MAX_DECISION_WIDTH : MAX_LABEL_WIDTH;
    let widest = 0;
    for (const part of label.split(/<br\s*\/?>/i)) {
      widest = Math.max(widest, displayWidth(part.trim()));
    }
    if (widest > limit) {
      issues.push(
        issue(
          "warning",
          "README.md",
          0,
          `section ${n} node ${id} has a label line ${widest} units wide; the ${shape === "diamond" ? "decision" : "node"} limit is ${limit}. Shorten the file name or move the detail to the Code entry.`,
        ),
      );
    }
    if (shape === "diamond" && mermaidCodeRefs(label).length > 0) {
      issues.push(
        issue(
          "warning",
          "README.md",
          0,
          `section ${n} decision node ${id} carries a code reference; a diamond grows with its text, so move the reference to the step node before the decision or to the Code entry.`,
        ),
      );
    }
  }
}

function parseSubgraphs(lines, outerDirection) {
  const subgraphs = [];
  const stack = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith("subgraph ")) {
      const id = line.match(/^subgraph\s+([A-Za-z][\w-]*)/)?.[1] || "";
      const parent = stack[stack.length - 1] || null;
      const entry = { id, start: i, end: -1, direction: "", parent, effectiveDirection: "", nodeCount: 0, nodes: new Set() };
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
    const node = parseNode(line);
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

function isSkippableMermaidLine(line) {
  return (
    line.startsWith("%%") ||
    line.startsWith("flowchart ") ||
    line.startsWith("subgraph ") ||
    line === "end" ||
    line.startsWith("direction ") ||
    line.startsWith("style ") ||
    line.startsWith("linkStyle ") ||
    line.startsWith("class ") ||
    line.startsWith("classDef ") ||
    line.startsWith("accTitle:") ||
    line.startsWith("accDescr:")
  );
}

function parseNode(line) {
  const clean = line.replace(/;\s*$/, "").trim();
  const match = clean.match(/^([A-Za-z][\w-]*)\s*([\[\(\{]+)\s*"([^"]*)"\s*[\]\)\}]+\s*(?::::\s*([A-Za-z][\w-]*))?\s*$/);
  if (!match) return null;
  return { id: match[1], label: match[3], cls: match[4] || "", shape: nodeShape(match[2]) };
}

function nodeShape(open) {
  if (open === "{") return "diamond";
  if (open === "((") return "circle";
  if (open === "([") return "stadium";
  if (open === "[(") return "cylinder";
  return "rect";
}

function displayWidth(text) {
  let width = 0;
  for (const char of text) {
    width += isWideChar(char.codePointAt(0)) ? 2 : 1;
  }
  return width;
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

function parseEdge(line) {
  const clean = line.replace(/;\s*$/, "").trim();
  const match = clean.match(/^([A-Za-z][\w-]*)\s*(-->|-\.->|==>)\s*\|([^|]*)\|\s*([A-Za-z][\w-]*)\s*$/);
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
  const match = clean.match(/^classDef\s+([A-Za-z][\w-]*)\s+(.+)$/);
  if (!match) return null;
  const props = {};
  for (const part of match[2].split(",")) {
    const index = part.indexOf(":");
    if (index === -1) continue;
    props[part.slice(0, index).trim()] = part.slice(index + 1).trim();
  }
  return { name: match[1], props };
}

function compareClassDef(name, props, n, issues) {
  const expected = CLASS_STYLES[name];
  const actual = {
    fill: (props.fill || "").toUpperCase(),
    stroke: (props.stroke || "").toUpperCase(),
    width: props["stroke-width"] || "",
    dash: (props["stroke-dasharray"] || "").replace(/\s+/g, " ").trim(),
    color: (props.color || "").toUpperCase(),
  };
  if (actual.fill !== expected.fill) issues.push(issue("error", "README.md", 0, `section ${n} classDef ${name} fill must be ${expected.fill}`));
  if (actual.stroke !== expected.stroke) issues.push(issue("error", "README.md", 0, `section ${n} classDef ${name} stroke must be ${expected.stroke}`));
  if (actual.width !== expected.width) issues.push(issue("error", "README.md", 0, `section ${n} classDef ${name} stroke-width must be ${expected.width}`));
  if (actual.dash !== expected.dash) issues.push(issue("error", "README.md", 0, `section ${n} classDef ${name} stroke-dasharray must be ${expected.dash || "empty"}`));
  if (actual.color !== expected.color) issues.push(issue("error", "README.md", 0, `section ${n} classDef ${name} color must be ${expected.color}`));
}

function mermaidCodeRefs(label) {
  const refs = [];
  const re = /(?<![A-Za-z0-9_./-])([A-Za-z0-9_.-][A-Za-z0-9_./-]*):(\d+)(?:-(\d+))?/g;
  let match;
  while ((match = re.exec(label))) {
    const path = match[1];
    if (!/[./]/.test(path)) continue;
    if (/^(https?|ftp)$/i.test(path)) continue;
    refs.push({ path, start: Number(match[2]), end: Number(match[3] ?? match[2]) });
  }
  return refs;
}

function checkTypeMix(info, issues) {
  const types = new Set(info.maps.map((map) => map.type));
  if (info.maps.length >= 4 && types.size < 3) {
    issues.push(issue("warning", "atlas", 0, `only ${types.size} diagram type(s) across ${info.maps.length} maps; mix at least 3`));
  }
}

const repoTreeCache = new Map();

function checkRepoRanges(repo, ranges) {
  const issues = [];
  try {
    execFileSync("git", ["-C", repo, "rev-parse", "--is-inside-work-tree"], { stdio: "ignore" });
  } catch {
    return [issue("warning", "atlas", 0, `repo is not a git work tree: ${repo}`)];
  }
  const seen = new Set();
  for (const item of ranges) {
    const key = `${item.sha}:${item.path}:${item.start}-${item.end}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (item.path.includes("..") || item.path.includes("*") || item.path.startsWith("/")) continue;
    if (item.start < 1 || item.start > item.end) {
      issues.push(issue("error", item.file, item.line, `invalid line range: ${item.path}:${item.start}-${item.end}`));
      continue;
    }
    let path = item.path;
    if (item.display) {
      const matches = repoTree(repo, item.sha).filter((file) => file === path || file.endsWith(`/${path}`));
      if (matches.length === 1) {
        path = matches[0];
      } else if (matches.length > 1) {
        issues.push(issue("warning", item.file, item.line, `display name ${path} matches ${matches.length} files at ${item.sha}; use a longer suffix or the full path in Code entry`));
        continue;
      } else {
        issues.push(issue("warning", item.file, item.line, `display name ${path} does not match a file at ${item.sha}; the Code entry must carry the full path`));
        continue;
      }
    }
    try {
      execFileSync("git", ["-C", repo, "cat-file", "-e", `${item.sha}:${path}`], { stdio: "ignore" });
    } catch {
      issues.push(issue(item.strict ? "error" : "warning", item.file, item.line, `path not found at ${item.sha}: ${path}`));
      continue;
    }
    try {
      const content = execFileSync("git", ["-C", repo, "show", `${item.sha}:${path}`], {
        encoding: "utf8",
        maxBuffer: 10 * 1024 * 1024,
      });
      const lineCount = content.split(/\r?\n/).length - (content.endsWith("\n") ? 1 : 0);
      if (item.end > lineCount) {
        issues.push(issue("error", item.file, item.line, `line range ${item.start}-${item.end} is outside ${path} at ${item.sha} (${lineCount} lines)`));
      }
    } catch {
      // Directory or binary; the path exists at the commit, so leave it.
    }
  }
  return issues;
}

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

function normalizeText(text) {
  return text.replace(/\s+/g, " ").trim().replace(/[?.!。？！]+$/g, "").toLowerCase();
}

function lineToken(text) {
  const match = text.match(/`([^`\s]+):(\d+)(?:-(\d+))?`/);
  if (!match) return null;
  return {
    path: match[1],
    start: Number(match[2]),
    end: Number(match[3] ?? match[2]),
  };
}

function sectionBody(text, heading) {
  const start = text.indexOf(heading);
  if (start === -1) return "";
  const rest = text.slice(start + heading.length);
  const next = rest.search(/\n##\s+/);
  return next === -1 ? rest : rest.slice(0, next);
}

function runSelfTest() {
  const base = makeBaseAtlas();
  let passed = 0;
  let failed = 0;

  const check = (name, atlas, expect) => {
    const issues = checkAtlas(atlas).issues;
    const ok = expect(issues);
    if (ok) {
      passed++;
      console.log(`ok ${name}`);
    } else {
      failed++;
      console.log(`FAIL ${name}`);
      for (const item of issues) console.log(`  ${item.level} ${item.file} ${item.message}`);
    }
  };

  const hasError = (issues, needle) => issues.some((item) => item.level === "error" && item.message.toLowerCase().includes(needle.toLowerCase()));
  const hasWarning = (issues, needle) => issues.some((item) => item.level === "warning" && item.message.toLowerCase().includes(needle.toLowerCase()));
  const withReadme = (fn) => ({ ...base, readme: fn(base.readme) });
  const withFiles = (files) => ({ ...base, files });
  const withMermaid = (index, fn) => {
    let current = 0;
    const readme = base.readme.replace(/```mermaid\r?\n([\s\S]*?)```/g, (all, block) => {
      current++;
      return current === index ? "```mermaid\n" + fn(block) + "```" : all;
    });
    return { ...base, readme };
  };
  const replaceInMermaid = (index, find, replace) => withMermaid(index, (block) => block.replace(find, replace));
  const removeInMermaid = (index, find) => withMermaid(index, (block) => block.replace(find, ""));

  check("valid atlas", base, (issues) => !issues.some((item) => item.level === "error"));
  const zh = makeChineseAtlas();
  check("chinese atlas", zh, (issues) => !issues.some((item) => item.level === "error"));
  check("mixed language", { ...zh, readme: zh.readme.replace("## 地图索引", "## Map index") }, (issues) => hasError(issues, "one language"));
  check("missing map anchor", withReadme((readme) => readme.replace('<a id="2"></a>\n', "")), (issues) => hasError(issues, 'missing <a id="2">'));
  check("missing not-covered anchor", withReadme((readme) => readme.replace('<a id="not-covered"></a>\n', "")), (issues) => hasError(issues, 'missing <a id="not-covered">'));
  check("english type in chinese atlas", { ...zh, readme: zh.readme.replace("**类型:** 系统上下文", "**类型:** system-context") }, (issues) => hasError(issues, "invalid type"));
  check("chinese type in map index", { ...zh, readme: zh.readme.replace("| L0 | 系统上下文 |", "| L0 | system-context |") }, (issues) => hasError(issues, "invalid type"));
  check("missing readme", { ...base, readme: "" }, (issues) => hasError(issues, "missing"));
  check("extra file", withFiles([...base.files, "01.svg"]), (issues) => hasError(issues, "unexpected file"));
  check("missing level", withReadme((readme) => readme.replace("**Level:** L1 · **Type:** skeleton", "**Type:** skeleton")), (issues) => hasError(issues, "missing **Level:**"));
  check("invalid level", withReadme((readme) => readme.replace("**Level:** L1", "**Level:** L9")), (issues) => hasError(issues, "invalid level"));
  check("invalid type", withReadme((readme) => readme.replace("**Type:** skeleton", "**Type:** box")), (issues) => hasError(issues, "invalid type"));
  check("empty mermaid", withMermaid(2, () => ""), (issues) => hasError(issues, "empty mermaid"));
  check("wrong diagram type", replaceInMermaid(2, "flowchart LR", "sequenceDiagram"), (issues) => hasError(issues, "flowchart"));
  check("missing accTitle", removeInMermaid(2, "  accTitle: How does work move?\n"), (issues) => hasError(issues, "acctitle"));
  check("accTitle mismatch", replaceInMermaid(2, "accTitle: How does work move?", "accTitle: Another question"), (issues) => hasError(issues, "acctitle does not match"));
  check("missing accDescr", removeInMermaid(2, "  accDescr: Work moves from the input through the app to the output.\n"), (issues) => hasError(issues, "accdescr"));
  check("missing classDef", removeInMermaid(2, "  classDef accent fill:#C7D2FE,stroke:#3730A3,stroke-width:2px,color:#1A1A1A\n"), (issues) => hasError(issues, "missing classdef accent"));
  check("unknown class color", replaceInMermaid(2, "#C7D2FE", "#123456"), (issues) => hasError(issues, "outside the palette"));
  check("unknown node class", replaceInMermaid(2, ":::context", ":::ghost"), (issues) => hasError(issues, "unknown class ghost"));
  check("no accent", withMermaid(2, (block) => block.replaceAll(":::accent", ":::context")), (issues) => hasError(issues, "at least one accent"));
  check("too many nodes", withMermaid(2, (block) => block + "\n  X1[\"x\"]:::context\n  X2[\"x\"]:::context\n  X3[\"x\"]:::context\n  X4[\"x\"]:::context\n  X5[\"x\"]:::context"), (issues) => hasError(issues, "expects 6 to 8"));
  check("too few nodes", withMermaid(3, (block) => block.replace("  MISS[\"Missing fields<br/>src/check.ts:42-43\"]:::boundary\n", "").replace("  OK -->|\"4. check fields\"| MISS\n", "")), (issues) => hasError(issues, "expects 5 to 9"));
  check("short flow", withMermaid(2, (block) => block.replace("src/check.ts:30-40", "check").replace("src/check.ts:40", "error").replace("src/output.ts:30-40", "output").replace("src/output.ts:40", "ok")), (issues) => hasError(issues, "3 to 6 distinct"));
  check("L0 code ref", replaceInMermaid(1, 'S["System<br/>owns the boundary"]', 'S["System<br/>src/index.ts:1-5"]'), (issues) => hasError(issues, "must not carry"));
  check("unlabeled edge", replaceInMermaid(2, 'IN ==>|"1. start"| APP', "IN ==> APP"), (issues) => hasError(issues, "edge must be"));
  check("undefined edge", replaceInMermaid(2, 'IN ==>|"1. start"| APP', 'IN ==>|"1. start"| GHOST'), (issues) => hasError(issues, "undefined node ghost"));
  check("click directive", withMermaid(2, (block) => block.replace("flowchart LR", "flowchart LR\n  click APP callback")), (issues) => hasError(issues, "click"));
  check("external URL", replaceInMermaid(2, 'APP["App<br/>src/app.ts:10-20"]', 'APP["https://example.com"]'), (issues) => hasError(issues, "external urls"));
  check("missing code entry", withReadme((readme) => readme.replace("**Code entry:** `src/app.ts:10-20` (`run`) @ `abc1234`\n", "")), (issues) => hasError(issues, "missing **Code entry:**"));
  check("missing code entry line", withReadme((readme) => readme.replace("**Code entry:** `src/app.ts:10-20`", "**Code entry:** `src/app.ts`")), (issues) => hasError(issues, "code entry needs a line"));
  check("missing code entry sha", withReadme((readme) => readme.replace("**Code entry:** `src/app.ts:10-20` (`run`) @ `abc1234`", "**Code entry:** `src/app.ts:10-20` (`run`)")), (issues) => hasError(issues, "needs a commit sha"));
  check("missing next", withReadme((readme) => readme.replace("**Next:** [2. How does work move?](#2)\n", "")), (issues) => hasError(issues, "missing **Next:**"));
  check("missing takeaway", withReadme((readme) => readme.replace("**Takeaway:** Work moves through the app.\n", "")), (issues) => hasError(issues, "missing **Takeaway:**"));
  check("too many look for", withReadme((readme) => readme.replace("1. `App` is the spine.", "1. `App` is the spine.\n2. `IN` is the input.\n3. `OUT` is the output.\n4. `CHECK` is the check.")), (issues) => hasError(issues, "maximum is 3"));
  check("placeholder", withReadme((readme) => readme.replace("One sentence.", "One sentence. TODO")), (issues) => hasError(issues, "placeholder"));
  check("em-dash", withReadme((readme) => readme.replace("One sentence.", "One sentence — here.")), (issues) => hasError(issues, "em-dash"));
  check("missing commit", withReadme((readme) => readme.replace("**Commit:** `abc1234` · ", "")), (issues) => hasError(issues, "missing **Commit:**"));
  check("bad commit", withReadme((readme) => readme.replace("**Commit:** `abc1234`", "**Commit:** `abc`")), (issues) => hasError(issues, "missing **Commit:**"));
  check("image link", withReadme((readme) => readme.replace("## How to read this atlas", "![map](01.svg)\n\n## How to read this atlas")), (issues) => hasError(issues, "image links"));
  check("index question mismatch", withReadme((readme) => readme.replace("| 2 | How does work move? |", "| 2 | Another question? |")), (issues) => hasError(issues, "heading does not match"));
  check("unknown style color", replaceInMermaid(1, "style SYS fill:#FFFFFF,stroke:#B91C1C", "style SYS fill:#123456,stroke:#B91C1C"), (issues) => hasError(issues, "outside the palette"));
  check("node without class", replaceInMermaid(1, 'C(("Actor")):::context', 'C(("Actor"))'), (issues) => hasError(issues, "needs :::class"));
  check("too few maps", withReadme((readme) => {
    let out = readme.replace("| 3 | What does the check reject? | L2 | sequence | `src/check.ts:30-40` (`check`) |\n", "");
    out = out.replace(/## 3\. What does the check reject\?[\s\S]*?(?=## Not covered)/, "");
    return out;
  }), (issues) => hasError(issues, "expected 3 to 8"));
  check("missing card", removeInMermaid(2, `  ${CARD_SUBGRAPH}\n`), (issues) => hasError(issues, "wrap the map"));
  check("missing card direction", removeInMermaid(2, "  direction LR\n"), (issues) => hasError(issues, "card direction"));
  check("wrong card direction", replaceInMermaid(2, "  direction LR", "  direction TD"), (issues) => hasError(issues, "card direction"));
  check("crossing subgraph", withMermaid(1, (block) =>
    block
      .replace('    S["System<br/>owns the boundary"]:::accent', '    S["System<br/>owns the boundary"]:::accent\n    EXTRA["Extra<br/>inside"]:::context')
      .replace('    S -->|"reads"| D', '    S -->|"reads"| D\n    S -->|"extra"| EXTRA')
  ), (issues) => hasWarning(issues, "crossing its boundary"));
  check("parallel subgraph", withMermaid(3, (block) =>
    block.replace('  CI -->|"1. parse"| YAML', '  CI -->|"1. parse"| YAML\n  subgraph CLUSTER["Cluster"]\n    direction TD\n    K1["K1"]:::context\n    K2["K2"]:::context\n    K3["K3"]:::context\n    K1 -->|"a"| K2\n    K2 -->|"b"| K3\n  end')
  ), (issues) => hasWarning(issues, "repeats its parent direction"));
  check("too many ranks", withMermaid(3, (block) =>
    block.replace('  CI -->|"1. parse"| YAML', '  CI -->|"1. parse"| YAML\n  X1["X1"]:::context\n  X2["X2"]:::context\n  X3["X3"]:::context\n  MISS -->|"6. x"| X1\n  X1 -->|"7. x"| X2\n  X2 -->|"8. x"| X3')
  ), (issues) => hasWarning(issues, "ranks along the main axis"));
  check("wide rank", withMermaid(3, (block) =>
    block.replace('  CI -->|"1. parse"| YAML', '  CI -->|"1. parse"| YAML\n  W1["W1"]:::context\n  W2["W2"]:::context\n  W3["W3"]:::context\n  W4["W4"]:::context\n  CI -->|"w1"| W1\n  CI -->|"w2"| W2\n  CI -->|"w3"| W3\n  CI -->|"w4"| W4')
  ), (issues) => hasWarning(issues, "nodes side by side"));
  check("cyclic rank estimate", withMermaid(3, (block) =>
    block.replace('  OK -->|"4. check fields"| MISS', '  OK -->|"4. check fields"| MISS\n  MISS -.->|"retry"| CI')
  ), (issues) => !hasWarning(issues, "nodes side by side"));
  check("wide label", withMermaid(2, (block) =>
    block.replace('APP["App<br/>src/app.ts:10-20"]:::accent', 'APP["App<br/>EditorCommon/Operations/ShowTimelineConfigOperation.ts:304-313"]:::accent')
  ), (issues) => hasWarning(issues, "units wide"));
  check("decision code ref", withMermaid(3, (block) =>
    block.replace('YAML["YAML<br/>src/check.ts:35-40"]:::accent', 'YAML{"YAML ok?<br/>src/check.ts:35-40"}:::accent')
  ), (issues) => hasWarning(issues, "decision node"));
  check("wide decision label", withMermaid(3, (block) =>
    block.replace('YAML["YAML<br/>src/check.ts:35-40"]:::accent', 'YAML{"process role + isWriteAllowed?"}:::accent')
  ), (issues) => hasWarning(issues, "decision limit"));
  check("missing linkStyle", removeInMermaid(2, `  ${EDGE_LINK_STYLE}\n`), (issues) => hasError(issues, "exactly one"));
  check("node outside card", withMermaid(2, (block) => block + '\n  OUTSIDE["x"]:::context'), (issues) => hasError(issues, "outside the outer card"));
  check("wrong card style", replaceInMermaid(2, CARD_STYLE, "style CARD fill:#FFFFFF,stroke:#123456,stroke-width:1px"), (issues) => hasError(issues, "card style"));
  check("linkStyle not last", withMermaid(2, (block) => block + "\n  %% trailing"), (issues) => hasError(issues, "last mermaid line"));

  console.log(`\nself-test: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exitCode = 1;
}

function makeChineseAtlas() {
  const atlas = makeBaseAtlas();
  const replacements = [
    ["# Test code atlas", "# 测试代码图谱"],
    ["One sentence.", "一句中文说明。"],
    ["**Scope:** test · **Commit:** `abc1234` · **Audience:** reader · **Maps:** 3", "**范围:** 测试 · **提交:** `abc1234` · **读者:** 读者 · **地图数:** 3"],
    ["## How to read this atlas", "## 如何阅读这张图谱"],
    ["1. Read the diagram before the text.", "1. 先读图，再读文字。"],
    ["## Map index", "## 地图索引"],
    ["| # | Question | Level | Type | Code entry |", "| # | 问题 | 层级 | 类型 | 代码入口 |"],
    ["**Level:**", "**层级:**"],
    ["**Type:**", "**类型:**"],
    ["**Takeaway:**", "**结论:**"],
    ["**Look for:**", "**看图要点:**"],
    ["**Code entry:**", "**代码入口:**"],
    ["**Next:**", "**下一张:**"],
    ["It is a test system.", "这是一个测试系统。"],
    ["Work moves through the app.", "工作从输入经过应用走到输出。"],
    ["It rejects bad YAML and missing fields.", "它拒绝坏 YAML 和缺失字段。"],
    ["`System` shows the boundary.", "`System` 展示边界。"],
    ["`App` is the spine.", "`App` 是主路径。"],
    ["`YAML` is the parsing step.", "`YAML` 是解析步骤。"],
    ["[Not covered](#not-covered)", "[未覆盖](#not-covered)"],
    ["## Not covered", "## 未覆盖"],
    ["- Tests: `src/test.ts:1-10`.", "- 测试：`src/test.ts:1-10`。"],
    ["- Deployment: `deploy/`.", "- 部署：`deploy/`。"],
    ["- Third-party internals: `src/ext.ts:9-12`.", "- 第三方内部实现：`src/ext.ts:9-12`。"],
  ];
  let readme = atlas.readme;
  for (const [from, to] of replacements) readme = readme.replaceAll(from, to);
  readme = readme
    .replace(/\bsystem-context\b/g, "系统上下文")
    .replace(/\bskeleton\b/g, "骨架")
    .replace(/\bsequence\b/g, "时序")
    .replace(/\bstate\b/g, "状态")
    .replace(/\blayers\b/g, "分层")
    .replace(/\bzoom\b/g, "放大");
  return { ...atlas, readme };
}

function makeBaseAtlas() {
  const init = "%%{init: {'theme':'base','themeVariables':{'fontFamily':'Segoe UI, Microsoft YaHei, PingFang SC, Noto Sans CJK SC, sans-serif','fontSize':'16px','primaryColor':'#FFFFFF','primaryTextColor':'#1A1A1A','primaryBorderColor':'#4B5563','lineColor':'#374151','tertiaryColor':'#F9FAFB'}}}%%";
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
  const mermaid = (direction, title, desc, body) => [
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
    '  subgraph SYS["System"]',
    "    direction LR",
    '    S["System<br/>owns the boundary"]:::accent',
    '    D["Data<br/>stored locally"]:::data',
    "  end",
    '  E["External<br/>third party"]:::external',
    '  O["Output<br/>published result"]:::output',
    '  C -->|"uses"| S',
    '  S -->|"reads"| D',
    '  S -->|"calls"| E',
    '  S -->|"writes"| O',
    "  style SYS fill:#FFFFFF,stroke:#B91C1C,stroke-width:2px",
  ]);
  const l1 = mermaid("LR", "How does work move?", "Work moves from the input through the app to the output.", [
    '  IN["Input<br/>src/index.ts:1-5"]:::context',
    '  APP["App<br/>src/app.ts:10-20"]:::accent',
    '  OUT["Output<br/>src/output.ts:30-40"]:::output',
    '  CHECK["Check<br/>src/check.ts:30-40"]:::async',
    '  ERR["Error<br/>src/check.ts:40"]:::boundary',
    '  OK["OK<br/>src/output.ts:40"]:::output',
    '  IN ==>|"1. start"| APP',
    '  APP ==>|"2. run"| OUT',
    '  APP -->|"3. check"| CHECK',
    '  CHECK -->|"4. pass"| OK',
    '  CHECK -.->|"5. fail"| ERR',
  ]);
  const l2 = mermaid("TD", "What does the check reject?", "The check rejects bad YAML and missing fields.", [
    '  CI["CI<br/>src/check.ts:30-35"]:::context',
    '  YAML["YAML<br/>src/check.ts:35-40"]:::accent',
    '  OK["Pass<br/>src/check.ts:40"]:::output',
    '  BAD["Bad YAML<br/>src/check.ts:40-41"]:::boundary',
    '  MISS["Missing fields<br/>src/check.ts:42-43"]:::boundary',
    '  CI -->|"1. parse"| YAML',
    '  YAML -->|"2. ok"| OK',
    '  YAML -.->|"3. bad"| BAD',
    '  OK -->|"4. check fields"| MISS',
  ]);
  const readme = [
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
    "| # | Question | Level | Type | Code entry |",
    "| --- | --- | --- | --- | --- |",
    "| 1 | What is this system? | L0 | system-context | `src/index.ts:1-5` (`main`) |",
    "| 2 | How does work move? | L1 | skeleton | `src/app.ts:10-20` (`run`) |",
    "| 3 | What does the check reject? | L2 | sequence | `src/check.ts:30-40` (`check`) |",
    "",
    "<a id=\"1\"></a>",
    "## 1. What is this system?",
    "",
    "**Level:** L0 · **Type:** system-context",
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
    "**Code entry:** `src/index.ts:1-5` (`main`) @ `abc1234`",
    "",
    "**Next:** [2. How does work move?](#2)",
    "",
    "<a id=\"2\"></a>",
    "## 2. How does work move?",
    "",
    "**Level:** L1 · **Type:** skeleton",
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
    "**Code entry:** `src/app.ts:10-20` (`run`) @ `abc1234`",
    "",
    "**Next:** [3. What does the check reject?](#3)",
    "",
    "<a id=\"3\"></a>",
    "## 3. What does the check reject?",
    "",
    "**Level:** L2 · **Type:** sequence",
    "",
    "```mermaid",
    l2,
    "```",
    "",
    "**Takeaway:** It rejects bad YAML and missing fields.",
    "",
    "**Look for:**",
    "1. `YAML` is the parsing step.",
    "",
    "**Code entry:** `src/check.ts:30-40` (`check`) @ `abc1234`",
    "",
    "**Next:** [Not covered](#not-covered)",
    "",
    "<a id=\"not-covered\"></a>",
    "## Not covered",
    "",
    "- Tests: `src/test.ts:1-10`.",
    "- Deployment: `deploy/`.",
    "- Third-party internals: `src/ext.ts:9-12`.",
  ].join("\n");
  return { readme, files: ["README.md"] };
}

main();
