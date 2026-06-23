/* xregexp-shim.js — minimal Unicode-aware \b for Haags translator.
 * .NET's RegexOptions.CultureInvariant treats letters like â, è, ù, ê, û, ô, î, é, ï as word characters.
 * JavaScript's \b only treats [A-Za-z0-9_] as word characters.
 * This shim patches RegExp.prototype[Symbol.replace] to rewrite \b into a Unicode-aware boundary.
 *
 * Strategy: instead of patching globally, we expose:
 *   - uw(s): convert a string by replacing \b in the source with a Unicode-aware boundary pattern
 *   - ub(s): boundary pattern that matches before/after Unicode letters
 *
 * Then we post-process each rule's .source at load time.
 */
(function () {
  // Match a Unicode letter OR digit OR underscore.
  // We use Unicode property escapes which Node 10+ and modern browsers support.
  // Note: these go INSIDE the character class, not outside (where they'd be
  // quantifier-ambiguous).
  const W_CHARCLASS = `[\\p{L}\\p{N}_]`;
  const NW_CHARCLASS = `[^\\p{L}\\p{N}_]`;

  // \b is a zero-width assertion: it matches at any position where one side
  // is a word char and the other isn't. We rewrite it as a non-capturing group
  // whose alternates are themselves zero-width (lookahead+lookbehind combos):
  //   - "left side is non-word and right side is word"  (start of a word)
  //   - "left side is word and right side is non-word"  (end of a word)
  const BOUNDARY = `(?:(?<=^|${NW_CHARCLASS})(?=${W_CHARCLASS})|(?<=${W_CHARCLASS})(?=$|${NW_CHARCLASS}))`;

  // Public: rewrite a regex source string's \b into Unicode-aware boundary.
  function rewriteSource(src) {
    let out = "";
    let i = 0;
    let inClass = false;
    while (i < src.length) {
      const c = src[i];
      if (c === "\\") {
        // Look ahead — if next char is 'b', rewrite as boundary (outside char class).
        if (i + 1 < src.length && src[i + 1] === "b" && !inClass) {
          out += BOUNDARY;
          i += 2;
          continue;
        }
        // Pass through the escape sequence unchanged.
        out += c;
        if (i + 1 < src.length) {
          out += src[i + 1];
          i += 2;
          continue;
        }
        i++;
        continue;
      }
      if (c === "[") {
        inClass = true;
        out += c;
        i++;
        continue;
      }
      if (c === "]") {
        inClass = false;
        out += c;
        i++;
        continue;
      }
      out += c;
      i++;
    }
    return out;
  }

  // Expose
  const api = { rewriteSource, BOUNDARY };
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (typeof window !== "undefined") {
    window.HAAGS_REWRITE = rewriteSource;
    window.HAAGS_BOUNDARY = BOUNDARY;
  }
})();
