# SVG Templates

Copy the shared head once per map, then pick one layout. Replace the placeholders, keep the 1280 × 800 grid, and keep every class name from the head. The templates are starting coordinates, not a straitjacket: move a node only when the drawing is clearer.

SVG is XML, not HTML. Every attribute needs a value: write `<g data-node="true">`, not `<g data-node>`. The validator rejects bare, unquoted, and duplicate attributes, plus raw `&` or `<`.

## Choose a layout

Match the layout to the question, not to the file the evidence came from.

| Question | Layout | Must show |
| --- | --- | --- |
| What is this system, where does it end? | `system-context` | actor, boundary, external systems, output |
| What are the parts, how does work move? | `skeleton` | modules on one spine, primary and secondary paths |
| Who calls whom, in what order? | `sequence` | lifelines and ordered messages |
| What does X reject, allow, or require? | `sequence` or `state` plus rule labels | the cases, next to the message or state they decide |
| What states exist, what moves between them? | `state` | states and labeled transitions |
| What are the stages, how does data move? | `layers` | bands and the arrow through them |
| What is inside this one part? | `zoom` | parent frame and internal parts |

- Do not answer a rules question with a bare call-order sequence. Put the rules on the drawing as short labels.
- Label every pass of a two-pass flow (`第一趟` / `第二趟`, or `Pass 1` / `Pass 2`). A dashed return arrow alone reads as one pass.
- When a map zooms a step from another map, name that step in the parent map too.

