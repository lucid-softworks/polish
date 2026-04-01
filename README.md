# Polished

A browser extension that automatically detects and prettifies raw data formats directly in your browser.

## Supported Formats

- **JSON** — Collapsible tree with syntax highlighting
- **JSONL / NDJSON** — Newline-delimited JSON, each line rendered as a collapsible object
- **XML** — Collapsible element tree with tag/attribute highlighting
- **HTML** — Indented and syntax highlighted
- **Markdown** — Rendered as styled HTML
- **YAML** — Collapsible tree with key/value highlighting
- **TOML** — Parsed and displayed as a collapsible tree
- **INI** — Section/key-value pairs as a collapsible tree
- **CSV** — Interactive table with sorting, filtering, and sticky columns
- **TSV** — Same as CSV with tab delimiter

## Features

- Auto-detects format via content-type headers, URL file extension, and content sniffing
- Collapsible sections for structured formats (JSON, XML, YAML, TOML, INI)
- Sortable and filterable columns for tabular data (CSV, TSV)
- Copy button outputs clean formatted data (not DOM text)
- Raw/Formatted toggle to switch between views
- Dark and light mode (follows system preference)
- Bypasses Firefox's built-in JSON/XML viewer

## Development

```bash
pnpm install

# Dev with hot reload
pnpm dev            # Chrome
pnpm dev:firefox    # Firefox

# Production build
pnpm build          # Chrome
pnpm build:firefox  # Firefox

# Create distributable zips
pnpm zip            # Chrome (.zip for Chrome Web Store)
pnpm zip:firefox    # Firefox (.zip for AMO)
```

## Test Server

A local Hono server with endpoints for every supported format:

```bash
pnpm test-server
```

Then visit http://localhost:4444 for a list of all test endpoints.

## Built With

- [WXT](https://wxt.dev) — Extension framework
- [marked](https://marked.js.org) — Markdown parser
- [js-yaml](https://github.com/nodeca/js-yaml) — YAML parser
- [smol-toml](https://github.com/nicolo-ribaudo/smol-toml) — TOML parser
