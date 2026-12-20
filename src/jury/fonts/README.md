# Share-card fonts

Static instances cut from the variable fonts SNOB already ships
(`@fontsource-variable/*`), because the share-card renderer (Satori, via
`next/og`) cannot read variable fonts or WOFF2.

| File | Source font | Instance | Licence |
|---|---|---|---|
| Archivo-ExpandedExtraBold.ttf | Archivo | wght 800, wdth 125 | SIL OFL 1.1 |
| Archivo-CondensedExtraBold.ttf | Archivo | wght 800, wdth 62 | SIL OFL 1.1 |
| Archivo-Medium.ttf | Archivo | wght 500, wdth 100 | SIL OFL 1.1 |
| BodoniModa-Italic.ttf | Bodoni Moda Italic | wght 450, opsz 72 | SIL OFL 1.1 |
| JetBrainsMono-Medium.ttf | JetBrains Mono | wght 500 | SIL OFL 1.1 |

Made with `fontTools.varLib.instancer` (latin subset only). Modified
versions under the OFL; the original copyright and licence texts are in
`OFL-*.txt` next to this file.
