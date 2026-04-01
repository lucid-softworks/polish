import * as yaml from 'js-yaml';
import { parse as parseToml } from 'smol-toml';
import { marked } from 'marked';
import type { Format } from './detect';

let collapseId = 0;
function nextId(): string {
  return `pl-c-${collapseId++}`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── JSON (collapsible tree) ──

function jsonValueToHtml(value: unknown, indent: number): string {
  const pad = '  '.repeat(indent);
  const padInner = '  '.repeat(indent + 1);

  if (value === null) {
    return `<span class="pl-null">null</span>`;
  }

  if (typeof value === 'boolean') {
    return `<span class="pl-boolean">${value}</span>`;
  }

  if (typeof value === 'number') {
    return `<span class="pl-number">${value}</span>`;
  }

  if (typeof value === 'string') {
    return `<span class="pl-string">${escapeHtml(JSON.stringify(value))}</span>`;
  }

  if (Array.isArray(value)) {
    if (value.length === 0) return '[]';

    const id = nextId();
    const preview = `<span class="pl-preview">${value.length} items</span>`;
    let html = `<span class="pl-toggle" data-target="${id}">` +
      `<span class="pl-arrow">&#9660;</span>[</span>${preview}\n`;
    html += `<span class="pl-collapsible" id="${id}">`;

    for (let i = 0; i < value.length; i++) {
      html += padInner + jsonValueToHtml(value[i], indent + 1);
      if (i < value.length - 1) html += ',';
      html += '\n';
    }

    html += `${pad}]</span>`;
    return html;
  }

  if (typeof value === 'object') {
    const keys = Object.keys(value as Record<string, unknown>);
    if (keys.length === 0) return '{}';

    const id = nextId();
    const preview = `<span class="pl-preview">${keys.length} keys</span>`;
    let html = `<span class="pl-toggle" data-target="${id}">` +
      `<span class="pl-arrow">&#9660;</span>{</span>${preview}\n`;
    html += `<span class="pl-collapsible" id="${id}">`;

    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const v = (value as Record<string, unknown>)[k];
      html += padInner +
        `<span class="pl-key">${escapeHtml(JSON.stringify(k))}</span>: ` +
        jsonValueToHtml(v, indent + 1);
      if (i < keys.length - 1) html += ',';
      html += '\n';
    }

    html += `${pad}}</span>`;
    return html;
  }

  return escapeHtml(String(value));
}

function formatJson(text: string): string {
  collapseId = 0;
  const parsed = JSON.parse(text.trim());
  const html = jsonValueToHtml(parsed, 0);
  return `<pre class="pl-code">${html}</pre>`;
}

// ── XML (collapsible tree) ──

