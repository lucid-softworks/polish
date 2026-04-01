import * as yaml from 'js-yaml';

export type Format =
  | 'json'
  | 'jsonl'
  | 'xml'
  | 'html'
  | 'markdown'
  | 'yaml'
  | 'toml'
  | 'ini'
  | 'csv'
  | 'tsv'
  | null;

const EXT_MAP: Record<string, Format> = {
  '.json': 'json',
  '.jsonl': 'jsonl',
  '.ndjson': 'jsonl',
  '.xml': 'xml',
  '.svg': 'xml',
  '.xhtml': 'xml',
  '.xsl': 'xml',
  '.xslt': 'xml',
  '.rss': 'xml',
  '.atom': 'xml',
  '.plist': 'xml',
  '.html': 'html',
  '.htm': 'html',
  '.md': 'markdown',
  '.markdown': 'markdown',
  '.mkd': 'markdown',
  '.yaml': 'yaml',
  '.yml': 'yaml',
  '.toml': 'toml',
  '.ini': 'ini',
  '.cfg': 'ini',
  '.conf': 'ini',
  '.properties': 'ini',
  '.csv': 'csv',
  '.tsv': 'tsv',
};

const CONTENT_TYPE_MAP: Record<string, Format> = {
  'application/json': 'json',
  'text/json': 'json',
  'application/x-ndjson': 'jsonl',
  'application/jsonl': 'jsonl',
  'application/x-jsonlines': 'jsonl',
  'application/xml': 'xml',
  'text/xml': 'xml',
  'application/rss+xml': 'xml',
  'application/atom+xml': 'xml',
  'image/svg+xml': 'xml',
  'text/html': 'html',
  'application/xhtml+xml': 'html',
  'text/markdown': 'markdown',
  'text/x-markdown': 'markdown',
  'text/yaml': 'yaml',
  'text/x-yaml': 'yaml',
  'application/x-yaml': 'yaml',
  'application/toml': 'toml',
  'text/csv': 'csv',
  'text/tab-separated-values': 'tsv',
};

function getFormatFromUrl(url: string): Format {
  try {
    const pathname = new URL(url).pathname;
    const match = pathname.match(/(\.\w+)$/);
    if (match) {
      return EXT_MAP[match[1].toLowerCase()] ?? null;
    }
  } catch {
    // ignore
  }
  return null;
}

function getFormatFromContentType(contentType: string | null): Format {
  if (!contentType) return null;
  const mime = contentType.split(';')[0].trim().toLowerCase();
  if (mime.endsWith('+json')) return 'json';
  if (mime.endsWith('+xml')) return 'xml';
  return CONTENT_TYPE_MAP[mime] ?? null;
}

function sniffContent(text: string): Format {
  const trimmed = text.trim();

  // JSON
  if (
    (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
    (trimmed.startsWith('[') && trimmed.endsWith(']'))
  ) {
    try {
      JSON.parse(trimmed);
      return 'json';
    } catch {
      // not JSON
    }
  }

  // JSONL — multiple JSON objects, one per line
  const lines = trimmed.split('\n');
  if (lines.length >= 2) {
    const firstFew = lines.slice(0, 5);
    const allJsonObjects = firstFew.every((line) => {
      const l = line.trim();
      if (!l) return true; // skip blank lines
      try {
        const parsed = JSON.parse(l);
        return typeof parsed === 'object' && parsed !== null;
      } catch {
        return false;
      }
    });
    if (allJsonObjects && firstFew.filter((l) => l.trim()).length >= 2) {
      return 'jsonl';
    }
  }

  // XML
  if (trimmed.startsWith('<?xml') || trimmed.startsWith('<!DOCTYPE')) {
    return 'xml';
  }
  if (/^<[a-zA-Z][\s\S]*>[\s\S]*<\/[a-zA-Z]/.test(trimmed)) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(trimmed, 'text/xml');
    if (!doc.querySelector('parsererror')) {
      return 'xml';
    }
  }

  // TOML — has [section] headers and key = value pairs
  if (/^\[[\w.-]+\]/m.test(trimmed) && /^[\w.-]+\s*=/m.test(trimmed)) {
    return 'toml';
  }

  // INI — has [section] headers and key=value (no quotes around section names typically)
  if (/^\[[\w\s.-]+\]\s*$/m.test(trimmed) && /^[\w.-]+\s*=\s*.+/m.test(trimmed)) {
    // Distinguish from TOML: INI values are typically unquoted or simple
    if (!/^\[\[/.test(trimmed)) {
      return 'ini';
    }
  }

  // YAML (heuristic: has key: value pairs, starts with ---, or has common YAML structures)
  if (trimmed.startsWith('---') || /^[\w.-]+\s*:[ \t]/m.test(trimmed)) {
    try {
      const result = yaml.load(trimmed);
      if (result !== null && typeof result === 'object') {
        return 'yaml';
      }
    } catch {
      // not YAML
    }
  }

  return null;
}

/**
 * Detect the format of raw text content shown in the browser.
 * Uses URL extension, content-type meta tag, and content sniffing.
 */
export function detectFormat(
  url: string,
  contentType: string | null,
  text: string,
): Format {
  return (
    getFormatFromContentType(contentType) ??
    getFormatFromUrl(url) ??
    sniffContent(text)
  );
}
