# Lucide icons (vendored subset)

- Package: `lucide-static`
- Version: 1.86.0
- Fetched with: `npm pack lucide-static` (registry tarball `https://registry.npmjs.org/lucide-static/-/lucide-static-1.86.0.tgz`)
- Browsable source: https://unpkg.com/lucide-static@1.86.0/icons/ · project: https://lucide.dev · repo: https://github.com/lucide-icons/lucide
- License: ISC (full text in `LICENSE`, copied from the package)

`icons/` holds the original, unmodified SVG files for the icons Jobline uses.
`../lucide-icons.js` is generated from them by `../build_icons.py` (name -> inner SVG markup, copied verbatim).
To add an icon: add its name to `ICONS` in `build_icons.py`, re-extract the package into `vendor/_pkg/`, and run the script.
