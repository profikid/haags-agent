/* Light DOM smoke test: mocks minimal DOM elements for app.js, verifies
 * no runtime errors and that the translate function works. */
const fs = require("fs");
const path = require("path");

// Mock DOM
function makeEl() {
  const handlers = {};
  return {
    _listeners: handlers,
    addEventListener(type, fn) { handlers[type] = fn; },
    removeEventListener() {},
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    setAttribute() {},
    getAttribute() { return null; },
    style: {},
    children: [],
    focus() {},
    setSelectionRange() {},
    select() {},
    blur() {},
    value: "",
    textContent: "",
    innerHTML: "",
  };
}

const elements = {};
function getEl(sel) {
  if (!elements[sel]) elements[sel] = makeEl();
  return elements[sel];
}

global.window = {};
global.document = {
  querySelector: (sel) => getEl(sel),
  querySelectorAll: () => Object.values(elements).slice(-6), // chips
  addEventListener: () => {},
  body: makeEl(),
  createElement: () => makeEl(),
  execCommand: () => true,
};
global.navigator = { clipboard: { writeText: async () => {} } };
global.performance = { now: () => Date.now() };
global.requestAnimationFrame = (fn) => setTimeout(fn, 0);
global.cancelAnimationFrame = (id) => clearTimeout(id);

const PUBLIC = path.join(__dirname, "..", "public");

// Load shim
eval(fs.readFileSync(path.join(PUBLIC, "xregexp-shim.js"), "utf8"));
console.log("Shim loaded, HAAGS_REWRITE:", typeof global.window.HAAGS_REWRITE);

// Load rules
eval(fs.readFileSync(path.join(PUBLIC, "rules.js"), "utf8"));
console.log("Rules loaded:", global.window.HAAGS_RULES.length);

// Compile rules
const rewriter = global.window.HAAGS_REWRITE;
const compiled = global.window.HAAGS_RULES.map(([re, repl]) => {
  const src = rewriter(re.source);
  const flags = re.flags.includes("u") ? re.flags : re.flags + "u";
  return [new RegExp(src, flags), repl];
});
console.log("Compiled:", compiled.length);

// Translate
function translate(s) {
  let out = s;
  for (const [re, repl] of compiled) out = out.replace(re, repl);
  return out;
}

const tests = [
  ["De koffie is heet.", "pleuâh"],
  ["ADO Den Haag", "FC De Haag"],
  ["The Hague is beautiful.", "De Heek"],
  ["Ik houd van jou.", "vajjâh"],
  ["Vandaag is een mooie dag.", "Vedaag"],
];

for (const [input, expectedFragment] of tests) {
  const out = translate(input);
  const ok = out.includes(expectedFragment);
  console.log(`${ok ? "OK" : "FAIL"}: "${input}" -> "${out}"`);
}

// Load app.js — should not throw even with stubbed elements
try {
  eval(fs.readFileSync(path.join(PUBLIC, "app.js"), "utf8"));
  console.log("app.js loaded OK");
} catch (e) {
  console.error("app.js FAILED:", e.message);
  process.exit(1);
}
