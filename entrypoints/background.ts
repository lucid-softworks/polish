export default defineBackground(() => {
  // Track which tabs have been prettified
  const prettifiedTabs = new Map<number, string>();

  browser.runtime.onMessage.addListener((message, sender) => {
    if (message.type === 'prettified' && sender.tab?.id) {
      prettifiedTabs.set(sender.tab.id, message.format);
    }
    if (message.type === 'get-status') {
      return Promise.resolve(prettifiedTabs.get(message.tabId) ?? null);
    }
  });

  // Clean up when tabs close
  browser.tabs.onRemoved.addListener((tabId) => {
    prettifiedTabs.delete(tabId);
  });

  // ── Firefox: intercept Content-Type headers to prevent built-in viewers ──
  // Firefox's built-in JSON/XML viewer takes over before content scripts run.
  // We rewrite the Content-Type to text/plain so our content script can handle it.
  const INTERCEPT_TYPES = [
    'application/json',
    'text/json',
    'text/xml',
    'application/xml',
    'application/rss+xml',
    'application/atom+xml',
    'text/yaml',
    'text/x-yaml',
    'application/x-yaml',
  ];

  if (typeof browser.webRequest !== 'undefined') {
    browser.webRequest.onHeadersReceived.addListener(
      (details) => {
        if (!details.responseHeaders) return;

        const headers = details.responseHeaders;
        for (const header of headers) {
          if (header.name.toLowerCase() !== 'content-type' || !header.value)
            continue;

          const mime = header.value.split(';')[0].trim().toLowerCase();
          if (
            INTERCEPT_TYPES.includes(mime) ||
            mime.endsWith('+json') ||
            mime.endsWith('+xml')
          ) {
            // Preserve charset if present, just swap the mime type
            header.value = header.value.replace(
              /^[^;]+/,
              'text/plain',
            );
          }
        }

        return { responseHeaders: headers };
      },
      { urls: ['<all_urls>'], types: ['main_frame'] },
      ['blocking', 'responseHeaders'],
    );
  }
});
