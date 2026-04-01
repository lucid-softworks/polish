import { Hono } from 'hono';
import { serve } from '@hono/node-server';

const app = new Hono();

// ── Index page with links to all test endpoints ──

app.get('/', (c) => {
  return c.html(`<!doctype html>
<html>
<head><title>Polished Test Server</title>
<style>
  body { font-family: system-ui; max-width: 600px; margin: 40px auto; padding: 0 20px; }
  a { display: block; margin: 6px 0; }
  h2 { margin-top: 24px; }
</style>
</head>
<body>
  <h1>Polished Test Server</h1>
  <p>Open these links to test the extension. Each returns raw content with the appropriate content-type.</p>

  <h2>JSON</h2>
  <a href="/test.json">/test.json (file extension)</a>
  <a href="/api/json">/api/json (content-type header)</a>

  <h2>XML</h2>
  <a href="/test.xml">/test.xml (file extension)</a>
  <a href="/api/xml">/api/xml (content-type header)</a>
  <a href="/rss.xml">/rss.xml (RSS feed)</a>

  <h2>Markdown</h2>
  <a href="/readme.md">/readme.md (file extension)</a>
  <a href="/api/markdown">/api/markdown (content-type header)</a>

  <h2>YAML</h2>
  <a href="/config.yaml">/config.yaml (file extension)</a>
  <a href="/api/yaml">/api/yaml (content-type header)</a>

  <h2>CSV</h2>
  <a href="/data.csv">/data.csv (file extension)</a>
  <a href="/api/csv">/api/csv (content-type header)</a>

  <h2>TSV</h2>
  <a href="/data.tsv">/data.tsv (file extension)</a>

  <h2>TOML</h2>
  <a href="/config.toml">/config.toml (file extension)</a>

  <h2>INI</h2>
  <a href="/settings.ini">/settings.ini (file extension)</a>

  <h2>JSONL / NDJSON</h2>
  <a href="/logs.jsonl">/logs.jsonl (file extension)</a>
  <a href="/api/jsonl">/api/jsonl (content-type header)</a>

  <h2>HTML</h2>
  <a href="/page.html">/page.html (file extension)</a>

  <h2>Edge Cases</h2>
  <a href="/api/nested-json">/api/nested-json (deeply nested)</a>
  <a href="/api/large-json">/api/large-json (array of 100 items)</a>
  <a href="/api/minified-json">/api/minified-json (no whitespace)</a>
  <a href="/api/empty-json">/api/empty-json (empty object)</a>
  <a href="/wide.csv">/wide.csv (20 columns x 50 rows)</a>
  <a href="/large.csv">/large.csv (6 columns x 1000 rows)</a>
  <a href="/huge.csv">/huge.csv (30 columns x 500 rows)</a>
</body>
</html>`);
});

// ── JSON ──

const sampleJson = {
  name: 'Polished',
  version: '0.1.0',
  description: 'A browser extension that prettifies data formats',
  author: { name: 'luna', url: 'https://github.com/imlunahey' },
  formats: ['JSON', 'XML', 'Markdown', 'YAML', 'CSV', 'TSV'],
  config: {
    darkMode: true,
    syntaxHighlighting: true,
    autoDetect: true,
  },
  stats: { stars: 42, forks: 7, issues: 3 },
};

app.get('/test.json', (c) => {
  return c.text(JSON.stringify(sampleJson));
});

app.get('/api/json', (c) => {
  return c.json(sampleJson);
});

app.get('/api/nested-json', (c) => {
  const nested = {
    level1: {
      level2: {
        level3: {
          level4: {
            data: [1, 2, 3],
            active: true,
            label: null,
          },
        },
      },
      siblings: ['a', 'b', 'c'],
    },
    metadata: { created: '2026-04-01T00:00:00Z', tags: ['test', 'nested'] },
  };
  return c.json(nested);
});

app.get('/api/large-json', (c) => {
  const items = Array.from({ length: 100 }, (_, i) => ({
    id: i + 1,
    name: `Item ${i + 1}`,
    value: Math.round(Math.random() * 1000) / 10,
    active: i % 3 !== 0,
  }));
  return c.json(items);
});

