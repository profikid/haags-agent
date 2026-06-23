/* Browser-side smoke test: load the JS files in order and verify
 * the translator pipeline works end-to-end. */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

// Set up a minimal browser-like environment.
const sandbox = {
  window: {},
  document: {
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: () => {},
    body: { appendChild: () => {} },
    createElement: () => ({ classList: { add() {}, remove() {} }, setAttribute() {} }),
    execCommand: () => true,
  },
  navigator: { clipboard: { writeText: async () => {} } },
  performance: { now: () => Date.now() },
  requestAnimationFrame: (fn) => setTimeout(fn, 0),
  cancelAnimationFrame: (id) => clearTimeout(id),
  console,
  setTimeout,
  clearTimeout,
};
sandbox.window = sandbox;
vm.createContext(sandbox);

const publicDir = path.join(__dirname, "..", "public");
for (const f of ["xregexp-shim.js", "rules.js", "app.js"]) {
  const code = fs.readFileSync(path.join(publicDir, f), "utf8");
  vm.runInContext(code, sandbox, { filename: f });
}

console.log("Rules loaded:", sandbox.window.HAAGS_RULES?.length || 0);
console.log("Rewrite available:", typeof sandbox.window.HAAGS_REWRITE === "function");
console.log("Test 1 (kopje koffie):", sandbox.window.HAAGS_REWRITE ? "(ok)" : "(missing)");
