import { handleContextMenuClick, rebuildContextMenus } from '@/lib/contextMenus';
import { installFrameRules } from '@/lib/frameRules';
import { promptsItem } from '@/lib/storage';

export default defineBackground(() => {
  console.log('[screenboo] background started', { id: browser.runtime.id });

  const setupFrameRules = () =>
    installFrameRules().catch((error) =>
      console.error('[screenboo] could not install frame rules', error),
    );
  // Runs on install and update too, so the rules always match the current sites list.
  setupFrameRules();

  // Right-click menu, kept in step with the saved prompts.
  promptsItem.getValue().then(rebuildContextMenus);
  promptsItem.watch(rebuildContextMenus);
  browser.contextMenus.onClicked.addListener(handleContextMenuClick);

  if (import.meta.env.FIREFOX) {
    setupFirefoxSidebar();
  } else {
    setupChromeSidePanel();
  }
});

/** Chrome: clicking the toolbar icon opens the side panel. */
function setupChromeSidePanel() {
  browser.sidePanel
    .setPanelBehavior({ openPanelOnActionClick: true })
    .catch((error) => console.error('[screenboo] could not set panel behavior', error));
}

/** Firefox has no side panel API, it uses sidebar_action instead. */
function setupFirefoxSidebar() {
  // Firefox builds use MV2, where the toolbar button is browserAction.
  const firefox = browser as unknown as {
    browserAction?: { onClicked: { addListener(cb: () => void): void } };
    action?: { onClicked: { addListener(cb: () => void): void } };
    sidebarAction: { toggle(): Promise<void> };
  };
  const toolbarButton = firefox.action ?? firefox.browserAction;
  toolbarButton?.onClicked.addListener(() => {
    firefox.sidebarAction.toggle();
  });
}
