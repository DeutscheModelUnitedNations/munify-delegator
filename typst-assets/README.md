# Typst assets

Files the Typst compiler reads when the app sets PDFs (`docs/architecture/pdf-templates.md`). The
folder is copied into the image (`Dockerfile`); the compiler has no network.

- `fonts/` — Outfit, the DMUN Hausschrift, as static TTFs (Typst 0.10 reads neither WOFF nor
  variable weights). SIL Open Font License, `fonts/OFL.txt`; from github.com/Outfitio/Outfit-Fonts.
- `fonts/GoNoto*.ttf` — Noto for every other script, behind Outfit in the Typst PDFs and in the
  PDFs the browser builds (`#lib/api/fallbackFonts`): every letter people type has to print.
  SIL Open Font License, `fonts/OFL-Noto.txt`. From Go Noto Universal v7.0
  (github.com/satbyy/go-noto-universal/releases/tag/v7.0), Noto merged into static TrueType files:
  - `GoNotoKurrent-Regular.ttf`, `GoNotoKurrent-Bold.ttf`: all scripts in use today and the core
    of CJK (IICore), as released, with the family renamed to "Go Noto Kurrent" in both (the
    release names each weight its own family, so Typst would never pick the bold).
  - `GoNotoCJKExtra.ttf`: `GoNotoCJKCore.ttf` cut down to the 16,259 ideographs Kurrent lacks
    (in names such as 山﨑), family "Go Noto CJK Extra".

  Rebuilt with fontTools (`pip install fonttools`): the CJK cut is
  `pyftsubset GoNotoCJKCore.ttf --unicodes-file=<CJKCore's code points minus Kurrent's>
--layout-features='*' --output-file=GoNotoCJKExtra.ttf`, the renames set name IDs 1, 2, 4 and 6
  and drop 16 and 17.

- `logos/` — the Wort-Bild-Marken of DMUN, MUN-SH and MUNBW with the written-out name, in colour
  (`<brand>-lang.svg`) and white for the dark background (`<brand>-lang-darkmode.svg`). Final files
  from DMUN's CDN (`https://cdn.dmun.de/cdn/logos/`, indexed in `manifest.json`); the clear space
  (Schutzzone) is part of each file. Replace them from there, never edit them.