app.get('/api/minified-json', (c) => {
  return c.json({ a: 1, b: 'hello', c: [true, false, null], d: { e: 'nested' } });
});

app.get('/api/empty-json', (c) => {
  return c.json({});
});

// ── XML ──

const sampleXml = `<?xml version="1.0" encoding="UTF-8"?>
<catalog>
  <book id="1">
    <title>The Rust Programming Language</title>
    <author>Steve Klabnik</author>
    <year>2019</year>
    <price currency="USD">39.99</price>
    <tags><tag>programming</tag><tag>rust</tag><tag>systems</tag></tags>
  </book>
  <book id="2">
    <title>Designing Data-Intensive Applications</title>
    <author>Martin Kleppmann</author>
    <year>2017</year>
    <price currency="USD">44.99</price>
    <tags><tag>distributed-systems</tag><tag>databases</tag></tags>
  </book>
  <book id="3">
    <title>Structure and Interpretation of Computer Programs</title>
    <author>Harold Abelson</author>
    <year>1996</year>
    <price currency="USD">55.00</price>
    <tags><tag>cs</tag><tag>lisp</tag><tag>classic</tag></tags>
  </book>
</catalog>`;

app.get('/test.xml', (c) => {
  return c.text(sampleXml);
});

app.get('/api/xml', (c) => {
  return c.body(sampleXml, { headers: { 'Content-Type': 'application/xml' } });
});

