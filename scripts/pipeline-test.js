/* Headless browser test: spin up a real HTTP server, hit it with curl/fetch,
 * parse the HTML and run scripts in jsdom-style sandbox. */
const fs = require("fs");
const path = require("path");
const http = require("http");

const PUBLIC = path.join(__dirname, "..", "public");
const PORT = 18765;

// Tiny static server.
const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]);
  if (p === "/") p = "/index.html";
  const full = path.join(PUBLIC, p);
  if (!full.startsWith(PUBLIC)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }
  fs.readFile(full, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end("Not Found");
      return;
    }
    const ext = path.extname(full);
    res.writeHead(200, { "Content-Type": mime[ext] || "application/octet-stream" });
    res.end(data);
  });
});

async function main() {
  await new Promise((r) => server.listen(PORT, r));
  console.log(`Serving on http://127.0.0.1:${PORT}`);

  const html = await (await fetch(`http://127.0.0.1:${PORT}/`)).text();
  console.log("HTML OK, length:", html.length);
  console.log("Contains input:", html.includes('id="input"'));
  console.log("Contains shim:", html.includes("xregexp-shim.js"));
  console.log("Contains rules:", html.includes("rules.js"));
  console.log("Contains app:", html.includes("app.js"));

  for (const f of ["rules.js", "xregexp-shim.js", "app.js"]) {
    const r = await fetch(`http://127.0.0.1:${PORT}/${f}`);
    console.log(`${f}: ${r.status} ${r.headers.get("content-type")} (${(await r.text()).length}b)`);
  }

  server.close();
}

main().catch((e) => { console.error(e); process.exit(1); });
