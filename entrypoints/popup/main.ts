import './style.css';

const FORMATS = ['JSON', 'JSONL', 'XML', 'HTML', 'Markdown', 'YAML', 'TOML', 'INI', 'CSV', 'TSV'];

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

async function init() {
  const app = document.querySelector<HTMLDivElement>('#app')!;

  // Check current tab status
  let status: string | null = null;
  try {
    const [tab] = await browser.tabs.query({
      active: true,
      currentWindow: true,
    });
    if (tab?.id) {
      status = await browser.runtime.sendMessage({
        type: 'get-status',
        tabId: tab.id,
      });
    }
  } catch {
    // ignore
  }

  const statusEl = el('p', { class: 'status' });
  if (status) {
    statusEl.appendChild(document.createTextNode('This page was prettified as '));
    statusEl.appendChild(el('strong', {}, [status]));
    statusEl.appendChild(document.createTextNode('.'));
  } else {
    statusEl.textContent =
      'Navigate to a raw JSON, XML, Markdown, YAML, or CSV file to prettify it.';
  }

  const formatList = el(
    'ul',
    {},
    FORMATS.map((f) => el('li', {}, [f])),
  );

  const popup = el('div', { class: 'popup' }, [
    el('h1', {}, ['Polished']),
    statusEl,
    el('div', { class: 'formats' }, [
      el('h2', {}, ['Supported Formats']),
      formatList,
    ]),
  ]);

  app.appendChild(popup);
}

init();
