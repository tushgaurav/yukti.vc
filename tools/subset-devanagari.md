# Devanagari subset

`src/fonts/anek-yukti.woff2` is Anek Devanagari with the width axis fixed at 75% (to sit beside Anton) and the weight axis kept (100–800). It contains only the Devanagari text on the About page. The full variable file is 726 kB and the subset is 58 kB. Browsers download it only on pages that use Devanagari characters.

If you add Devanagari text anywhere on the site, regenerate the subset with every Devanagari string:

```sh
pip install fonttools brotli
SRC=node_modules/@fontsource-variable/anek-devanagari/files/anek-devanagari-devanagari-standard-normal.woff2
fonttools varLib.instancer "$SRC" wdth=75 -o /tmp/anek-w75.ttf
pyftsubset /tmp/anek-w75.ttf --text="युक्ति संज्ञा, स्त्रीलिंग लगाना" --flavor=woff2 --output-file=src/fonts/anek-yukti.woff2
```