function xmlNodeToHtml(node: Node, indent: number): string {
  const pad = '  '.repeat(indent);

  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent?.trim();
    if (!text) return '';
    return `${pad}${escapeHtml(text)}\n`;
  }

  if (node.nodeType === Node.COMMENT_NODE) {
    return `${pad}<span class="pl-comment">&lt;!--${escapeHtml(node.textContent ?? '')}--&gt;</span>\n`;
  }

  if (node.nodeType === Node.PROCESSING_INSTRUCTION_NODE) {
    const pi = node as ProcessingInstruction;
    return `${pad}<span class="pl-comment">&lt;?${escapeHtml(pi.target)} ${escapeHtml(pi.data)}?&gt;</span>\n`;
  }

  if (node.nodeType !== Node.ELEMENT_NODE) return '';

  const el = node as Element;
  const tagName = el.tagName;
  let attrs = '';
  for (const attr of Array.from(el.attributes)) {
    attrs += ` <span class="pl-attr">${escapeHtml(attr.name)}</span>=<span class="pl-string">"${escapeHtml(attr.value)}"</span>`;
  }

  const children = Array.from(el.childNodes);
  const meaningfulChildren = children.filter(
    (c) => c.nodeType !== Node.TEXT_NODE || (c.textContent?.trim() ?? '') !== '',
  );

  // Self-closing or empty
  if (meaningfulChildren.length === 0) {
    return `${pad}&lt;<span class="pl-tag">${escapeHtml(tagName)}</span>${attrs} /&gt;\n`;
  }

  // Single text child — inline
  if (
    meaningfulChildren.length === 1 &&
    meaningfulChildren[0].nodeType === Node.TEXT_NODE
  ) {
    const text = meaningfulChildren[0].textContent?.trim() ?? '';
    return (
      `${pad}&lt;<span class="pl-tag">${escapeHtml(tagName)}</span>${attrs}&gt;` +
      `${escapeHtml(text)}` +
      `&lt;/<span class="pl-tag">${escapeHtml(tagName)}</span>&gt;\n`
    );
  }

  // Has element children — collapsible
  const id = nextId();
  const preview = `<span class="pl-preview">${meaningfulChildren.length} children</span>`;
  const openTag = `&lt;<span class="pl-tag">${escapeHtml(tagName)}</span>${attrs}&gt;`;
  const closeTag = `&lt;/<span class="pl-tag">${escapeHtml(tagName)}</span>&gt;`;

  let html = `${pad}<span class="pl-toggle" data-target="${id}">` +
    `<span class="pl-arrow">&#9660;</span>${openTag}</span>${preview}\n`;
  html += `<span class="pl-collapsible" id="${id}">`;

  for (const child of children) {
    html += xmlNodeToHtml(child, indent + 1);
  }

  html += `${pad}${closeTag}\n</span>`;
  return html;
}

function formatXml(text: string): string {
  collapseId = 0;
  const parser = new DOMParser();
  const doc = parser.parseFromString(text.trim(), 'text/xml');

  let html = '';

  // Check for XML declaration
  if (text.trim().startsWith('<?xml')) {
    const match = text.match(/<\?xml[^?]*\?>/);
    if (match) {
      html += `<span class="pl-comment">${escapeHtml(match[0])}</span>\n`;
    }
  }

  for (const child of Array.from(doc.childNodes)) {
    html += xmlNodeToHtml(child, 0);
  }

  return `<pre class="pl-code">${html}</pre>`;
}

// ── Markdown ──

function formatMarkdown(text: string): string {
  const html = marked.parse(text.trim(), { async: false }) as string;
  return `<div class="pl-markdown">${html}</div>`;
}

// ── YAML (collapsible tree) ──

function yamlValueToHtml(value: unknown, indent: number): string {
  const pad = '  '.repeat(indent);
  const padInner = '  '.repeat(indent + 1);

  if (value === null || value === undefined) {
    return `<span class="pl-null">null</span>`;
  }

  if (typeof value === 'boolean') {
    return `<span class="pl-boolean">${value}</span>`;
  }

  if (typeof value === 'number') {
    return `<span class="pl-number">${value}</span>`;
  }

  if (typeof value === 'string') {
    return `<span class="pl-string">${escapeHtml(value)}</span>`;
  }

  if (Array.isArray(value)) {
    if (value.length === 0) return '[]';

    const id = nextId();
    const preview = `<span class="pl-preview">${value.length} items</span>`;
    let html = `<span class="pl-toggle pl-toggle-yaml" data-target="${id}">` +
      `<span class="pl-arrow">&#9660;</span></span>${preview}\n`;
    html += `<span class="pl-collapsible" id="${id}">`;

    for (const item of value) {
      if (typeof item === 'object' && item !== null && !Array.isArray(item)) {
        html += `${pad}- `;
        const keys = Object.keys(item as Record<string, unknown>);
        for (let j = 0; j < keys.length; j++) {
          const k = keys[j];
          const v = (item as Record<string, unknown>)[k];
          const prefix = j === 0 ? '' : `${padInner}  `;
          html += `${prefix}<span class="pl-key">${escapeHtml(k)}</span>: `;
          if (typeof v === 'object' && v !== null) {
            html += yamlValueToHtml(v, indent + 2);
          } else {
            html += yamlValueToHtml(v, indent + 1);
          }
          html += '\n';
        }
      } else {
        html += `${pad}- ${yamlValueToHtml(item, indent + 1)}\n`;
      }
    }

    html += `</span>`;
    return html;
  }

  if (typeof value === 'object') {
    const keys = Object.keys(value as Record<string, unknown>);
    if (keys.length === 0) return '{}';

    const id = nextId();
    const preview = `<span class="pl-preview">${keys.length} keys</span>`;
    let html = `<span class="pl-toggle pl-toggle-yaml" data-target="${id}">` +
      `<span class="pl-arrow">&#9660;</span></span>${preview}\n`;
    html += `<span class="pl-collapsible" id="${id}">`;

    for (const k of keys) {
      const v = (value as Record<string, unknown>)[k];
      html += `${pad}<span class="pl-key">${escapeHtml(k)}</span>: `;

      if (typeof v === 'object' && v !== null) {
        html += yamlValueToHtml(v, indent + 1);
      } else {
        html += yamlValueToHtml(v, indent);
      }
      html += '\n';
    }

    html += `</span>`;
    return html;
  }

  return escapeHtml(String(value));
}

