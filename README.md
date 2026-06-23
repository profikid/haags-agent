# Haags Vertaler

Browser-only port of [Q42/HaagsTranslator](https://github.com/Q42/HaagsTranslator) — translates Dutch to Haags dialect, fully client-side.

## What's inside

- `public/` — static site (HTML, CSS, JS)
  - `index.html` — UI
  - `styles.css` — styling
  - `app.js` — wiring + debounced live translation
  - `rules.js` — 552 translation rules auto-generated from C# source
  - `xregexp-shim.js` — patches `\b` to be Unicode-aware (matches .NET's `RegexOptions.CultureInvariant`)
- `scripts/` — dev tooling
  - `extract_rules.py` — parses C# `Translator.cs` and emits `rules.js`
  - `verify.js` — runs all 125 official NUnit test cases against the JS rules
- `Dockerfile` — `nginx:alpine` static-serve
- `docker-compose.yml` — Traefik labels for `haags.agent.profikid.nl`

## Regenerating rules

```bash
python3 scripts/extract_rules.py
node scripts/verify.js  # should report 125/125 passed
```

## Deploy

`/docker/haags/` on the prod host. Traefik fronts it at `haags.agent.profikid.nl` (Let's Encrypt HTTP-01).
