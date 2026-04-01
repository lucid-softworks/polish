import { defineConfig } from 'wxt';

export default defineConfig({
  manifest: {
    name: 'Polished',
    description:
      'Prettifies JSON, XML, Markdown, YAML, CSV, and more directly in your browser.',
    permissions: ['activeTab'],
    // Firefox needs webRequest to bypass its built-in JSON/XML viewers
    browser_specific_settings: {
      gecko: {
        id: 'polished@imlunahey',
        data_collection_permissions: {
          required: ['none'],
          optional: [],
        },
      },
    },
  },
  // Firefox-specific permission overrides
  hooks: {
    'build:manifestGenerated': (_wxt, manifest) => {
      if (manifest.manifest_version === 2) {
        // Firefox MV2: add webRequest + blocking
        manifest.permissions = [
          ...(manifest.permissions ?? []),
          'webRequest',
          'webRequestBlocking',
          '<all_urls>',
        ];
      }
    },
  },
});
