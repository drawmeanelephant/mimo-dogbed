# mimo-dogbed

The **MiMo-V2.6 Archive** — an unofficial four-page reference site about
Xiaomi's MiMo model family — rebuilt as a [dogbed](https://github.com/drawmeanelephant/dogbed)
dogfooding exercise: Knap templates plus JSON data in, static HTML out.

```
src/<route>.knap + data/<route>.json --dogbed--> site/<route>.html
```

**Live:** deployed to GitHub Pages straight from the committed `site/`
bytes — no build step on the deploy side. A `site-repro` CI job rebuilds
the site and fails if the committed output has drifted.

## Building

Needs the `dogbed` binary (Zig 0.17.0, `zig build` in the dogbed repo):

```
DOGBED=../dogbed/zig-out/bin/dogbed ./build.sh
```

`build.sh` renders every route in `routes.txt` (`name<TAB>page title`),
copies `assets/` into `site/`, and renames each page into place only after
its render succeeds — a failed rebuild never clobbers the last good page.

## Layout

- `routes.txt` — the route table
- `src/<route>.knap` — one template per route: the page frame
- `data/<route>.json` — one JSON object per route: the content
- `assets/` — `style.css` (the visual system) and `main.js` (counters,
  scroll reveals, the hero canvas, ticker), copied verbatim into `site/`
- `site/` — the built pages; these exact bytes are what Pages serves

## Authoring conventions (learned the hard way)

Knap renders to Textile, oliver renders Textile to HTML. Within that
pipeline this site uses two building blocks:

1. **Islands** — `==` lines wrap raw HTML: the page frame (nav, hero,
   section shells, card grids, footer) and anything Textile cannot express
   (divs, `data-*` attributes, `<br>`, classed links, `<canvas>`).
   Interpolations *inside* an island (`{{ tag }}`) emit raw bytes, so those
   fields are HTML-escaped display strings in the JSON.
2. **Seams** — between islands, `{{ fields }}` render as *Textile*: every
   paragraph, heading, list, table and quote on the site is real Textile
   from the JSON data (`p(lede). …`, `h3(h3). …`, `|(mono-cell). … |` rows,
   `bq.`, `"text":url` links).

Loop-shaped content (timeline items, cards, bars, spec rows, source links)
uses `{% for %}` over arrays in the data files; `{% if %}` guards optional
slots. Islands and seams alternate strictly: a `==` region is always closed
before a seam and reopened after — a stray toggle turns prose into visible
markup (the dogfood findings below).

### Textile gotchas that shaped the data files

- Typography owns the bytes: `--` becomes an em dash, `...` an ellipsis,
  `2x4` a `2×4`, `(c)` a ©, straight quotes go curly. Write literal
  Unicode (— – × · → ’ “ ”) in the data when you mean it.
- `%(class)text%` is a span; multi-word classes work (`%(mono flame)x%`).
  Spans cannot contain links — a classed `<a>` needs an island.
- Block attributes: `p(cls).`, `h2(cls).`, and `p(cls){style}.` all work —
  `p(cls#id).` even emits an id. Table cells take `|(cls). … |`; rows take
  `{background:…}. |…|`.
- A heading is single-line. Multi-line display type (with `<br>`) lives in
  islands.
- `@code@`, `*strong*`, `_em_` are the inline phrases; runs like `~1x` or
  `a%b` at odd boundaries stay literal, but two `~` in one line pair into
  a subscript — keep tildes unpaired or escape with `==…==`.
- Code blocks (`bc.`) end at the first blank line; `{{ x | list }}` and
  `{{ x | numbered }}` build `<ul>`/`<ol>` from JSON arrays.

## Provenance

Content is an independent fan reference about Xiaomi's MiMo-V2.6 release
(September 2026); company-reported and independent figures are labeled
separately in the text. Not affiliated with Xiaomi. The site's design and
prose originate from the MiMo-V2.6 Archive project; this repo is that site
rebuilt through dogbed's pipeline.

## License

MIT.
