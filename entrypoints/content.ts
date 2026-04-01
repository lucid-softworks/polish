import { detectFormat } from '@/utils/detect';
import { formatContent, type ParsedTable, type FormatResult } from '@/utils/formatters';
import '@/assets/content.css';

/** Safely parse an HTML string into DOM nodes without using innerHTML */
function parseHtmlToNodes(html: string): DocumentFragment {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const fragment = document.createDocumentFragment();
  while (doc.body.firstChild) {
    fragment.appendChild(doc.body.firstChild);
  }
  return fragment;
}

function el(
  tag: string,
  attrs?: Record<string, string>,
  children?: (Node | string)[],
): HTMLElement {
  const node = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      node.setAttribute(k, v);
    }
  }
  if (children) {
    for (const child of children) {
      node.appendChild(
        typeof child === 'string' ? document.createTextNode(child) : child,
      );
    }
  }
  return node;
}

export default defineContentScript({
  matches: ['<all_urls>'],
  runAt: 'document_idle',
  main() {
    // Only act on pages that display raw text (browsers wrap it in <pre> inside <body>)
    const pre = document.querySelector('body > pre:first-child');
    if (!pre) return;

    // Ensure the page is mostly just a <pre> block (raw text view)
    const body = document.body;
    const hasOnlyPre =
      body.children.length <= 2 && // Chrome adds a highlighting div sometimes
      pre.textContent !== null;

    if (!hasOnlyPre) return;

    const rawText = pre.textContent!;
    if (rawText.length === 0) return;

    // Try to get content-type from meta or response headers
    const contentTypeMeta = document.querySelector(
      'meta[http-equiv="Content-Type"]',
    );
    const contentType = contentTypeMeta?.getAttribute('content') ?? null;

    const format = detectFormat(window.location.href, contentType, rawText);
    if (!format) return;

    try {
      const result = formatContent(format, rawText);
      const { html, label, table, copyText } = result;

      // Replace page content
      document.title = `${label} - ${document.title || window.location.pathname.split('/').pop()}`;

      while (body.firstChild) body.removeChild(body.firstChild);
      body.classList.add('polished-root');

      // Toolbar
      const hasCollapsible = ['json', 'jsonl', 'xml', 'yaml', 'toml', 'ini'].includes(format);

      const toolbarLeft = el('div', { class: 'pl-toolbar-left' }, [
        el('span', { class: 'pl-badge' }, [label]),
      ]);

      if (table) {
        const metaSpan = el('span', { class: 'pl-meta', id: 'pl-meta' }, [
          `${table.rows.length} rows \u00D7 ${table.header.length} columns`,
        ]);
        toolbarLeft.appendChild(metaSpan);
      }

      const actions = el('div', { class: 'pl-actions' });

      if (hasCollapsible) {
        actions.appendChild(
          el('button', { class: 'pl-btn', id: 'pl-collapse-all', title: 'Collapse all' }, ['Collapse All']),
        );
        actions.appendChild(
          el('button', { class: 'pl-btn', id: 'pl-expand-all', title: 'Expand all' }, ['Expand All']),
        );
      }

      actions.appendChild(
        el('button', { class: 'pl-btn', id: 'pl-copy', title: 'Copy formatted' }, ['Copy']),
      );
      actions.appendChild(
        el('button', { class: 'pl-btn', id: 'pl-raw', title: 'View raw' }, ['Raw']),
      );

      const toolbar = el('div', { class: 'pl-toolbar' }, [toolbarLeft, actions]);
      body.appendChild(toolbar);

      // Measure toolbar height and set CSS var for sticky table headers
      const toolbarHeight = toolbar.getBoundingClientRect().height;
      document.documentElement.style.setProperty(
        '--pl-toolbar-height',
        `${toolbarHeight}px`,
      );

      // Content
      const container = el('div', {
        class: table ? 'pl-table-container' : 'pl-container',
      });
      container.appendChild(parseHtmlToNodes(html));
      body.appendChild(container);

      // Raw view (hidden by default)
      const rawContainer = document.createElement('pre');
      rawContainer.className = 'pl-raw-content';
      rawContainer.textContent = rawText;
      rawContainer.style.display = 'none';
      body.appendChild(rawContainer);

      // Measure first header row for sticky offset
      const firstHeaderRow = container.querySelector<HTMLElement>(
        '.pl-table thead tr:first-child th',
      );
      if (firstHeaderRow) {
        const headerRowHeight = firstHeaderRow.getBoundingClientRect().height;
        document.documentElement.style.setProperty(
          '--pl-header-row-height',
          `${headerRowHeight}px`,
        );
      }

      // ── Interactive features ──
      setupCollapseToggles(container);
      setupTableInteractions(container);

      // ── Event listeners ──
      let showingRaw = false;

      document.getElementById('pl-copy')!.addEventListener('click', () => {
        let textToCopy: string;
        if (showingRaw) {
          textToCopy = rawText;
        } else if (table) {
          textToCopy = copyTableData(table, container);
        } else {
          textToCopy = copyText;
        }
        navigator.clipboard.writeText(textToCopy);
        const btn = document.getElementById('pl-copy')!;
        btn.textContent = 'Copied!';
        setTimeout(() => (btn.textContent = 'Copy'), 1500);
      });

      document.getElementById('pl-raw')!.addEventListener('click', () => {
        showingRaw = !showingRaw;
        container.style.display = showingRaw ? 'none' : '';
        rawContainer.style.display = showingRaw ? '' : 'none';
        document.getElementById('pl-raw')!.textContent = showingRaw
          ? 'Formatted'
          : 'Raw';
      });

      if (hasCollapsible) {
        document.getElementById('pl-collapse-all')!.addEventListener('click', () => {
          container.querySelectorAll<HTMLElement>('.pl-collapsible').forEach((el) => {
            el.classList.add('pl-collapsed');
          });
          container.querySelectorAll<HTMLElement>('.pl-toggle').forEach((el) => {
            el.classList.add('pl-closed');
          });
          container.querySelectorAll<HTMLElement>('.pl-preview').forEach((el) => {
            el.style.display = '';
          });
        });

        document.getElementById('pl-expand-all')!.addEventListener('click', () => {
          container.querySelectorAll<HTMLElement>('.pl-collapsible').forEach((el) => {
            el.classList.remove('pl-collapsed');
          });
          container.querySelectorAll<HTMLElement>('.pl-toggle').forEach((el) => {
            el.classList.remove('pl-closed');
          });
          container.querySelectorAll<HTMLElement>('.pl-preview').forEach((el) => {
            el.style.display = 'none';
          });
        });
      }

      // Notify the background/popup that we prettified this page
      browser.runtime.sendMessage({ type: 'prettified', format: label });
    } catch {
      // If formatting fails, leave the page as-is
    }
  },
});

