#!/usr/bin/env node
// Validate a code-atlas directory. Uses only Node built-ins.
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

const PALETTE = new Set([
  "#FFFFFF", "#F8FAFC", "#0F172A", "#334155", "#64748B", "#CBD5E1",
  "#4F46E5", "#EEF2FF", "#DC2626", "#FEF2F2", "#B45309", "#FFFBEB",
]);
const FONT_SIZES = new Set([11, 12, 14, 15, 26]);
const TYPES = new Set(["system-context", "skeleton", "sequence", "state", "layers", "zoom"]);
const LEVELS = new Set(["L0", "L1", "L2"]);
const KINDS = new Set(["code", "docs", "history"]);
const STATUSES = new Set(["verified", "docs-drift", "inferred"]);
const LEVEL_NODES = { L0: [5, 7], L1: [6, 8], L2: [5, 9] };

function issue(level, file, line, message) {
  return { level, file, line: line || 0, message };
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes("--self-test")) {
    runSelfTest();
    return;
  }
  const options = { repo: null, strictColors: false, minMaps: 3 };
  const positional = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--repo") options.repo = args[++i];
    else if (arg === "--strict-colors") options.strictColors = true;
    else if (arg === "--min-maps") options.minMaps = Number(args[++i]);
    else if (arg.startsWith("--")) fatal(`Unknown option: ${arg}`);
    else positional.push(arg);
  }
  if (positional.length !== 1) {
    fatal("Usage: node check-atlas.mjs <atlas-dir> [--repo <repo>] [--strict-colors] [--self-test]");
  }
  const dir = resolve(positional[0]);
  const issues = checkDirectory(dir, options);
  report(issues);
  process.exitCode = issues.some((i) => i.level === "error") ? 1 : 0;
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
  const errors = issues.filter((i) => i.level === "error").length;
  const warnings = issues.length - errors;
  console.log(`\n${errors} error(s), ${warnings} warning(s).`);
  if (errors === 0) console.log("Atlas checks passed.");
}

function checkDirectory(dir, options) {
  const issues = [];
  const files = readdirSync(dir).sort();
  const svgFiles = files.filter((f) => f.endsWith(".svg"));
  const allowed = new Set(["README.md", "sources.md", ...svgFiles]);
  for (const file of files) {
    if (!allowed.has(file) && !statSync(join(dir, file)).isDirectory()) {
      issues.push(issue("warning", file, 0, "unexpected file in the atlas"));
    }
  }
  const atlas = { svgs: {}, readme: "", sources: "" };
  try {
    atlas.readme = readFileSync(join(dir, "README.md"), "utf8");
  } catch {
    issues.push(issue("error", "README.md", 0, "missing"));
  }
  try {
    atlas.sources = readFileSync(join(dir, "sources.md"), "utf8");
  } catch {
    issues.push(issue("error", "sources.md", 0, "missing"));
  }
  for (const file of svgFiles) {
    atlas.svgs[file] = readFileSync(join(dir, file), "utf8");
  }
  const result = checkAtlas(atlas, options);
  issues.push(...result.issues);
  if (options.repo) {
    issues.push(...checkRepoEvidence(options.repo, result.sourceInfo.rows));
  }
  return issues;
}

function checkAtlas(atlas, options) {
  const issues = [];
  const svgFiles = Object.keys(atlas.svgs).sort();
  if (svgFiles.length < options.minMaps) {
    issues.push(issue("error", "atlas", 0, `expected at least ${options.minMaps} SVG maps, found ${svgFiles.length}`));
  }
  checkNumbering(svgFiles, issues);
  const sourceInfo = checkSources(atlas.sources, issues);
  const svgInfos = svgFiles.map((file) => checkSvg(atlas.svgs[file], file, sourceInfo.ids, options, issues));
  checkReadme(atlas.readme, svgInfos, issues);
  checkReferences(svgInfos, atlas.readme, sourceInfo, issues);
  return { issues, sourceInfo };
}

function checkNumbering(files, issues) {
  const numbers = [];
  for (const file of files) {
    const match = file.match(/^(\d{2})-([a-z0-9]+(?:-[a-z0-9]+)*)\.svg$/);
    if (!match) {
      issues.push(issue("error", file, 0, "expected NN-kebab-case.svg"));
      continue;
    }
    numbers.push(Number(match[1]));
  }
  numbers.sort((a, b) => a - b);
  for (let i = 0; i < numbers.length; i++) {
    if (numbers[i] !== i + 1) {
      issues.push(issue("error", "atlas", 0, `SVG numbering must start at 01 and be contiguous; saw ${numbers.join(", ")}`));
      break;
    }
  }
}

