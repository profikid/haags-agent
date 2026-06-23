#!/usr/bin/env python3
"""Extract C# translation rules from Translator.cs and emit a JS array."""
import re
import sys
from pathlib import Path

src = Path("/tmp/HaagsTranslator/src/HaagsTranslator/Translator.cs").read_text(encoding="utf-8")

m = re.search(r"TranslationReplacements\s*=\s*\{(.*?)\};", src, re.DOTALL)
assert m, "could not find TranslationReplacements"
body = m.group(1)

entries = []
i = 0
n = len(body)
while i < n:
    # find next "new []" with optional whitespace before "{"
    m = re.search(r"new\s*\[\s*\]\s*\{", body[i:])
    if not m:
        break
    i += m.end()
    while i < n and body[i] in " \t\r\n":
        i += 1
    if i >= n or body[i] != '"':
        continue

    def parse_string(start):
        j = start + 1
        chars = []
        while j < n:
            c = body[j]
            if c == "\\" and j + 1 < n:
                nc = body[j + 1]
                if nc in '"\\/':
                    chars.append(nc)
                elif nc == "n":
                    chars.append("\n")
                elif nc == "r":
                    chars.append("\r")
                elif nc == "t":
                    chars.append("\t")
                elif nc == "d":
                    chars.append("\\d")
                else:
                    chars.append(nc)
                j += 2
            elif c == '"':
                return "".join(chars), j + 1
            else:
                chars.append(c)
                j += 1
        raise ValueError("unterminated string")

    pattern, i = parse_string(i)
    while i < n and body[i] in " \t\r\n,":
        i += 1
    if i >= n or body[i] != '"':
        break
    repl, i = parse_string(i)
    entries.append((pattern, repl))

print(f"Parsed {len(entries)} rules", file=sys.stderr)


def js_escape(s):
    """Escape a Python string for use inside a JS regex literal /.../.
    Backslashes pass through unchanged — the regex literal uses identical
    escape semantics (\\b = word boundary, \\\\ = literal backslash)."""
    out = []
    for c in s:
        if c == '"':
            out.append('\\"')
        elif c == "\n":
            out.append("\\n")
        elif c == "\r":
            out.append("\\r")
        elif c == "\t":
            out.append("\\t")
        else:
            out.append(c)
    return "".join(out)


lines = ["// Auto-generated from Q42/HaagsTranslator Translator.cs", "window.HAAGS_RULES = ["]
for pat, repl in entries:
    lines.append(f"  [/{js_escape(pat)}/g, \"{js_escape(repl)}\"],")
lines.append("];")

Path("/opt/data/haags-site/public/rules.js").write_text("\n".join(lines) + "\n", encoding="utf-8")
print(f"Wrote {len(entries)} rules to rules.js", file=sys.stderr)
