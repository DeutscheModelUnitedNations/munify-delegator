# PDF templates (Typst)

The app sets these PDFs with Typst. All but resolutions are laid out here, in the DMUN corporate
design; resolutions come from `munify-resolution-editor` (`resolutionToTypst`) and keep its layout.

| PDF                               | Source                                     | Compiled                                                   |
| --------------------------------- | ------------------------------------------ | ---------------------------------------------------------- |
| Position / introduction paper     | `#lib/helpers/paperTypst` (`paperToTypst`) | `/api/pdf` (`{ paper: { conferenceId, content, meta } }`)  |
| Committee text (guide topic)      | `#lib/guide/guideTypst`                    | on publishing the topic page (`committeeText.ts`)          |
| Working paper, adopted resolution | `munify-resolution-editor`                 | `/api/pdf` (`{ resolution, header }`), CHASE link worker   |
| Signed application document       | `#lib/documents/documentTypst`             | on signing, else the sweep (`documentSignatureService`)    |
| Guardian sheet                    | `#lib/documents/guardianSheetTypst`        | on each download (`renderGuardianSheetPdf`, its own route) |

## Shared template

`#lib/helpers/typstTemplate` holds what both templates share, written for the bundled Typst 0.10:

- `typstPreamble({ brand, lang })` — colours (DMUN-Blau `#01548F`, dark `#1B1837`, light
  `#F0EFF5`), the brand's Akzentfarbe, `dmun-stripe` (the Akzentstreifen, the one rounded form),
  the type roles (Überschrift 1 bold 20 pt blue, Überschrift 2 light 15 pt blue, Überschrift 3 bold
  12 pt, Fließtext 11 pt Outfit), block quotes as a light box with a stripe, blue enum numbers.
- `typstLetterhead({ logo, lines })` — the first page's head: logo left, conference (and more
  lines) right, the accent stripe. Papers, signed documents and guardian sheets share it.
- `typstRunningHeader({ left, right })` — the header of every later page, over a hairline.
- `typstFooter(left)` — hairline, small muted text, "1 / 3".
- `typstFactBox(facts)` — the light box of labelled facts (committee, topic); a `wide` fact (a
  hash, which cannot break) goes below the two columns, across the box. Typst 0.10 has no colspan.
- `escapeTypstText` / `escapeTypstString` — every markup-starting character, so text (also
  `-`, `=`, `//` at a line start) never turns into markup or code.

**Brand**: `brandOfSeries` maps the conference series' abbreviation to `mun-sh` (red `#C81111`),
`munbw` (orange `#DC770A`), anything else to `dmun` (turquoise `#6D9392`). Headings stay
DMUN-Blau in every brand. **Language**: `typstLang` turns the conference's ISO 639-3 language
into Typst's `lang` (hyphenation, quotes).

## Branding on the server

`#api/services/typstBranding` (`typstBrandingOf`) reads a conference's title, series, language and
logo and writes the logo next to the source:

- **MUN-SH and MUNBW** print their official Wort-Bild-Marke from `typst-assets/logos/`
  (`copyBrandLogo`): the colour file on white, the white `-darkmode` file on the dark background.
- **Any other conference** prints its uploaded logo, else its emblem, if Typst can read its type
  (PNG, JPEG, GIF, SVG; `writeTypstImage`). Without either, a conference of another series gets
  DMUN's mark; one without a series none (it may be another organizer's).

`TypstLogo.clearSpace` marks DMUN's files, whose Schutzzone is part of the file, so they are set
larger (2.1 cm box) than an uploaded logo (1.3 cm). A logo without a white version cannot sit on
the committee text's dark block (Typst cannot recolour an image); it goes above the block on white.

Papers used to be built in the browser and sent as raw Typst; now the browser sends the editor
content and its translated labels, and the server builds the source, so the logo can be included
and the compiler sees only generated source. The `.typ` download still builds the source in the
browser, without the logo.

## Assets

`typst-assets/` (copied into the image by the `Dockerfile`; `typst-assets/README.md`):

- `fonts/` — Outfit (ExtraLight, Light, Regular, Bold; SIL OFL) as static TTFs: Typst 0.10 reads
  neither WOFF nor variable weights. Behind it Go Noto (`GoNotoKurrent-*`, `GoNotoCJKExtra`; Noto,
  SIL OFL): every script in use today, CJK included, so any name or text prints. The template sets
  `("Outfit", "Go Noto Kurrent", "Go Noto CJK Extra")`; resolutions name their own fonts and reach
  Go Noto through Typst's automatic fallback. `compileTypst` passes the folder with `--font-path`
  when it exists. The image has no system fonts: without the folder a script Outfit lacks prints
  as empty boxes. Where the files come from and how they were cut: `typst-assets/README.md`.
- `logos/` — DMUN's, MUN-SH's and MUNBW's Wort-Bild-Marke with the written-out name, colour and
  white, from `https://cdn.dmun.de/cdn/logos/` (`manifest.json`). Fetched once into the repository:
  the compiler has no network.

## PDFs the browser builds

The postal registration, certificates, nametag sheets, NSA cards and the entrance QR sheet are
drawn with pdf-lib in the browser, in their own typeface (Space Mono for the forms, Outfit for the
rest). Every text people or the team typed goes through `#lib/api/pdfTextFont`, never straight to
`page.drawText`: pdf-lib draws one font per call, left to right, and its standard fonts (Helvetica)
throw on any letter outside WinAnsi. `embedTextFont` embeds the document's font with the same Go
Noto files behind it, fetched (`#lib/api/fallbackFonts`) only when a text has letters the font
lacks and subset to the glyphs drawn. A text is cut into runs of one font and one direction, put
in visual order by the bidi algorithm (`bidi-js`), brackets mirrored in right-to-left runs, and
each run shaped by fontkit. What no font has is drawn without its diacritics, else as "?".

`@pdf-lib/fontkit` is patched (`patches/@pdf-lib%2Ffontkit@1.1.1.patch`) for Go Noto: glyph records
padded to four bytes in subsets (odd lengths shifted every later glyph, leaving most of them
blank), the ReverseChainSingleSubst lookup decoded and skipped instead of throwing (it broke even
punctuation), null mark anchors attaching nothing, and glyphs outside any Universal Shaping Engine
syllable kept as their own cluster. Its Indic and other complex shapers need `regenerator-runtime`,
which `pdfTextFont` loads. pdf-lib draws glyphs at their advance widths and drops GPOS positioning,
so marks sit where the font's default metrics put them.

## Tests

`#api/services/typst.test.ts` compiles both templates with the real binary and checks that Outfit
is embedded and the official logos are there, and that names in every script
(`#lib/api/namesInEveryScript`) print without a single empty-box glyph; the template modules have
unit tests for their output. `pdfTextFont.test.ts` renders the same names through pdf-lib and checks
each line has ink for every character; the builders' tests print them in their documents.

## Not yet

- Upgrading Typst beyond 0.10 would bring tagged (screen-reader) PDFs and PDF/A; the templates use
  0.10 APIs (`locate`, no `context`) and need small changes then.