function checkSvg(text, file, sourceIds, options, issues) {
  const info = { file, level: "", type: "", question: "", nodes: 0, callouts: 0, sources: [] };
  if (Buffer.byteLength(text, "utf8") > 80 * 1024) {
    issues.push(issue("error", file, 0, "SVG is larger than 80KB"));
  }
  if (text.split(/\r?\n/).length > 400) {
    issues.push(issue("error", file, 0, "SVG is longer than 400 lines"));
  }
  if (/[—–]/.test(text)) {
    issues.push(issue("error", file, 0, "em-dash or en-dash found"));
  }
  if (/\{\{|TODO|QUESTION|What question/.test(text)) {
    issues.push(issue("error", file, 0, "placeholder text found"));
  }

  const parsed = parseXml(text, file);
  issues.push(...parsed.errors);
  if (parsed.elements.length === 0) return info;

  const root = parsed.elements[0];
  if (root.name !== "svg") issues.push(issue("error", file, root.line, "root element must be <svg>"));
  const viewBox = (root.attrs.viewBox || "").trim().split(/\s+/).map(Number).join(" ");
  if (viewBox !== "0 0 1280 800") {
    issues.push(issue("error", file, root.line, `viewBox must be 0 0 1280 800, saw "${root.attrs.viewBox || ""}"`));
  }
  if ((root.attrs.role || "") !== "img") {
    issues.push(issue("error", file, root.line, 'root needs role="img"'));
  }
  const labelled = root.attrs["aria-labelledby"] || "";
  if (!labelled.includes("title") || !labelled.includes("desc")) {
    issues.push(issue("error", file, root.line, 'root needs aria-labelledby="title desc"'));
  }

  const title = findFirst(parsed.elements, "title");
  const desc = findFirst(parsed.elements, "desc");
  if (!title || !textContent(title).trim()) {
    issues.push(issue("error", file, root.line, "missing non-empty <title>"));
  }
  if (!desc || !textContent(desc).trim()) {
    issues.push(issue("error", file, root.line, "missing non-empty <desc>"));
  }

  info.question = (root.attrs["data-question"] || "").trim();
  info.level = (root.attrs["data-level"] || "").trim();
  info.type = (root.attrs["data-type"] || "").trim();
  info.sources = (root.attrs["data-sources"] || "").trim().split(/\s+/).filter(Boolean);
  if (!info.question) issues.push(issue("error", file, root.line, "missing data-question"));
  if (!LEVELS.has(info.level)) {
    issues.push(issue("error", file, root.line, `data-level must be L0, L1, or L2, saw "${info.level}"`));
  }
  if (!TYPES.has(info.type)) {
    issues.push(issue("error", file, root.line, `data-type must be one of ${[...TYPES].join(", ")}, saw "${info.type}"`));
  }
  if (info.sources.length === 0) {
    issues.push(issue("error", file, root.line, "missing data-sources"));
  }
  for (const id of info.sources) {
    if (!sourceIds.has(id)) {
      issues.push(issue("error", file, root.line, `source ${id} is not in sources.md`));
    }
  }
  if (title && info.question) {
    const question = normalizeText(info.question);
    const titleText = normalizeText(textContent(title));
    if (!titleText.includes(question) && !question.includes(titleText)) {
      issues.push(issue("warning", file, title.line, "data-question and <title> do not match"));
    }
  }

  const nodeElements = [];
  const calloutElements = [];
  walk(parsed.elements, (el) => {
    if (el.name === "script") issues.push(issue("error", file, el.line, "<script> is not allowed"));
    if (el.name === "foreignObject") issues.push(issue("error", file, el.line, "<foreignObject> is not allowed"));
    for (const attr of ["href", "xlink:href"]) {
      const value = el.attrs[attr];
      if (value && /^(https?:)?\/\//i.test(value)) {
        issues.push(issue("error", file, el.line, `external ${attr} is not allowed: ${value}`));
      }
    }
    if (hasAttr(el, "data-node")) nodeElements.push(el);
    if (hasAttr(el, "data-callout")) calloutElements.push(el);
  });
  info.nodes = nodeElements.length;
  info.callouts = calloutElements.length;

  if (nodeElements.length < 5 || nodeElements.length > 9) {
    issues.push(issue("error", file, 0, `data-node count must be 5 to 9, saw ${nodeElements.length}`));
  }
  if (LEVEL_NODES[info.level]) {
    const [min, max] = LEVEL_NODES[info.level];
    if (nodeElements.length < min || nodeElements.length > max) {
      issues.push(issue("error", file, 0, `${info.level} node count must be ${min} to ${max}, saw ${nodeElements.length}`));
    }
  }
  if (calloutElements.length > 3) {
    issues.push(issue("error", file, 0, `data-callout count must be 0 to 3, saw ${calloutElements.length}`));
  }
  const calloutIds = calloutElements.map((el) => (el.attrs["data-callout"] || "").trim());
  if (new Set(calloutIds).size !== calloutIds.length) {
    issues.push(issue("error", file, 0, "data-callout numbers must be unique"));
  }
  const orderedCallouts = calloutIds.map(Number).sort((a, b) => a - b);
  for (let i = 0; i < orderedCallouts.length; i++) {
    if (orderedCallouts[i] !== i + 1) {
      issues.push(issue("error", file, 0, "data-callout numbers must start at 1 and be contiguous"));
      break;
    }
  }

  const css = parseCss(text);
  const sizes = new Set();
  for (const props of Object.values(css)) {
    if (props["font-size"]) sizes.add(Number.parseFloat(props["font-size"]));
  }
  walk(parsed.elements, (el) => {
    if (el.attrs["font-size"]) sizes.add(Number.parseFloat(el.attrs["font-size"]));
    const style = el.attrs.style || "";
    const match = style.match(/font-size\s*:\s*([\d.]+)px/);
    if (match) sizes.add(Number.parseFloat(match[1]));
  });
  for (const size of sizes) {
    if (!Number.isFinite(size)) continue;
    if (size < 11) {
      issues.push(issue("error", file, 0, `font-size ${size} is below 11px`));
    } else if (!FONT_SIZES.has(size)) {
      issues.push(issue("error", file, 0, `font-size ${size} is not in the allowed ladder 11, 12, 14, 15, 26`));
    }
  }

  const colors = new Set();
  const colorRe = /(?:fill|stroke|color|stop-color|flood-color)\s*[:=]\s*"?\s*(#[0-9a-fA-F]{6})/g;
  let colorMatch;
  while ((colorMatch = colorRe.exec(text))) colors.add(colorMatch[1].toUpperCase());
  for (const color of colors) {
    if (!PALETTE.has(color)) {
      issues.push(issue(options.strictColors ? "error" : "warning", file, 0, `color ${color} is not in the palette`));
    }
  }

  const footerTexts = parsed.textNodes.filter((node) => /map\s+\d+\s*\/\s*\d+/i.test(node.text));
  if (!footerTexts.some((node) => /\b[0-9a-f]{7,40}\b/i.test(node.text))) {
    issues.push(issue("error", file, 0, "footer must contain a commit SHA"));
  }

  for (const group of nodeElements) {
    const rect = findFirst([group], "rect");
    if (!rect) continue;
    const x = num(rect.attrs.x);
    const y = num(rect.attrs.y);
    const width = num(rect.attrs.width);
    const height = num(rect.attrs.height);
    if ([x, y, width, height].some((value) => Number.isNaN(value))) continue;
    const texts = [];
    walk([group], (el) => {
      if (el.name === "text") texts.push(el);
    });
    for (const textEl of texts) {
      const content = textContent(textEl).replace(/\s+/g, " ").trim();
      if (!content) continue;
      const size = fontSizeOf(textEl, css) || 12;
      const textWidth = estimateWidth(content, size);
      if (textWidth > width - 24) {
        issues.push(issue("warning", file, textEl.line, `text may overflow node: "${content}"`));
      }
      const textX = num(textEl.attrs.x);
      if (!Number.isNaN(textX)) {
        const anchor = textEl.attrs["text-anchor"] || "start";
        const left = anchor === "middle" ? textX - textWidth / 2 : anchor === "end" ? textX - textWidth : textX;
        const right = left + textWidth;
        if (left < x + 6 || right > x + width - 6) {
          issues.push(issue("warning", file, textEl.line, `text may be clipped by node: "${content}"`));
        }
      }
      const textY = num(textEl.attrs.y);
      if (!Number.isNaN(textY) && (textY < y + 10 || textY > y + height - 6)) {
        issues.push(issue("warning", file, textEl.line, `text baseline is outside node: "${content}"`));
      }
    }
  }

  return info;
}

function checkReadme(text, svgInfos, issues) {
  const lineCount = text.split(/\r?\n/).length;
  if (lineCount > 250) issues.push(issue("error", "README.md", 0, `README is longer than 250 lines (${lineCount})`));
  for (const heading of ["## How to read this atlas", "## Map index", "## Not covered", "## Sources"]) {
    if (!text.includes(heading)) issues.push(issue("error", "README.md", 0, `missing section: ${heading}`));
  }
  if (!/sources\.md/.test(text)) issues.push(issue("error", "README.md", 0, "missing link to sources.md"));
  const notCovered = sectionBody(text, "## Not covered");
  if (!notCovered || !/^\s*-\s+/m.test(notCovered)) {
    issues.push(issue("error", "README.md", 0, "## Not covered must list at least one item"));
  }
  const mapIndex = sectionBody(text, "## Map index");
  for (const row of mapIndex.split(/\r?\n/)) {
    if (!/^\|\s*\d+\s*\|/.test(row)) continue;
    if (!lineToken(row)) {
      issues.push(issue("error", "README.md", 0, "Map index Code entry needs a line or line range, for example `path:12` or `path:12-34`"));
    }
  }

  const sections = [];
  const sectionRe = /^##\s+(\d+)\.\s+(.+)$/gm;
  let match;
  while ((match = sectionRe.exec(text))) {
    sections.push({ n: Number(match[1]), title: match[2].trim(), index: match.index });
  }
  for (let i = 0; i < sections.length; i++) {
    const section = sections[i];
    section.body = text.slice(section.index, i + 1 < sections.length ? sections[i + 1].index : text.length);
  }

  for (const info of svgInfos) {
    const n = Number(info.file.slice(0, 2));
    const section = sections.find((entry) => entry.n === n);
    if (!section) {
      issues.push(issue("error", "README.md", 0, `missing section for map ${n} (${info.file})`));
      continue;
    }
    if (!section.body.includes(info.file)) {
      issues.push(issue("error", "README.md", 0, `section ${n} does not reference ${info.file}`));
    }
    const labels = ["**Takeaway:**", "**Code entry:**", "**Next:**"];
    if (info.callouts > 0) labels.push("**Look for:**");
    for (const label of labels) {
      if (!section.body.includes(label)) {
        issues.push(issue("error", "README.md", 0, `section ${n} is missing ${label}`));
      }
    }
    const codeEntry = section.body.match(/\*\*Code entry:\*\*\s*([^\n]+)/);
    if (codeEntry && !lineToken(codeEntry[1])) {
      issues.push(issue("error", "README.md", 0, `section ${n} Code entry needs a line or line range, for example \`path:12\` or \`path:12-34\``));
    }
    const lookFor = section.body.match(/\*\*Look for:\*\*\s*([\s\S]*?)(?=\n\*\*|\n## |$)/);
    const lookForCount = lookFor ? (lookFor[1].match(/^\s*\d+\.\s+/gm) || []).length : 0;
    if (lookForCount !== info.callouts) {
      issues.push(issue("error", "README.md", 0, `section ${n} has ${lookForCount} Look for item(s) but ${info.callouts} callout(s)`));
    }
    const sectionIndex = sections.indexOf(section);
    if (sectionIndex === sections.length - 1) {
      if (!section.body.includes("#not-covered")) {
        issues.push(issue("error", "README.md", 0, `last section ${n} must point Next to #not-covered`));
      }
    } else if (!section.body.includes(`#${n + 1}`)) {
      issues.push(issue("warning", "README.md", 0, `section ${n} Next does not point to map ${n + 1}`));
    }
    if (info.question && normalizeText(section.title) !== normalizeText(info.question)) {
      issues.push(issue("warning", "README.md", 0, `section ${n} heading does not match the map question`));
    }
  }
}

function checkSources(text, issues) {
  const ids = new Set();
  const rows = [];
  if (!text) return { ids, rows };
  const lines = text.split(/\r?\n/);
  if (lines.length > 200) issues.push(issue("error", "sources.md", 0, `sources.md is longer than 200 lines (${lines.length})`));
  const header = lines.findIndex((line) => /^\|\s*ID\s*\|\s*Claim\s*\|\s*Evidence\s*\|\s*Kind\s*\|\s*Status\s*\|/i.test(line));
  if (header === -1) {
    issues.push(issue("error", "sources.md", 0, "missing table header: | ID | Claim | Evidence | Kind | Status |"));
    return { ids, rows };
  }
  for (let i = header + 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line.startsWith("|")) continue;
    if (/^\|\s*-+/.test(line)) continue;
    const parts = line.split("|").map((part) => part.trim());
    if (parts.length < 7) {
      issues.push(issue("error", "sources.md", i + 1, "malformed table row"));
      continue;
    }
    const id = parts[1];
    const claim = parts[2];
    const evidence = parts[3];
    const kind = parts[4];
    const status = parts[5];
    if (!/^S\d+$/.test(id)) {
      issues.push(issue("error", "sources.md", i + 1, `invalid source ID: ${id}`));
      continue;
    }
    if (ids.has(id)) issues.push(issue("error", "sources.md", i + 1, `duplicate source ID: ${id}`));
    ids.add(id);
    if (!claim || !evidence) {
      issues.push(issue("error", "sources.md", i + 1, `source ${id} needs a claim and evidence`));
    }
    if (!KINDS.has(kind)) issues.push(issue("error", "sources.md", i + 1, `source ${id} has invalid Kind: ${kind}`));
    if (!STATUSES.has(status)) issues.push(issue("error", "sources.md", i + 1, `source ${id} has invalid Status: ${status}`));
    const token = lineToken(evidence);
    if ((kind === "code" || kind === "docs") && !token) {
      issues.push(issue("error", "sources.md", i + 1, `source ${id} evidence needs a path with a line or line range, for example \`path:12\` or \`path:12-34\``));
    }
    if (token && token.start > token.end) {
      issues.push(issue("error", "sources.md", i + 1, `source ${id} has a reversed line range: ${token.start}-${token.end}`));
    }
    if (!/(?:@\s*|commit\s*)`?[0-9a-f]{7,40}`?/i.test(evidence)) {
      issues.push(issue("warning", "sources.md", i + 1, `source ${id} evidence does not carry a commit SHA`));
    }
    if (status === "inferred" && !/\([^)]*\)/.test(claim)) {
      issues.push(issue("error", "sources.md", i + 1, `source ${id} is inferred and needs a note in parentheses`));
    }
    rows.push({ id, claim, evidence, kind, status, line: i + 1 });
  }
  const inferred = rows.filter((row) => row.status === "inferred").length;
  if (inferred > 3) issues.push(issue("error", "sources.md", 0, `at most 3 inferred rows are allowed, saw ${inferred}`));
  const numbers = [...ids].map((id) => Number(id.slice(1))).sort((a, b) => a - b);
  for (let i = 0; i < numbers.length; i++) {
    if (numbers[i] !== i + 1) {
      issues.push(issue("error", "sources.md", 0, "source IDs must start at S1 and be contiguous"));
      break;
    }
  }
  return { ids, rows };
}

function checkReferences(svgInfos, readme, sourceInfo, issues) {
  const used = new Set();
  for (const info of svgInfos) for (const id of info.sources) used.add(id);
  for (const match of readme.matchAll(/\bS\d+\b/g)) used.add(match[0]);
  for (const row of sourceInfo.rows) {
    if (!used.has(row.id)) {
      issues.push(issue("warning", "sources.md", row.line, `source ${row.id} is not referenced by any map or README`));
    }
  }
  const types = new Set(svgInfos.map((info) => info.type));
  if (svgInfos.length >= 4 && types.size < 3) {
    issues.push(issue("warning", "atlas", 0, `only ${types.size} diagram type(s) across ${svgInfos.length} maps; mix at least 3`));
  }
}

function checkRepoEvidence(repo, rows) {
  const issues = [];
  try {
    execFileSync("git", ["-C", repo, "rev-parse", "--is-inside-work-tree"], { stdio: "ignore" });
  } catch {
    return [issue("warning", "sources.md", 0, `repo is not a git work tree: ${repo}`)];
  }
  for (const row of rows) {
    if (row.kind === "history") continue;
    const token = lineToken(row.evidence);
    if (!token) continue;
    const match = row.evidence.match(/(?:@\s*|commit\s*)`?([0-9a-f]{7,40})`?/i);
    if (!match) continue;
    const { path, start, end } = token;
    const sha = match[1];
    if (path.includes("..") || path.includes("*") || path.startsWith("/")) continue;
    if (start > end) continue;
    try {
      execFileSync("git", ["-C", repo, "cat-file", "-e", `${sha}:${path}`], { stdio: "ignore" });
    } catch {
      issues.push(issue("warning", "sources.md", row.line, `path not found at ${sha}: ${path}`));
      continue;
    }
    try {
      const content = execFileSync("git", ["-C", repo, "show", `${sha}:${path}`], {
        encoding: "utf8",
        maxBuffer: 10 * 1024 * 1024,
      });
      const lineCount = content.split(/\r?\n/).length - (content.endsWith("\n") ? 1 : 0);
      if (start < 1 || end > lineCount) {
        issues.push(issue("error", "sources.md", row.line, `line range ${start}-${end} is outside ${path} at ${sha} (${lineCount} lines)`));
      }
    } catch {
      // Directory or binary; the path exists at the commit, so leave it.
    }
  }
  return issues;
}

function parseXml(text, file) {
  const errors = [];
  const elements = [];
  const textNodes = [];
  const stack = [];
  let index = 0;
  let line = 1;
  const lower = text.toLowerCase();
  if (lower.includes("<!doctype")) errors.push(issue("error", file, 0, "DOCTYPE is not allowed"));
  if (lower.includes("<!entity")) errors.push(issue("error", file, 0, "ENTITY is not allowed"));

  function addText(raw, atLine) {
    if (!raw.trim()) return;
    if (/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/.test(raw)) {
      errors.push(issue("error", file, atLine, "raw & in text; use &amp;"));
    }
    const decoded = decodeEntities(raw);
    if (stack.length > 0) stack[stack.length - 1].text += decoded;
    textNodes.push({ text: decoded, line: atLine });
  }

  while (index < text.length) {
    const lt = text.indexOf("<", index);
    if (lt === -1) {
      addText(text.slice(index), line);
      break;
    }
    const before = text.slice(index, lt);
    addText(before, line);
    line += countNewlines(before);

    if (text.startsWith("<!--", lt)) {
      const end = text.indexOf("-->", lt + 4);
      if (end === -1) {
        errors.push(issue("error", file, line, "unclosed comment"));
        break;
      }
      line += countNewlines(text.slice(lt, end + 3));
      index = end + 3;
      continue;
    }
    if (text.startsWith("<?", lt)) {
      const end = text.indexOf("?>", lt + 2);
      if (end === -1) {
        errors.push(issue("error", file, line, "unclosed processing instruction"));
        break;
      }
      line += countNewlines(text.slice(lt, end + 2));
      index = end + 2;
      continue;
    }
    if (text.startsWith("<![CDATA[", lt)) {
      const end = text.indexOf("]]>", lt + 9);
      if (end === -1) {
        errors.push(issue("error", file, line, "unclosed CDATA"));
        break;
      }
      line += countNewlines(text.slice(lt, end + 3));
      index = end + 3;
      continue;
    }
    if (text.startsWith("<!", lt)) {
      const end = text.indexOf(">", lt);
      if (end === -1) {
        errors.push(issue("error", file, line, "unclosed declaration"));
        break;
      }
      line += countNewlines(text.slice(lt, end + 1));
      index = end + 1;
      continue;
    }

    let cursor = lt + 1;
    let quote = null;
    while (cursor < text.length) {
      const char = text[cursor];
      if (quote) {
        if (char === quote) quote = null;
      } else if (char === '"' || char === "'") {
        quote = char;
      } else if (char === ">") {
        break;
      }
      cursor++;
    }
    if (cursor >= text.length) {
      errors.push(issue("error", file, line, "unclosed tag"));
      break;
    }
    const raw = text.slice(lt + 1, cursor).trim();
    const tagLine = line;
    line += countNewlines(text.slice(lt, cursor + 1));
    index = cursor + 1;
    if (!raw) {
      errors.push(issue("error", file, tagLine, "empty tag"));
      continue;
    }
    if (raw.startsWith("/")) {
      const name = raw.slice(1).trim();
      const top = stack.pop();
      if (!top) {
        errors.push(issue("error", file, tagLine, `closing </${name}> without an open tag`));
      } else if (top.name !== name) {
        errors.push(issue("error", file, tagLine, `closing </${name}> does not match <${top.name}>`));
      }
      continue;
    }
    const selfClosing = raw.endsWith("/");
    const body = selfClosing ? raw.slice(0, -1).trim() : raw;
    const nameMatch = body.match(/^([^\s/>]+)/);
    if (!nameMatch) {
      errors.push(issue("error", file, tagLine, "cannot read tag name"));
      continue;
    }
    const name = nameMatch[1];
    const attrs = parseAttrs(body.slice(name.length), file, tagLine, errors);
    const element = { name, attrs, line: tagLine, text: "", children: [] };
    if (stack.length > 0) stack[stack.length - 1].children.push(element);
    else elements.push(element);
    if (!selfClosing) stack.push(element);
  }
  if (stack.length > 0) {
    const top = stack[stack.length - 1];
    errors.push(issue("error", file, top.line, `unclosed <${top.name}>`));
  }
  return { elements, textNodes, errors };
}

// SVG is XML, not HTML. Every attribute needs a value, quoted, and unique.
function parseAttrs(source, file, line, errors) {
  const attrs = {};
  const seen = new Set();
  const re = /([^\s=/>]+)(?:\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  let match;
  while ((match = re.exec(source))) {
    const name = match[1];
    if (!name || name === "/") continue;
    if (seen.has(name)) {
      errors.push(issue("error", file, line, `duplicate attribute ${name}`));
    }
    seen.add(name);
    if (match[2] === undefined) {
      errors.push(issue("error", file, line, `attribute ${name} must have a value; SVG is XML, not HTML`));
    }
    const quoted = match[3] ?? match[4];
    if (match[2] !== undefined && quoted === undefined) {
      errors.push(issue("error", file, line, `attribute ${name} value must be quoted`));
    }
    const value = quoted ?? match[5] ?? "";
    if (value.includes("<")) {
      errors.push(issue("error", file, line, `attribute ${name} contains a raw <; use &lt;`));
    }
    if (/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/.test(value)) {
      errors.push(issue("error", file, line, `attribute ${name} contains a raw &; use &amp;`));
    }
    attrs[name] = value;
  }
  return attrs;
}

function parseCss(text) {
  const out = {};
  const style = text.match(/<style[^>]*>([\s\S]*?)<\/style>/i);
  if (!style) return out;
  const re = /\.([\w-]+)\s*\{([^}]*)\}/g;
  let match;
  while ((match = re.exec(style[1]))) {
    const props = {};
    for (const declaration of match[2].split(";")) {
      const colon = declaration.indexOf(":");
      if (colon === -1) continue;
      const key = declaration.slice(0, colon).trim().toLowerCase();
      const value = declaration.slice(colon + 1).trim();
      if (key) props[key] = value;
    }
    out[`.${match[1]}`] = props;
  }
  return out;
}

function fontSizeOf(element, css) {
  const classes = (element.attrs.class || "").split(/\s+/).filter(Boolean);
  for (const name of classes) {
    const props = css[`.${name}`];
    if (props && props["font-size"]) return Number.parseFloat(props["font-size"]);
  }
  if (element.attrs["font-size"]) return Number.parseFloat(element.attrs["font-size"]);
  return null;
}

function estimateWidth(text, size) {
  let units = 0;
  for (const char of text) {
    const code = char.codePointAt(0);
    if (code >= 0x2e80 && code <= 0x9fff) units += 1.0;
    else if (code >= 0xff00 && code <= 0xffef) units += 1.0;
    else if (char === " ") units += 0.3;
    else if (/[mwMW]/.test(char)) units += 0.8;
    else if (/[A-Z]/.test(char)) units += 0.65;
    else if (/[.,:;!|'`]/.test(char)) units += 0.3;
    else units += 0.55;
  }
  return units * size;
}

function decodeEntities(raw) {
  return raw.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (whole, body) => {
    const lowerBody = body.toLowerCase();
    if (lowerBody === "amp") return "&";
    if (lowerBody === "lt") return "<";
    if (lowerBody === "gt") return ">";
    if (lowerBody === "quot") return '"';
    if (lowerBody === "apos") return "'";
    try {
      if (lowerBody.startsWith("#x")) return String.fromCodePoint(Number.parseInt(lowerBody.slice(2), 16));
      if (lowerBody.startsWith("#")) return String.fromCodePoint(Number.parseInt(lowerBody.slice(1), 10));
    } catch {
      return whole;
    }
    return whole;
  });
}

function countNewlines(text) {
  return (text.match(/\n/g) || []).length;
}

function walk(elements, fn) {
  for (const element of elements) {
    fn(element);
    walk(element.children || [], fn);
  }
}

function findFirst(elements, name) {
  for (const element of elements) {
    if (element.name === name) return element;
    const found = findFirst(element.children || [], name);
    if (found) return found;
  }
  return null;
}

function textContent(element) {
  let out = element.text || "";
  for (const child of element.children || []) out += textContent(child);
  return out;
}

function hasAttr(element, name) {
  return Object.prototype.hasOwnProperty.call(element.attrs, name);
}

function num(value) {
  return value === undefined ? Number.NaN : Number.parseFloat(value);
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

  const check = (name, atlas, expect, options = {}) => {
    const issues = checkAtlas(atlas, { minMaps: 1, strictColors: false, ...options }).issues;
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

  const withSvg = (fn) => ({ ...base, svgs: { ...base.svgs, "01-overview.svg": fn(base.svgs["01-overview.svg"]) } });
  const withReadme = (fn) => ({ ...base, readme: fn(base.readme) });
  const withSources = (fn) => ({ ...base, sources: fn(base.sources) });
  const hasError = (issues, needle) => issues.some((item) => item.level === "error" && item.message.toLowerCase().includes(needle.toLowerCase()));
  const hasWarning = (issues, needle) => issues.some((item) => item.level === "warning" && item.message.toLowerCase().includes(needle.toLowerCase()));
  const extraNodes = (count) => Array.from({ length: count }, (_, i) => `<g data-node="true"><rect class="node" x="${100 + i * 20}" y="600" width="120" height="40"/><text class="node-title" x="${160 + i * 20}" y="626" text-anchor="middle">X${i}</text></g>`).join("\n");
  const extraCallouts = (ids) => ids.map((id) => `<g data-callout="${id}"><circle cx="${800 + id * 10}" cy="100" r="9" fill="#4F46E5"/><text class="callout" x="${800 + id * 10}" y="104" text-anchor="middle">${id}</text></g>`).join("\n");

  check("valid atlas", base, (issues) => !issues.some((item) => item.level === "error"));
  check("bare attribute", withSvg((svg) => svg.replace('<g data-node="true" data-source="S1">', '<g data-node data-source="S1">')), (issues) => hasError(issues, "must have a value"));
  check("unquoted attribute", withSvg((svg) => svg.replace('data-level="L0"', "data-level=L0")), (issues) => hasError(issues, "must be quoted"));
  check("duplicate attribute", withSvg((svg) => svg.replace('<g data-node="true" data-source="S1">', '<g data-node="true" data-source="S1" data-source="S2">')), (issues) => hasError(issues, "duplicate attribute"));
  check("raw ampersand", withSvg((svg) => svg.replace("Node 1", "R&D")), (issues) => hasError(issues, "raw &"));
  check("raw less-than in attribute", withSvg((svg) => svg.replace('data-question="What is this system?"', 'data-question="a < b"')), (issues) => hasError(issues, "raw <"));
  check("raw ampersand in attribute", withSvg((svg) => svg.replace('data-question="What is this system?"', 'data-question="R&D"')), (issues) => hasError(issues, "raw &"));
  check("unbalanced tag", withSvg((svg) => svg.replace("</g>", "")), (issues) => hasError(issues, "unclosed"));
  check("missing title", withSvg((svg) => svg.replace(/<title[^>]*>[\s\S]*?<\/title>/, "")), (issues) => hasError(issues, "<title>"));
  check("script tag", withSvg((svg) => svg.replace("</svg>", "<script>alert(1)</script>\n</svg>")), (issues) => hasError(issues, "<script>"));
  check("ten nodes", withSvg((svg) => svg.replace("</svg>", `${extraNodes(5)}\n</svg>`)), (issues) => hasError(issues, "data-node count"));
  check("four callouts", withSvg((svg) => svg.replace("</svg>", `${extraCallouts([2, 3, 4])}\n</svg>`)), (issues) => hasError(issues, "data-callout count"));
  check("unknown color strict", withSvg((svg) => svg.replace('fill="#4F46E5"', 'fill="#123456"')), (issues) => hasError(issues, "123456"), { strictColors: true });
  check("text overflow warning", withSvg((svg) => svg.replace("Node 1", "This is a very long node title that cannot fit")), (issues) => hasWarning(issues, "overflow"));
  check("duplicate callout", withSvg((svg) => svg.replace("</svg>", `${extraCallouts([1])}\n</svg>`)), (issues) => hasError(issues, "unique"));
  check("missing source", withSvg((svg) => svg.replace('data-sources="S1 S2"', 'data-sources="S1 S99"')), (issues) => hasError(issues, "S99"));
  check("placeholder", withSvg((svg) => svg.replace("Node 1", "TODO")), (issues) => hasError(issues, "placeholder"));
  check("missing next", withReadme((readme) => readme.replace(/\*\*Next:\*\*.*$/m, "")), (issues) => hasError(issues, "next"));
  check("missing source header", withSources((sources) => sources.replace("| ID | Claim | Evidence | Kind | Status |", "ID Claim Evidence Kind Status")), (issues) => hasError(issues, "table header"));
  check("missing image", withReadme((readme) => readme.replace("![Map 1](01-overview.svg)", "")), (issues) => hasError(issues, "does not reference"));
  check("missing code entry line", withReadme((readme) => readme.replace("src/index.ts:10-20", "src/index.ts")), (issues) => hasError(issues, "Code entry needs a line"));
  check("missing source line", withSources((sources) => sources.replace("src/index.ts:10-20", "src/index.ts")), (issues) => hasError(issues, "evidence needs a path with a line"));
  check("reversed line range", withSources((sources) => sources.replace("src/index.ts:10-20", "src/index.ts:20-10")), (issues) => hasError(issues, "reversed line range"));
  check("L0 eight nodes", withSvg((svg) => svg.replace("</svg>", `${extraNodes(3)}\n</svg>`)), (issues) => hasError(issues, "L0 node count"));
  check("wrong viewBox", withSvg((svg) => svg.replace('viewBox="0 0 1280 800"', 'viewBox="0 0 100 100"')), (issues) => hasError(issues, "viewBox"));
  check("external href", withSvg((svg) => svg.replace("</svg>", '<image href="https://example.com/x.png"/>\n</svg>')), (issues) => hasError(issues, "external"));
  check("missing commit", withSvg((svg) => svg.replace("repo @ abc1234", "repo")), (issues) => hasError(issues, "commit"));

  console.log(`\nself-test: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exitCode = 1;
}

function makeBaseAtlas() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 1280 800"
     role="img" aria-labelledby="title desc"
     data-question="What is this system?"
     data-level="L0" data-type="system-context" data-sources="S1 S2">
  <title id="title">What is this system?</title>
  <desc id="desc">A small test system with five nodes.</desc>
  <style>
    .title { font-family: sans-serif; font-size: 26px; font-weight: 600; fill: #0F172A; }
    .subtitle { font-family: sans-serif; font-size: 14px; fill: #64748B; }
    .node-title { font-family: sans-serif; font-size: 15px; font-weight: 600; fill: #0F172A; }
    .node { fill: #FFFFFF; stroke: #CBD5E1; stroke-width: 1.5; }
    .callout { font-family: sans-serif; font-size: 12px; font-weight: 600; fill: #FFFFFF; }
    .footer { font-family: sans-serif; font-size: 11px; fill: #64748B; }
  </style>
  <rect width="1280" height="800" fill="#FFFFFF"/>
  <text class="title" x="48" y="82">What is this system?</text>
  <text class="subtitle" x="48" y="112">A test atlas</text>
  <g data-node="true" data-source="S1"><rect class="node" x="100" y="200" width="160" height="56" rx="10"/><text class="node-title" x="180" y="234" text-anchor="middle">Node 1</text></g>
  <g data-node="true" data-source="S1"><rect class="node" x="300" y="200" width="160" height="56" rx="10"/><text class="node-title" x="380" y="234" text-anchor="middle">Node 2</text></g>
  <g data-node="true" data-source="S2"><rect class="node" x="500" y="200" width="160" height="56" rx="10"/><text class="node-title" x="580" y="234" text-anchor="middle">Node 3</text></g>
  <g data-node="true" data-source="S2"><rect class="node" x="700" y="200" width="160" height="56" rx="10"/><text class="node-title" x="780" y="234" text-anchor="middle">Node 4</text></g>
  <g data-node="true" data-source="S2"><rect class="node" x="900" y="200" width="160" height="56" rx="10"/><text class="node-title" x="980" y="234" text-anchor="middle">Node 5</text></g>
  <g data-callout="1" data-source="S1"><circle cx="260" cy="200" r="9" fill="#4F46E5"/><text class="callout" x="260" y="204" text-anchor="middle">1</text></g>
  <text class="footer" x="48" y="782">repo @ abc1234 · 2026-12-11 · map 1/1 · test</text>
</svg>`;

  const readme = [
    "# Test code atlas",
    "",
    "One sentence.",
    "",
    "**Scope:** test · **Commit:** `abc1234` · **Audience:** reader · **Maps:** 1",
    "",
    "## How to read this atlas",
    "",
    "1. Read the map.",
    "",
    "## Map index",
    "",
    "| # | Question | Level | Code entry |",
    "| --- | --- | --- | --- |",
    "| 1 | What is this system? | L0 | `src/index.ts:10-20` (`main`) |",
    "",
    "## 1. What is this system?",
    "",
    "![Map 1](01-overview.svg)",
    "",
    "**Takeaway:** It is a test.",
    "",
    "**Look for:**",
    "1. The boundary.",
    "",
    "**Code entry:** `src/index.ts:10-20` (`main`) @ `abc1234`",
    "",
    "**Next:** [Not covered](#not-covered)",
    "",
    "## Not covered",
    "",
    "- Tests, at `test/index.ts`.",
    "",
    "## Sources",
    "",
    "See [sources.md](sources.md).",
  ].join("\n");

  const sources = [
    "# Sources",
    "",
    "Snapshot: `abc1234` on 2026-12-11.",
    "",
    "| ID | Claim | Evidence | Kind | Status |",
    "| --- | --- | --- | --- | --- |",
    "| S1 | The system has a boundary. | `src/index.ts:10-20` (`main`) @ `abc1234` | code | verified |",
    "| S2 | The actor uses it. | `README.md:1-5` @ `abc1234` | docs | verified |",
  ].join("\n");

  return { svgs: { "01-overview.svg": svg }, readme, sources };
}

main();