function formatYaml(text: string): string {
  collapseId = 0;
  const parsed = yaml.load(text.trim());
  const html = yamlValueToHtml(parsed, 0);
  return `<pre class="pl-code">${html}</pre>`;
}

// ── TOML ──

function formatToml(text: string): string {
  collapseId = 0;
  const parsed = parseToml(text.trim());
  // Render TOML as a collapsible tree (same as JSON/YAML)
  const html = jsonValueToHtml(parsed, 0);
  return `<pre class="pl-code">${html}</pre>`;
}

function prettyToml(text: string): string {
  // Re-serialize as JSON for copy (TOML doesn't have a good JS serializer)
  const parsed = parseToml(text.trim());
  return JSON.stringify(parsed, null, 2);
}

// ── INI ──

interface IniData {
  [section: string]: Record<string, string>;
}

function parseIni(text: string): IniData {
  const result: IniData = {};
  let currentSection = '__global__';
  result[currentSection] = {};

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#') || line.startsWith(';')) continue;

    const sectionMatch = line.match(/^\[([^\]]+)\]$/);
    if (sectionMatch) {
      currentSection = sectionMatch[1].trim();
      if (!result[currentSection]) result[currentSection] = {};
      continue;
    }

    const kvMatch = line.match(/^([^=]+?)[\s]*=[\s]*(.*)$/);
    if (kvMatch) {
      result[currentSection][kvMatch[1].trim()] = kvMatch[2].trim();
    }
  }

  // Remove empty global section
  if (Object.keys(result['__global__']).length === 0) {
    delete result['__global__'];
  }

  return result;
}

function formatIni(text: string): string {
  collapseId = 0;
  const parsed = parseIni(text.trim());
  const html = jsonValueToHtml(parsed, 0);
  return `<pre class="pl-code">${html}</pre>`;
}

// ── JSONL / NDJSON ──

function formatJsonl(text: string): string {
  collapseId = 0;
  const lines = text.trim().split('\n').filter((l) => l.trim());
  const parsed = lines.map((l) => JSON.parse(l.trim()));

  let html = '';
  for (let i = 0; i < parsed.length; i++) {
    html += jsonValueToHtml(parsed[i], 0);
    if (i < parsed.length - 1) html += '\n';
  }

  return `<pre class="pl-code">${html}</pre>`;
}

function prettyJsonl(text: string): string {
  const lines = text.trim().split('\n').filter((l) => l.trim());
  return lines.map((l) => JSON.stringify(JSON.parse(l.trim()), null, 2)).join('\n\n');
}

// ── HTML ──