## Shared head

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 1280 800"
     role="img" aria-labelledby="title desc"
     data-question="What question does this map answer?"
     data-level="L2" data-type="sequence" data-sources="S1 S2">
  <title id="title">What question does this map answer?</title>
  <desc id="desc">One sentence that states the answer.</desc>

  <defs>
    <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
      <path d="M0,0 L10,5 L0,10 z" fill="#334155"/>
    </marker>
    <marker id="arrow-accent" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
      <path d="M0,0 L10,5 L0,10 z" fill="#4F46E5"/>
    </marker>
    <marker id="arrow-muted" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
      <path d="M0,0 L10,5 L0,10 z" fill="#64748B"/>
    </marker>
    <marker id="arrow-red" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
      <path d="M0,0 L10,5 L0,10 z" fill="#DC2626"/>
    </marker>
    <marker id="arrow-amber" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
      <path d="M0,0 L10,5 L0,10 z" fill="#B45309"/>
    </marker>
  </defs>

  <style>
    .title { font-family: 'Segoe UI', 'Microsoft YaHei', 'PingFang SC', 'Noto Sans CJK SC', sans-serif; font-size: 26px; font-weight: 600; fill: #0F172A; }
    .subtitle { font-family: 'Segoe UI', 'Microsoft YaHei', 'PingFang SC', 'Noto Sans CJK SC', sans-serif; font-size: 14px; fill: #64748B; }
    .node-title { font-family: 'Segoe UI', 'Microsoft YaHei', 'PingFang SC', 'Noto Sans CJK SC', sans-serif; font-size: 15px; font-weight: 600; fill: #0F172A; }
    .node-detail { font-family: 'Segoe UI', 'Microsoft YaHei', 'PingFang SC', 'Noto Sans CJK SC', sans-serif; font-size: 12px; fill: #334155; }
    .arrow-label { font-family: 'Segoe UI', 'Microsoft YaHei', 'PingFang SC', 'Noto Sans CJK SC', sans-serif; font-size: 12px; font-weight: 500; fill: #334155; }
    .rule-label { font-family: 'Segoe UI', 'Microsoft YaHei', 'PingFang SC', 'Noto Sans CJK SC', sans-serif; font-size: 12px; font-weight: 500; fill: #DC2626; }
    .callout { font-family: 'Segoe UI', 'Microsoft YaHei', 'PingFang SC', 'Noto Sans CJK SC', sans-serif; font-size: 12px; font-weight: 600; fill: #FFFFFF; }
    .footer { font-family: 'Segoe UI', 'Microsoft YaHei', 'PingFang SC', 'Noto Sans CJK SC', sans-serif; font-size: 11px; fill: #64748B; }
    .mono { font-family: 'Cascadia Code', 'JetBrains Mono', 'Consolas', monospace; }
    .node { fill: #FFFFFF; stroke: #CBD5E1; stroke-width: 1.5; }
    .node-context { fill: #F8FAFC; stroke: #CBD5E1; stroke-width: 1.5; }
    .node-accent { fill: #EEF2FF; stroke: #4F46E5; stroke-width: 1.5; }
    .node-external { fill: #FFFFFF; stroke: #64748B; stroke-width: 1.5; stroke-dasharray: 6 4; }
    .node-red { fill: #FEF2F2; stroke: #DC2626; stroke-width: 1.5; }
    .node-amber { fill: #FFFBEB; stroke: #B45309; stroke-width: 1.5; }
    .edge { fill: none; stroke: #334155; stroke-width: 1.5; }
    .edge-accent { fill: none; stroke: #4F46E5; stroke-width: 1.5; }
    .edge-muted { fill: none; stroke: #64748B; stroke-width: 1.5; stroke-dasharray: 6 4; }
    .edge-red { fill: none; stroke: #DC2626; stroke-width: 1.5; }
    .edge-amber { fill: none; stroke: #B45309; stroke-width: 1.5; stroke-dasharray: 6 4; }
    .lifeline { stroke: #CBD5E1; stroke-width: 1; stroke-dasharray: 4 6; }
  </style>

  <rect width="1280" height="800" fill="#FFFFFF"/>
  <text class="title" x="48" y="82">Map title</text>
  <text class="subtitle" x="48" y="112">One-line scope or question</text>

  <g id="content">
    <!-- layout content -->
  </g>

  <text class="footer" x="48" y="782">repo @ abc1234 · 2026-12-11 · map 1/5 · scope</text>
</svg>
```

## Node helper

```svg
<g data-node="true" data-source="S1">
  <rect class="node" x="120" y="240" width="200" height="72" rx="10"/>
  <text class="node-title" x="220" y="270" text-anchor="middle">Node title</text>
  <text class="node-detail" x="220" y="292" text-anchor="middle">short detail</text>
</g>
```

For two detail lines, use height 88 and baselines at title 270, detail 292, detail 310.

## Callout helper

```svg
<g data-callout="1" data-source="S1">
  <circle cx="320" cy="240" r="9" fill="#4F46E5"/>
  <text class="callout" x="320" y="244" text-anchor="middle">1</text>
</g>
```

Place the circle on the target node's top-right corner or just above the arrow label.

## Rule label helper

Use a rule label when the map answers what a check rejects or allows. Put it next to the message or state it decides, not in the README only.

```svg
<text class="rule-label" x="500" y="424" text-anchor="middle">missing name → reject</text>
```

## 1. system-context

Use for L0. One actor, one system boundary, two or three external systems, one output. No internal modules, no file names.

```svg
<rect x="320" y="200" width="560" height="380" rx="18" fill="#F8FAFC" stroke="#DC2626" stroke-width="1.5"/>
<text class="subtitle" x="336" y="228">System boundary</text>

<g data-node="true" data-source="S1">
  <circle cx="160" cy="350" r="18" fill="#EEF2FF" stroke="#4F46E5" stroke-width="1.5"/>
  <text class="node-detail" x="160" y="354" text-anchor="middle">A</text>
  <text class="node-title" x="160" y="390" text-anchor="middle">Actor</text>
</g>

<g data-node="true" data-source="S1">
  <rect class="node-accent" x="440" y="320" width="320" height="96" rx="10"/>
  <text class="node-title" x="600" y="356" text-anchor="middle">System name</text>
  <text class="node-detail" x="600" y="380" text-anchor="middle">one-line purpose</text>
  <text class="node-detail" x="600" y="400" text-anchor="middle">one-line boundary rule</text>
</g>

<g data-node="true" data-source="S2">
  <rect class="node-external" x="940" y="270" width="220" height="64" rx="10"/>
  <text class="node-title" x="1050" y="308" text-anchor="middle">External A</text>
</g>
<g data-node="true" data-source="S3">
  <rect class="node-external" x="940" y="440" width="220" height="64" rx="10"/>
  <text class="node-title" x="1050" y="478" text-anchor="middle">External B</text>
</g>

<g data-node="true" data-source="S4">
  <rect class="node" x="440" y="600" width="320" height="64" rx="10"/>
  <text class="node-title" x="600" y="638" text-anchor="middle">Core output</text>
</g>

<path class="edge" d="M200 350 H440" marker-end="url(#arrow)"/>
<text class="arrow-label" x="320" y="338" text-anchor="middle">uses</text>
<path class="edge" d="M760 330 H940" marker-end="url(#arrow)"/>
<text class="arrow-label" x="850" y="318" text-anchor="middle">calls</text>
<path class="edge-muted" d="M940 472 H760" marker-end="url(#arrow-muted)"/>
<text class="arrow-label" x="850" y="460" text-anchor="middle">returns</text>
<path class="edge-accent" d="M600 416 V600" marker-end="url(#arrow-accent)"/>
<text class="arrow-label" x="612" y="516">writes</text>

<g data-callout="1" data-source="S1">
  <circle cx="864" cy="204" r="9" fill="#4F46E5"/>
  <text class="callout" x="864" y="208" text-anchor="middle">1</text>
</g>
```

## 2. skeleton

Use for L1. Seven modules on one horizontal spine, one accent path, one optional branch below.

```svg
<g data-node="true" data-source="S5"><rect class="node-context" x="72" y="320" width="136" height="72" rx="10"/><text class="node-title" x="140" y="352" text-anchor="middle">Input</text><text class="node-detail" x="140" y="374" text-anchor="middle">entry</text></g>
<g data-node="true" data-source="S5"><rect class="node" x="240" y="320" width="136" height="72" rx="10"/><text class="node-title" x="308" y="352" text-anchor="middle">Module 1</text><text class="node-detail" x="308" y="374" text-anchor="middle">role</text></g>
<g data-node="true" data-source="S6"><rect class="node" x="408" y="320" width="136" height="72" rx="10"/><text class="node-title" x="476" y="352" text-anchor="middle">Module 2</text><text class="node-detail" x="476" y="374" text-anchor="middle">role</text></g>
<g data-node="true" data-source="S6"><rect class="node-accent" x="576" y="320" width="136" height="72" rx="10"/><text class="node-title" x="644" y="352" text-anchor="middle">Module 3</text><text class="node-detail" x="644" y="374" text-anchor="middle">focus</text></g>
<g data-node="true" data-source="S7"><rect class="node" x="744" y="320" width="136" height="72" rx="10"/><text class="node-title" x="812" y="352" text-anchor="middle">Module 4</text><text class="node-detail" x="812" y="374" text-anchor="middle">role</text></g>
<g data-node="true" data-source="S7"><rect class="node" x="912" y="320" width="136" height="72" rx="10"/><text class="node-title" x="980" y="352" text-anchor="middle">Module 5</text><text class="node-detail" x="980" y="374" text-anchor="middle">role</text></g>
<g data-node="true" data-source="S8"><rect class="node-context" x="1080" y="320" width="136" height="72" rx="10"/><text class="node-title" x="1148" y="352" text-anchor="middle">Output</text><text class="node-detail" x="1148" y="374" text-anchor="middle">result</text></g>

<path class="edge-accent" d="M208 356 H240" marker-end="url(#arrow-accent)"/>
<path class="edge-accent" d="M376 356 H408" marker-end="url(#arrow-accent)"/>
<path class="edge-accent" d="M544 356 H576" marker-end="url(#arrow-accent)"/>
<path class="edge-accent" d="M712 356 H744" marker-end="url(#arrow-accent)"/>
<path class="edge-accent" d="M880 356 H912" marker-end="url(#arrow-accent)"/>
<path class="edge-accent" d="M1048 356 H1080" marker-end="url(#arrow-accent)"/>

<g data-node="true" data-source="S9"><rect class="node-amber" x="492" y="500" width="200" height="64" rx="10"/><text class="node-title" x="592" y="538" text-anchor="middle">Optional path</text></g>
<path class="edge-amber" d="M476 392 V460 H542 V500" marker-end="url(#arrow-amber)"/>
<path class="edge-amber" d="M642 500 V460 H812 V392" marker-end="url(#arrow-amber)"/>
<text class="arrow-label" x="727" y="452" text-anchor="middle">optional</text>

<g data-callout="1" data-source="S6"><circle cx="704" cy="324" r="9" fill="#4F46E5"/><text class="callout" x="704" y="328" text-anchor="middle">1</text></g>
```

## 3. sequence

Use for L2 request or lifecycle flows. Five lifelines, four to seven messages.

```svg
<line class="lifeline" x1="140" y1="236" x2="140" y2="700"/>
<line class="lifeline" x1="380" y1="236" x2="380" y2="700"/>
<line class="lifeline" x1="620" y1="236" x2="620" y2="700"/>
<line class="lifeline" x1="860" y1="236" x2="860" y2="700"/>
<line class="lifeline" x1="1100" y1="236" x2="1100" y2="700"/>

<g data-node="true" data-source="S10"><rect class="node" x="60" y="180" width="160" height="56" rx="10"/><text class="node-title" x="140" y="214" text-anchor="middle">Contributor</text></g>
<g data-node="true" data-source="S10"><rect class="node" x="300" y="180" width="160" height="56" rx="10"/><text class="node-title" x="380" y="214" text-anchor="middle">CI</text></g>
<g data-node="true" data-source="S11"><rect class="node-accent" x="540" y="180" width="160" height="56" rx="10"/><text class="node-title" x="620" y="214" text-anchor="middle">check</text></g>
<g data-node="true" data-source="S11"><rect class="node" x="780" y="180" width="160" height="56" rx="10"/><text class="node-title" x="860" y="214" text-anchor="middle">SKILL.md</text></g>
<g data-node="true" data-source="S12"><rect class="node" x="1020" y="180" width="160" height="56" rx="10"/><text class="node-title" x="1100" y="214" text-anchor="middle">YAML parser</text></g>

<path class="edge" d="M140 280 H380" marker-end="url(#arrow)"/>
<text class="arrow-label" x="260" y="268" text-anchor="middle">opens PR</text>
<path class="edge" d="M380 340 H620" marker-end="url(#arrow)"/>
<text class="arrow-label" x="500" y="328" text-anchor="middle">runs</text>
<path class="edge" d="M620 400 H860" marker-end="url(#arrow)"/>
<text class="arrow-label" x="740" y="388" text-anchor="middle">reads</text>
<path class="edge" d="M620 460 H1100" marker-end="url(#arrow)"/>
<text class="arrow-label" x="860" y="448" text-anchor="middle">parses</text>
<path class="edge-muted" d="M1100 520 H620" marker-end="url(#arrow-muted)"/>
<text class="arrow-label" x="860" y="508" text-anchor="middle">result</text>
<path class="edge" d="M620 580 H380" marker-end="url(#arrow)"/>
<text class="arrow-label" x="500" y="568" text-anchor="middle">exit 0/1</text>
<path class="edge" d="M380 640 H140" marker-end="url(#arrow)"/>
<text class="arrow-label" x="260" y="628" text-anchor="middle">merge or stop</text>

<g data-callout="1" data-source="S12"><circle cx="900" cy="478" r="9" fill="#4F46E5"/><text class="callout" x="900" y="482" text-anchor="middle">1</text></g>
```

For a two-pass flow, label the messages `第一趟` and `第二趟` (or `Pass 1` and `Pass 2`). For a rules question, add a `.rule-label` line under each message that decides a case. The template's message order is a starting point, not the answer.

## 4. state

Use for L2 state models. Four happy states plus one failure state.

```svg
<g data-node="true" data-source="S13"><rect class="node" x="80" y="340" width="160" height="64" rx="10"/><text class="node-title" x="160" y="378" text-anchor="middle">Idle</text></g>
<g data-node="true" data-source="S13"><rect class="node-accent" x="320" y="340" width="160" height="64" rx="10"/><text class="node-title" x="400" y="378" text-anchor="middle">Validate</text></g>
<g data-node="true" data-source="S14"><rect class="node" x="560" y="340" width="160" height="64" rx="10"/><text class="node-title" x="640" y="378" text-anchor="middle">Write</text></g>
<g data-node="true" data-source="S14"><rect class="node" x="800" y="340" width="160" height="64" rx="10"/><text class="node-title" x="880" y="378" text-anchor="middle">Done</text></g>
<g data-node="true" data-source="S15"><rect class="node-red" x="320" y="540" width="160" height="64" rx="10"/><text class="node-title" x="400" y="578" text-anchor="middle">Failed</text></g>

<path class="edge" d="M240 372 H320" marker-end="url(#arrow)"/>
<text class="arrow-label" x="280" y="360" text-anchor="middle">start</text>
<path class="edge" d="M480 372 H560" marker-end="url(#arrow)"/>
<text class="arrow-label" x="520" y="360" text-anchor="middle">ok</text>
<path class="edge" d="M720 372 H800" marker-end="url(#arrow)"/>
<text class="arrow-label" x="760" y="360" text-anchor="middle">commit</text>
<path class="edge-red" d="M400 404 V540" marker-end="url(#arrow-red)"/>
<text class="arrow-label" x="388" y="480" text-anchor="end">invalid</text>
<path class="edge-red" d="M440 540 V404" marker-end="url(#arrow-red)"/>
<text class="arrow-label" x="452" y="480">retry</text>

<g data-callout="1" data-source="S15"><circle cx="484" cy="344" r="9" fill="#4F46E5"/><text class="callout" x="484" y="348" text-anchor="middle">1</text></g>
```

## 5. layers

Use for L2 pipelines or sync paths. Four bands plus one side check node.

```svg
<g data-node="true" data-source="S16"><rect class="node-accent" x="100" y="170" width="800" height="72" rx="10"/><text class="node-title" x="500" y="202" text-anchor="middle">package.json version</text><text class="node-detail" x="500" y="224" text-anchor="middle">source of truth</text></g>
<g data-node="true" data-source="S16"><rect class="node" x="100" y="290" width="800" height="72" rx="10"/><text class="node-title" x="500" y="322" text-anchor="middle">sync-plugin-version.mjs</text><text class="node-detail" x="500" y="344" text-anchor="middle">reads and writes</text></g>
<g data-node="true" data-source="S17"><rect class="node" x="100" y="410" width="800" height="72" rx="10"/><text class="node-title" x="500" y="442" text-anchor="middle">plugin.json version</text><text class="node-detail" x="500" y="464" text-anchor="middle">generated</text></g>
<g data-node="true" data-source="S17"><rect class="node" x="100" y="530" width="800" height="72" rx="10"/><text class="node-title" x="500" y="562" text-anchor="middle">marketplace.json version</text><text class="node-detail" x="500" y="584" text-anchor="middle">mirrored</text></g>

<g data-node="true" data-source="S18"><rect class="node-amber" x="960" y="290" width="240" height="72" rx="10"/><text class="node-title" x="1080" y="322" text-anchor="middle">--check mode</text><text class="node-detail" x="1080" y="344" text-anchor="middle">exit 1 on drift</text></g>

<path class="edge" d="M500 242 V290" marker-end="url(#arrow)"/>
<text class="arrow-label" x="512" y="270">reads</text>
<path class="edge" d="M500 362 V410" marker-end="url(#arrow)"/>
<text class="arrow-label" x="512" y="390">writes</text>
<path class="edge" d="M500 482 V530" marker-end="url(#arrow)"/>
<text class="arrow-label" x="512" y="510">mirrors</text>
<path class="edge-amber" d="M900 326 H960" marker-end="url(#arrow-amber)"/>
<text class="arrow-label" x="930" y="314" text-anchor="middle">verifies</text>

<g data-callout="1" data-source="S18"><circle cx="944" cy="294" r="9" fill="#4F46E5"/><text class="callout" x="944" y="298" text-anchor="middle">1</text></g>
```

## 6. zoom

Use for L2 when one L1 module needs its inside shown. The outer frame is the parent module from the skeleton; the five nodes are the parts.

```svg
<rect x="72" y="180" width="1136" height="520" rx="18" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.5" stroke-dasharray="6 4"/>
<text class="subtitle" x="88" y="208">Module X (from map 2)</text>

<g data-node="true" data-source="S19"><rect class="node" x="140" y="360" width="160" height="64" rx="10"/><text class="node-title" x="220" y="398" text-anchor="middle">Input</text></g>
<g data-node="true" data-source="S19"><rect class="node" x="360" y="360" width="160" height="64" rx="10"/><text class="node-title" x="440" y="398" text-anchor="middle">Part A</text></g>
<g data-node="true" data-source="S20"><rect class="node-accent" x="580" y="360" width="160" height="64" rx="10"/><text class="node-title" x="660" y="398" text-anchor="middle">Part B</text></g>
<g data-node="true" data-source="S20"><rect class="node" x="800" y="360" width="160" height="64" rx="10"/><text class="node-title" x="880" y="398" text-anchor="middle">Part C</text></g>
<g data-node="true" data-source="S21"><rect class="node" x="1020" y="360" width="160" height="64" rx="10"/><text class="node-title" x="1100" y="398" text-anchor="middle">Output</text></g>

<path class="edge" d="M300 392 H360" marker-end="url(#arrow)"/>
<path class="edge" d="M520 392 H580" marker-end="url(#arrow)"/>
<path class="edge-accent" d="M740 392 H800" marker-end="url(#arrow-accent)"/>
<path class="edge" d="M960 392 H1020" marker-end="url(#arrow)"/>

<g data-callout="1" data-source="S20"><circle cx="724" cy="364" r="9" fill="#4F46E5"/><text class="callout" x="724" y="368" text-anchor="middle">1</text></g>
```

## Fill-in checklist

- Replace `data-question`, `<title>`, and the title text with the approved question.
- Set `data-level` and `data-type` to match the storyboard.
- Put every source ID used in the map into `data-sources`.
- Replace the footer repo, SHA, date, map number, and scope.
- Keep one accent node or path. If two things are accented, decide which one the map is about.
- Keep node titles to two lines at most.
- Check the node count against the layer budget.
- Give every attribute a quoted value. `data-node="true"`, not `data-node`.
- Check the callout count against the README `Look for` count.
- Check every text baseline sits inside its node.
- Remove any helper node or arrow you do not need. The template is a maximum, not a target.
