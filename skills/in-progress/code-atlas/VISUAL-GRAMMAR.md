# Visual Grammar

One visual language across the whole atlas. A reader should recognize the same node, arrow, and callout in every map. The grammar is deliberately small: one canvas, one type scale, one accent, three semantic colors, and at most three shapes per map.

## Canvas

- 1280 × 800, `viewBox="0 0 1280 800"`.
- 48px page margin. Content area 1184 × 620.
- Title block: y 48 to 136. Map title at 26px; question subtitle at 14px if needed.
- Content: y 152 to 748.
- Footer: y 752 to 800, 11px.
- One map fits one screen at 100% on a laptop. If it does not, cut content, do not shrink type.

## Type scale

| Role | Size | Weight | Color |
| --- | --- | --- | --- |
| Map title | 26 | 600 | ink |
| Subtitle | 14 | 400 | muted |
| Node title | 15 | 600 | ink |
| Node detail | 12 | 400 | body |
| Arrow label | 12 | 500 | body |
| Rule label | 12 | 500 | red |
| Callout number | 12 | 600 | white |
| Legend | 11 | 400 | muted |
| Footer | 11 | 400 | muted |

- Minimum 11px anywhere.
- One font family for prose, one for code. Use the system stacks below; never link a font.
- No all-caps labels. No letter-spacing tricks.

Font stacks:

- `'Segoe UI', 'Microsoft YaHei', 'PingFang SC', 'Noto Sans CJK SC', sans-serif`
- `'Cascadia Code', 'JetBrains Mono', 'Consolas', monospace`

## Palette

| Token | Hex | Use |
| --- | --- | --- |
| `bg` | `#FFFFFF` | canvas |
| `panel` | `#F8FAFC` | context band, legend background |
| `ink` | `#0F172A` | titles, node titles |
| `body` | `#334155` | node detail, arrow labels |
| `muted` | `#64748B` | subtitle, footer, secondary paths |
| `border` | `#CBD5E1` | node borders, dividers |
| `accent` | `#4F46E5` | the one thing the map is about |
| `accent-tint` | `#EEF2FF` | accent node fill |
| `red` | `#DC2626` | boundary, failure, leakage |
| `red-tint` | `#FEF2F2` | red node fill |
| `amber` | `#B45309` | async, optional, warning |
| `amber-tint` | `#FFFBEB` | amber node fill |

- One accent per map. The accent marks the answer to the map's question, not every box on the happy path.
- Red is only for a boundary, a failure, or a leak. Amber is only for async or optional. Do not use both as decoration.
- Everything else is ink, body, muted, border.
- No gradients, shadows, glows, or background images.

## Shapes

Four shapes exist. Each map uses at most three of them.

| Shape | Meaning | Drawing |
| --- | --- | --- |
| Module | a named part of the system | rounded rect, r=10, 1.5px border |
| External system | outside the boundary | dashed rounded rect, 1.5px, dash 6 4 |
| Data store | persisted state | cylinder, 1.5px border, top ellipse |
| Actor | a person or role | labeled circle 36px, or a labeled small rect |

- Node sizes: 160 to 260 wide, 56 to 88 tall. Keep one height per row.
- A node has a title line and at most two detail lines. No paragraphs.
- The system boundary is a large rounded rect with a 1.5px red or border stroke and a small label at the top-left.
- The actor circle is a label holder, not an illustration. Do not add faces or icons.

## Arrows

- 1.5px stroke, filled triangular marker, one direction.
- Label above the line, 12px, verb-first: `reads`, `sends`, `validates`, `writes`, `emits`.
- Async or optional edges are dashed `6 4` and amber.
- Boundary crossings keep the arrow color; the boundary rect carries the red.
- Route arrows orthogonally. Avoid diagonal arrows and crossing lines. If two lines must cross, use a small white gap on the later line.
- No bidirectional arrows. Draw two arrows or label the relationship once.
- Multi-pass flows get explicit pass labels in the drawing, for example `第一趟` and `第二趟`, or `Pass 1` and `Pass 2`. A dashed return arrow alone reads as one pass.
- When one map zooms a step that another map shows, name that step in the parent map too, for example `npm run version` includes the sync. Do not make the reader guess how the maps connect.

