"""Embed the panel fonts into studio/scratchcoat.js so a scratch copy works offline. Run after changing studio/fonts."""
import base64
import pathlib
import re

here = pathlib.Path(__file__).resolve().parent.parent / "studio"
files = {"bricolage": "bricolage.woff2", "fraunces": "fraunces-italic.woff2", "mono": "dmmono.woff2"}
data = {k: base64.b64encode((here / "fonts" / v).read_bytes()).decode() for k, v in files.items()}
body = "  function FONT_DATA() { return {\n" + "".join(f'    {k}: "{v}",\n' for k, v in data.items()) + "  }; }\n"
js = here / "scratchcoat.js"
src = js.read_text(encoding="utf-8")
new, n = re.subn(r"(// BEGIN FONT_DATA[^\n]*\n).*?(  // END FONT_DATA)", lambda m: m.group(1) + body + m.group(2), src, flags=re.S)
assert n == 1, "FONT_DATA markers not found"
js.write_text(new, encoding="utf-8")
print({k: len(v) for k, v in data.items()}, "scratchcoat.js chars:", len(new))
