import { defineConfig } from 'wxt';

const SHORTCUT = 'Alt+Shift+S';

// See https://wxt.dev/api/config.html
export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: ({ browser }) => ({
    name: 'ScreenBoo',
    description: 'Your AI chats in a sidebar: ChatGPT, Claude and Gemini next to any page.',
    // Firefox uses sidebar_action, which needs no permission.
    permissions: browser === 'firefox' ? ['storage'] : ['storage', 'sidePanel'],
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
