import { defineConfig } from 'wxt';
import { FRAME_DOMAINS, hostPatterns } from './lib/sites';

const SHORTCUT = 'Alt+Shift+S';

// See https://wxt.dev/api/config.html
export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: ({ browser }) => ({
    name: 'ScreenBoo',
    description: 'Your AI chats in a sidebar: ChatGPT, Claude and Gemini next to any page.',
    permissions: [
      'storage',
      'declarativeNetRequest',
      'scripting',
      'activeTab',
      'contextMenus',
      // Firefox uses sidebar_action, which needs no permission.
      ...(browser === 'firefox' ? [] : ['sidePanel']),
    ],
    // Needed so the chat sites can load in the panel with your existing sign-ins.
    host_permissions: hostPatterns(FRAME_DOMAINS),
    // Asked for the first time you send a page from the panel, not at install.
    optional_host_permissions: ['<all_urls>'],
    action: {
      default_title: 'Open ScreenBoo',
    },
    commands:
      browser === 'firefox'
        ? {
            _execute_sidebar_action: {
              suggested_key: { default: SHORTCUT },
              description: 'Open ScreenBoo',
            },
          }
        : {
            // With openPanelOnActionClick, running the action opens the side panel.
            _execute_action: {
              suggested_key: { default: SHORTCUT },
              description: 'Open ScreenBoo',
            },
          },
  }),
});