function prettyHtmlText(html: string): string {
  let formatted = '';
  let indent = 0;
  const parts = html.replace(/>\s*</g, '><').split(/(<[^>]+>)/);

  for (const part of parts) {
    if (!part.trim()) continue;

    if (part.match(/^<\//)) {
      indent--;
      formatted += '  '.repeat(Math.max(indent, 0)) + part + '\n';
    } else if (part.match(/^<(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)\b/i) || part.endsWith('/>')) {
      formatted += '  '.repeat(indent) + part + '\n';
    } else if (part.startsWith('<!') || part.startsWith('<?')) {
      formatted += '  '.repeat(indent) + part + '\n';
    } else if (part.startsWith('<')) {
      formatted += '  '.repeat(indent) + part + '\n';
      indent++;
    } else {
      formatted += '  '.repeat(indent) + part + '\n';
    }
  }
  return formatted;
}

function syntaxHighlightHtml(escaped: string): string {
  return escaped
    .replace(
      /(&lt;\/?)([\w:-]+)/g,
      '$1<span class="pl-tag">$2</span>',
    )
    .replace(
      /([\w:-]+)(=)(&quot;.*?&quot;)/g,
      '<span class="pl-attr">$1</span>$2<span class="pl-string">$3</span>',
    )
    .replace(
      /(&lt;!--[\s\S]*?--&gt;)/g,
      '<span class="pl-comment">$1</span>',
    )
    .replace(
      /(&lt;!DOCTYPE[\s\S]*?&gt;)/gi,
      '<span class="pl-comment">$1</span>',
    );
}

function formatHtml(text: string): string {
  const formatted = prettyHtmlText(text.trim());
  const escaped = escapeHtml(formatted);
  return `<pre class="pl-code">${syntaxHighlightHtml(escaped)}</pre>`;
}

// ── CSV / TSV ──

function parseCsvLine(line: string, delimiter: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        fields.push(current);
        current = '';
      } else {
        current += ch;
      }
    }
  }
  fields.push(current);
  return fields;
}

function formatCsv(text: string, delimiter: string): string {
  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length === 0) return `<pre>${escapeHtml(text)}</pre>`;

  const header = parseCsvLine(lines[0], delimiter);
  const rows = lines.slice(1).map((l) => parseCsvLine(l, delimiter));

  let html = '<table class="pl-table"><thead>';

  // Header row with sort buttons
  html += '<tr>';
  for (let i = 0; i < header.length; i++) {
    html += `<th data-col="${i}"><div class="pl-th-content">` +
      `<span class="pl-th-label">${escapeHtml(header[i])}</span>` +
      `<span class="pl-sort-icon"></span>` +
      `</div></th>`;
  }
  html += '</tr>';

  // Filter row
  html += '<tr class="pl-filter-row">';
  for (let i = 0; i < header.length; i++) {
    html += `<th><input class="pl-filter-input" data-col="${i}" type="text" placeholder="Filter..." /></th>`;
  }
  html += '</tr>';

  html += '</thead><tbody>';
  for (let r = 0; r < rows.length; r++) {
    html += `<tr data-row="${r}">`;
    for (let i = 0; i < header.length; i++) {
      html += `<td>${escapeHtml(rows[r][i] ?? '')}</td>`;
    }
    html += '</tr>';
  }
  html += '</tbody></table>';
  return html;
}

// ── Plain-text formatters (for copy) ──

function prettyJson(text: string): string {
  return JSON.stringify(JSON.parse(text.trim()), null, 2);
}