app.get('/rss.xml', (c) => {
  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Polished Dev Blog</title>
    <link>https://example.com</link>
    <description>Updates about the Polished browser extension</description>
    <item>
      <title>v0.1.0 Released</title>
      <link>https://example.com/posts/v0.1.0</link>
      <description>Initial release with JSON, XML, Markdown, YAML, and CSV support.</description>
      <pubDate>Tue, 01 Apr 2026 00:00:00 GMT</pubDate>
    </item>
    <item>
      <title>Dark Mode Support</title>
      <link>https://example.com/posts/dark-mode</link>
      <description>Polished now respects your system color scheme preference.</description>
      <pubDate>Mon, 31 Mar 2026 00:00:00 GMT</pubDate>
    </item>
  </channel>
</rss>`;
  return c.body(rss, { headers: { 'Content-Type': 'application/rss+xml' } });
});

// ── Markdown ──

const sampleMarkdown = `# Polished

> A browser extension that prettifies data formats.

## Features

- **JSON** — Syntax highlighted with proper indentation
- **XML** — Formatted and colorized
- **Markdown** — Rendered as styled HTML
- **YAML** — Cleaned up and highlighted
- **CSV / TSV** — Displayed as a table

## Installation

\`\`\`bash
pnpm install
pnpm build
\`\`\`

Then load the \`.output/chrome-mv3\` directory as an unpacked extension.

## Example

Here's a snippet of code:

\`\`\`json
{
  "name": "polished",
  "version": "0.1.0"
}
\`\`\`

## Links

- [GitHub](https://github.com/imlunahey/polished)
- [WXT Framework](https://wxt.dev)

---

| Format   | Detection        | Rendering       |
|----------|-----------------|-----------------|
| JSON     | Content sniffing | Syntax highlight |
| XML      | Content-Type    | Tree format     |
| Markdown | File extension  | HTML render     |
| YAML     | File extension  | Syntax highlight |
| CSV      | File extension  | Table           |

*Built with WXT and TypeScript.*
`;

app.get('/readme.md', (c) => {
  return c.text(sampleMarkdown);
});

app.get('/api/markdown', (c) => {
  return c.body(sampleMarkdown, { headers: { 'Content-Type': 'text/markdown' } });
});

// ── YAML ──

const sampleYaml = `name: polished
version: 0.1.0
description: A browser extension that prettifies data formats

author:
  name: luna
  github: imlunahey

formats:
  - json
  - xml
  - markdown
  - yaml
  - csv
  - tsv

config:
  dark_mode: true
  auto_detect: true
  syntax_highlighting: true
  max_file_size: 10485760  # 10MB

dependencies:
  marked: "^17.0.5"
  js-yaml: "^4.1.1"

environments:
  - name: development
    debug: true
    port: 3000
  - name: production
    debug: false
    port: 8080
`;

app.get('/config.yaml', (c) => {
  return c.text(sampleYaml);
});

app.get('/api/yaml', (c) => {
  return c.body(sampleYaml, { headers: { 'Content-Type': 'text/yaml' } });
});

// ── CSV ──

const sampleCsv = `id,name,email,role,department,salary
1,Alice Johnson,alice@example.com,Engineer,Engineering,95000
2,Bob Smith,bob@example.com,Designer,Design,88000
3,Charlie Brown,charlie@example.com,Manager,Engineering,110000
4,Diana Prince,diana@example.com,Engineer,Engineering,97000
5,Eve Williams,eve@example.com,Analyst,Data Science,92000
6,Frank Castle,frank@example.com,DevOps,Engineering,99000
7,Grace Hopper,grace@example.com,Lead,Engineering,125000
8,"O'Brien, Miles",miles@example.com,Engineer,Engineering,94000
9,Ivy Chen,ivy@example.com,Designer,Design,86000
10,Jack Reacher,jack@example.com,Security,InfoSec,105000`;

app.get('/data.csv', (c) => {
  return c.text(sampleCsv);
});

app.get('/api/csv', (c) => {
  return c.body(sampleCsv, { headers: { 'Content-Type': 'text/csv' } });
});

// ── TSV ──

const sampleTsv = `id\tname\tscope\tpriority\tstatus
PROJ-1\tAdd dark mode\tUI\tHigh\tDone
PROJ-2\tFix XML parser\tCore\tCritical\tIn Progress
PROJ-3\tCSV export\tFeature\tMedium\tTodo
PROJ-4\tPerformance audit\tCore\tLow\tTodo
PROJ-5\tUpdate docs\tDocs\tMedium\tIn Progress`;

app.get('/data.tsv', (c) => {
  return c.text(sampleTsv);
});

// ── TOML ──

const sampleToml = `[package]
name = "polished"
version = "0.1.0"
description = "A browser extension that prettifies data formats"
license = "MIT"
authors = ["luna <luna@example.com>"]

[dependencies]
marked = "^17.0.5"
js-yaml = "^4.1.1"
smol-toml = "^1.0.0"

[dev-dependencies]
typescript = "^5.9.3"
wxt = "^0.20.20"

[server]
host = "0.0.0.0"
port = 4444
debug = true
max_connections = 100

[[formats]]
name = "JSON"
extensions = [".json"]
sniff = true

[[formats]]
name = "XML"
extensions = [".xml", ".svg", ".rss"]
sniff = true

[[formats]]
name = "TOML"
extensions = [".toml"]
sniff = true
`;

app.get('/config.toml', (c) => {
  return c.text(sampleToml);
});

// ── INI ──

const sampleIni = `; Application configuration
[general]
app_name = Polished
version = 0.1.0
debug = false
log_level = info

[server]
host = 127.0.0.1
port = 4444
max_threads = 4
timeout = 30

[database]
driver = sqlite
path = /var/lib/polished/data.db
pool_size = 5

[auth]
enabled = true
provider = oauth2
token_expiry = 3600
refresh_enabled = true

[ui]
theme = auto
font_size = 13
show_line_numbers = true
word_wrap = false
`;

app.get('/settings.ini', (c) => {
  return c.text(sampleIni);
});

// ── JSONL / NDJSON ──

app.get('/logs.jsonl', (c) => {
  const levels = ['info', 'warn', 'error', 'debug'];
  const services = ['api', 'worker', 'scheduler', 'gateway'];
  const messages = [
    'Request processed successfully',
    'Connection pool exhausted, waiting for available connection',
    'Failed to parse request body',
    'Cache miss for key user:1234',
    'Rate limit exceeded for IP 192.168.1.1',
    'Database query took 250ms',
    'Health check passed',
    'Retrying failed webhook delivery',
  ];

  const lines = Array.from({ length: 20 }, (_, i) => {
    const ts = new Date(Date.now() - (20 - i) * 60000).toISOString();
    return JSON.stringify({
      timestamp: ts,
      level: levels[i % levels.length],
      service: services[i % services.length],
      message: messages[i % messages.length],
      request_id: 'req_' + Math.random().toString(36).slice(2, 10),
      duration_ms: Math.floor(Math.random() * 500),
    });
  });

  return c.text(lines.join('\n'));
});

app.get('/api/jsonl', (c) => {
  const lines = Array.from({ length: 10 }, (_, i) =>
    JSON.stringify({ id: i + 1, event: 'click', page: '/page/' + (i + 1), ts: Date.now() - i * 1000 }),
  );
  return c.body(lines.join('\n'), { headers: { 'Content-Type': 'application/x-ndjson' } });
});

// ── HTML ──

const sampleHtml = [
  '<!DOCTYPE html>',
  '<html lang="en">',
  '<head>',
  '  <meta charset="UTF-8">',
  '  <meta name="viewport" content="width=device-width, initial-scale=1.0">',
  '  <title>Example Page</title>',
  '  <link rel="stylesheet" href="/styles.css">',
  '</head>',
  '<body>',
  '  <header>',
  '    <nav>',
  '      <a href="/">Home</a>',
  '      <a href="/about">About</a>',
  '      <a href="/contact">Contact</a>',
  '    </nav>',
  '  </header>',
  '  <main>',
  '    <article>',
  '      <h1>Welcome to Polished</h1>',
  '      <p>A browser extension that prettifies data formats.</p>',
  '      <ul>',
  '        <li>JSON</li>',
  '        <li>XML</li>',
  '        <li>HTML</li>',
  '      </ul>',
  '    </article>',
  '    <aside>',
  '      <h2>Related</h2>',
  '      <p>Check out our <a href="/docs">documentation</a>.</p>',
  '    </aside>',
  '  </main>',
  '  <footer>',
  '    <p>&copy; 2026 Polished</p>',
  '  </footer>',
  '</body>',
  '</html>',
].join('\n');

app.get('/page.html', (c) => {
  return c.text(sampleHtml);
});

// ── Wide CSV (many columns) ──

app.get('/wide.csv', (c) => {
  const cols = Array.from({ length: 20 }, (_, i) => `column_${i + 1}`);
  const header = cols.join(',');
  const rows = Array.from({ length: 50 }, (_, r) =>
    cols
      .map((_, i) => {
        if (i === 0) return `row-${r + 1}`;
        if (i % 4 === 0) return (Math.random() * 1000).toFixed(2);
        if (i % 4 === 1) return ['alpha', 'beta', 'gamma', 'delta'][r % 4];
        if (i % 4 === 2) return r % 3 === 0 ? 'true' : 'false';
        return `val-${r + 1}-${i + 1}`;
      })
      .join(','),
  );
  return c.text([header, ...rows].join('\n'));
});

// ── Large CSV (many rows) ──

app.get('/large.csv', (c) => {
  const header = 'id,name,email,department,salary,active';
  const depts = ['Engineering', 'Design', 'Marketing', 'Sales', 'Support', 'Legal', 'Finance', 'HR'];
  const rows = Array.from({ length: 1000 }, (_, i) => {
    const dept = depts[i % depts.length];
    const salary = 50000 + Math.floor(Math.random() * 80000);
    const active = i % 7 !== 0;
    return `${i + 1},User ${i + 1},user${i + 1}@example.com,${dept},${salary},${active}`;
  });
  return c.text([header, ...rows].join('\n'));
});

// ── Huge CSV (many columns + many rows) ──

app.get('/huge.csv', (c) => {
  const cols = Array.from({ length: 30 }, (_, i) => `col_${i + 1}`);
  const header = cols.join(',');
  const rows = Array.from({ length: 500 }, (_, r) =>
    cols
      .map((_, i) => {
        if (i === 0) return `row-${r + 1}`;
        if (i % 5 === 0) return (Math.random() * 10000).toFixed(2);
        if (i % 5 === 1) return ['alpha', 'beta', 'gamma', 'delta', 'epsilon'][r % 5];
        if (i % 5 === 2) return r % 3 === 0 ? 'true' : 'false';
        if (i % 5 === 3) return `"text with, commas ${r}-${i}"`;
        return `val-${r + 1}-${i + 1}`;
      })
      .join(','),
  );
  return c.text([header, ...rows].join('\n'));
});

// ── Start server ──

const port = 4444;
console.log(`Test server running at http://localhost:${port}`);
serve({ fetch: app.fetch, port });