## Callouts

- A callout is a numbered circle, 18px diameter, accent fill, white 12px number.
- Place it at the top-right corner of the node it explains, or above the arrow label.
- 0 to 3 per map. Number from 1. The README `Look for` list uses the same numbers and count.
- A callout points at something a reader would otherwise miss. If the map is self-evident, use none.
- A callout sits on the rule or element it explains. Do not park it near a different message and rely on the README numbering to make the connection.
- A callout number is a pointer, not the content. When the title asks what a check rejects or allows, the cases must be visible as short rule labels in the drawing; the callout only adds detail.
- Do not use callouts as footnotes or to carry a second idea.

## Context and focus

- The map has one focus. Put the focus on the accent path or the accent node.
- Everything else is context: muted stroke, `panel` fill, no accent.
- A zoom map keeps the parent module as a faint frame around the detail. The frame uses `border`, not accent.
- Do not gray out so much that the context disappears. Context is still readable, just quieter.

## Footer

```
<repo> @ <short-sha> · <YYYY-MM-DD> · map <n>/<total> · <scope>
```

- 11px, muted, left-aligned at x=48, baseline y=782.
- The commit SHA is mandatory. It turns the atlas into a snapshot.
- If the working tree was dirty, add `+dirty` after the SHA.
- The footer is the only place the commit appears inside the SVG. The README also carries it once.

## Accessibility

- `<svg role="img" aria-labelledby="title desc">`.
- `<title id="title">` is the map question.
- `<desc id="desc">` is one sentence that states the answer, not the layout.
- Do not rely on color alone. Use a label, a dash pattern, or a shape difference too.
- Text contrast: body on white, ink on tint. Do not put white text on amber.

## Forbidden

- `<script>`, `<foreignObject>`, external fonts, CDN links, remote images, `href="http..."`.
- Gradients, filters, shadows, 3D, clip paths.
- Paragraphs or sentence-length labels inside nodes.
- More than 9 nodes, 3 callouts, 3 shapes, or 1 idea per map.
- File names, class names, or line numbers in the SVG drawing at L0 and L1. Line numbers belong in the Markdown code entries, not on the canvas.
- HTML-style boolean attributes such as `<g data-node>`. SVG is XML; every attribute needs a quoted value.
- Em-dash or en-dash anywhere, including the footer.

## Text fitting

Estimate before placing:

- Latin lowercase and digits: 0.55em per character.
- Uppercase and `mwMW`: 0.7em to 0.85em.
- Space: 0.3em.
- CJK and fullwidth punctuation: 1.0em.
- Narrow punctuation: 0.3em.

Node width must be at least `longest line width + 32px`. If it does not fit:

1. Shorten the label.
2. Move detail to the README.
3. Split the node.
4. Never drop below 11px.

## Review checklist

- Squint test: the accent shows the answer in 3 seconds.
- Title test: a reader can answer the title question by pointing at labels or shapes, without the README.
- Rule test: a map about rejection, validation, or permission shows the actual cases, not only the call order.
- One idea: removing the title still leaves one clear point.
- One accent: only the focus is indigo.
- Shape budget: 3 shapes or fewer.
- Arrow labels: every arrow has a verb, or is obviously a flow.
- Callout count: matches the README `Look for` count.
- Callout placement: each callout sits on the element it explains.
- Pass labels: every pass of a multi-pass flow is named in the drawing.
- Cross-map link: a zoomed step is named in the parent map, or the code entry makes the connection explicit.
- Footer: repo, SHA, date, map n/total, scope.
- No clipping: every text baseline sits inside its node.
- Strict XML: every attribute has a quoted value; `data-node="true"`, not `data-node`.
- No forbidden element from the list above.