function copyTableData(table: ParsedTable, container: HTMLElement): string {
  const { header, rows, delimiter } = table;

  function escapeCell(value: string): string {
    if (value.includes(delimiter) || value.includes('"') || value.includes('\n')) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  }

  // Get visible row indices from the DOM
  const visibleIndices = new Set<number>();
  const bodyRows = container.querySelectorAll<HTMLTableRowElement>('.pl-table tbody tr');
  for (const row of bodyRows) {
    if (row.style.display !== 'none') {
      visibleIndices.add(parseInt(row.dataset.row ?? '-1', 10));
    }
  }

  const lines: string[] = [header.map(escapeCell).join(delimiter)];
  for (let i = 0; i < rows.length; i++) {
    if (visibleIndices.has(i)) {
      lines.push(rows[i].map(escapeCell).join(delimiter));
    }
  }

  return lines.join('\n');
}

function setupTableInteractions(container: HTMLElement) {
  const table = container.querySelector<HTMLTableElement>('.pl-table');
  if (!table) return;

  const tbody = table.querySelector('tbody');
  if (!tbody) return;

  const allRows = Array.from(tbody.querySelectorAll('tr'));

  // ── Sorting ──
  type SortDir = 'asc' | 'desc' | null;
  let sortCol = -1;
  let sortDir: SortDir = null;

  function naturalCompare(a: string, b: string): number {
    const na = parseFloat(a);
    const nb = parseFloat(b);
    if (!isNaN(na) && !isNaN(nb)) return na - nb;
    return a.localeCompare(b, undefined, { sensitivity: 'base' });
  }

  function applySort() {
    const rows = getFilteredRows();

    if (sortCol < 0 || sortDir === null) {
      for (const row of allRows) row.remove();
      for (const row of allRows) {
        if (rows.includes(row)) tbody.appendChild(row);
      }
      return;
    }

    rows.sort((a, b) => {
      const aText = a.cells[sortCol]?.textContent ?? '';
      const bText = b.cells[sortCol]?.textContent ?? '';
      const cmp = naturalCompare(aText, bText);
      return sortDir === 'desc' ? -cmp : cmp;
    });

    for (const row of rows) {
      tbody.appendChild(row);
    }
  }

  function getFilteredRows(): HTMLTableRowElement[] {
    return allRows.filter((r) => r.style.display !== 'none');
  }

  const headerCells = table.querySelectorAll<HTMLTableCellElement>(
    'thead tr:first-child th',
  );

  headerCells.forEach((th) => {
    th.addEventListener('click', () => {
      const col = parseInt(th.dataset.col ?? '-1', 10);
      if (col < 0) return;

      if (sortCol === col) {
        sortDir = sortDir === 'asc' ? 'desc' : sortDir === 'desc' ? null : 'asc';
      } else {
        sortCol = col;
        sortDir = 'asc';
      }

      headerCells.forEach((h) => {
        const icon = h.querySelector('.pl-sort-icon');
        if (!icon) return;
        const c = parseInt(h.dataset.col ?? '-1', 10);
        if (c === sortCol && sortDir) {
          icon.textContent = sortDir === 'asc' ? ' \u25B2' : ' \u25BC';
          h.classList.add('pl-sorted');
        } else {
          icon.textContent = '';
          h.classList.remove('pl-sorted');
        }
      });

      applySort();
    });
  });

  // ── Filtering ──
  const filterInputs = table.querySelectorAll<HTMLInputElement>('.pl-filter-input');

  function applyFilters() {
    const filters: { col: number; query: string }[] = [];
    filterInputs.forEach((input) => {
      const query = input.value.toLowerCase().trim();
      if (query) {
        filters.push({ col: parseInt(input.dataset.col ?? '0', 10), query });
      }
    });

    for (const row of allRows) {
      let visible = true;
      for (const f of filters) {
        const cell = row.cells[f.col]?.textContent?.toLowerCase() ?? '';
        if (!cell.includes(f.query)) {
          visible = false;
          break;
        }
      }
      row.style.display = visible ? '' : 'none';
    }

    if (sortDir !== null) applySort();

    const meta = document.getElementById('pl-meta');
    if (meta) {
      const visibleCount = allRows.filter((r) => r.style.display !== 'none').length;
      const totalCount = allRows.length;
      const colCount = headerCells.length;
      meta.textContent = filters.length > 0
        ? `${visibleCount} of ${totalCount} rows \u00D7 ${colCount} columns`
        : `${totalCount} rows \u00D7 ${colCount} columns`;
    }
  }

  filterInputs.forEach((input) => {
    input.addEventListener('input', applyFilters);
  });
}

function setupCollapseToggles(container: HTMLElement) {
  container.querySelectorAll<HTMLElement>('.pl-preview').forEach((el) => {
    el.style.display = 'none';
  });

  container.addEventListener('click', (e) => {
    const toggle = (e.target as HTMLElement).closest('.pl-toggle');
    if (!toggle) return;

    const targetId = toggle.getAttribute('data-target');
    if (!targetId) return;

    const collapsible = document.getElementById(targetId);
    if (!collapsible) return;

    const isCollapsed = collapsible.classList.toggle('pl-collapsed');
    toggle.classList.toggle('pl-closed', isCollapsed);

    const preview = toggle.nextElementSibling;
    if (preview?.classList.contains('pl-preview')) {
      preview.setAttribute('style', isCollapsed ? '' : 'display:none');
    }
  });
}