function prettyXmlText(node: Node, indent: number): string {
  const pad = '  '.repeat(indent);

  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent?.trim();
    return text ? `${pad}${text}\n` : '';
  }

  if (node.nodeType === Node.COMMENT_NODE) {
    return `${pad}<!--${node.textContent ?? ''}-->\n`;
  }

  if (node.nodeType === Node.PROCESSING_INSTRUCTION_NODE) {
    const pi = node as ProcessingInstruction;
    return `${pad}<?${pi.target} ${pi.data}?>\n`;
  }

  if (node.nodeType !== Node.ELEMENT_NODE) return '';

  const el = node as Element;
  let attrs = '';
  for (const attr of Array.from(el.attributes)) {
    attrs += ` ${attr.name}="${attr.value}"`;
  }

  const children = Array.from(el.childNodes);
  const meaningful = children.filter(
    (c) => c.nodeType !== Node.TEXT_NODE || (c.textContent?.trim() ?? '') !== '',
  );

  if (meaningful.length === 0) {
    return `${pad}<${el.tagName}${attrs} />\n`;
  }

  if (meaningful.length === 1 && meaningful[0].nodeType === Node.TEXT_NODE) {
    return `${pad}<${el.tagName}${attrs}>${meaningful[0].textContent?.trim()}</${el.tagName}>\n`;
  }

  let out = `${pad}<${el.tagName}${attrs}>\n`;
  for (const child of children) {
    out += prettyXmlText(child, indent + 1);
  }
  out += `${pad}</${el.tagName}>\n`;
  return out;
}

function prettyXml(text: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(text.trim(), 'text/xml');
  let out = '';
  if (text.trim().startsWith('<?xml')) {
    const match = text.match(/<\?xml[^?]*\?>/);
    if (match) out += match[0] + '\n';
  }
  for (const child of Array.from(doc.childNodes)) {
    out += prettyXmlText(child, 0);
  }
  return out;
}

function prettyYaml(text: string): string {
  const parsed = yaml.load(text.trim());
  return yaml.dump(parsed, { indent: 2, lineWidth: 120, sortKeys: true });
}

// ── Parsed table data (for copy without touching the DOM) ──

export interface ParsedTable {
  header: string[];
  rows: string[][];
  delimiter: string;
}

// ── Main dispatcher ──

export interface FormatResult {
  html: string;
  label: string;
  copyText: string;
  table?: ParsedTable;
}

export function formatContent(
  format: NonNullable<Format>,
  text: string,
): FormatResult {
  switch (format) {
    case 'json':
      return { html: formatJson(text), label: 'JSON', copyText: prettyJson(text) };
    case 'jsonl':
      return { html: formatJsonl(text), label: 'JSONL', copyText: prettyJsonl(text) };
    case 'xml':
      return { html: formatXml(text), label: 'XML', copyText: prettyXml(text) };
    case 'html':
      return { html: formatHtml(text), label: 'HTML', copyText: prettyHtmlText(text.trim()) };
    case 'markdown':
      return { html: formatMarkdown(text), label: 'Markdown', copyText: text.trim() };
    case 'yaml':
      return { html: formatYaml(text), label: 'YAML', copyText: prettyYaml(text) };
    case 'toml':
      return { html: formatToml(text), label: 'TOML', copyText: prettyToml(text) };
    case 'ini': {
      const parsed = parseIni(text.trim());
      return { html: formatIni(text), label: 'INI', copyText: JSON.stringify(parsed, null, 2) };
    }
    case 'csv': {
      const delimiter = ',';
      const lines = text.trim().split(/\r?\n/).filter(Boolean);
      const header = parseCsvLine(lines[0], delimiter);
      const rows = lines.slice(1).map((l) => parseCsvLine(l, delimiter));
      return { html: formatCsv(text, delimiter), label: 'CSV', copyText: '', table: { header, rows, delimiter } };
    }
    case 'tsv': {
      const delimiter = '\t';
      const lines = text.trim().split(/\r?\n/).filter(Boolean);
      const header = parseCsvLine(lines[0], delimiter);
      const rows = lines.slice(1).map((l) => parseCsvLine(l, delimiter));
      return { html: formatCsv(text, delimiter), label: 'TSV', copyText: '', table: { header, rows, delimiter } };
    }
  }
}
