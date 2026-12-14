import type { Browser } from 'wxt/browser';
import { readPage, type PageContent } from './pageContent';
import { needsPage, needsSelection, renderPrompt, type SavedPrompt } from './prompts';
import { pendingPromptItem, promptsItem } from './storage';

const ROOT_ID = 'screenboo';
const PROMPT_PREFIX = 'prompt:';

type Contexts = Browser.contextMenus.CreateProperties['contexts'];

let rebuilding = Promise.resolve();

/** Rebuilds the right-click menu: a "ScreenBoo" entry with one item per saved prompt. */
export function rebuildContextMenus(prompts: SavedPrompt[]) {
  // One rebuild at a time, otherwise two runs could create the same ids.
  rebuilding = rebuilding.then(() => createMenus(prompts)).catch(console.error);
  return rebuilding;
}

async function createMenus(prompts: SavedPrompt[]) {
  await browser.contextMenus.removeAll();
  browser.contextMenus.create({
    id: ROOT_ID,
    title: 'ScreenBoo',
    contexts: ['page', 'selection'] as Contexts,
  });
  for (const prompt of prompts) {
    browser.contextMenus.create({
      id: PROMPT_PREFIX + prompt.id,
      parentId: ROOT_ID,
      title: prompt.name,
      // Prompts that use the selection only show up when text is selected.
      contexts: (needsSelection(prompt.template)
        ? ['selection']
        : ['page', 'selection']) as Contexts,
    });
  }
}

/** Opens ScreenBoo's panel. Must run straight from the click, before any await. */
function openPanel(tab: Browser.tabs.Tab) {
  if (import.meta.env.FIREFOX) {
    (browser as unknown as { sidebarAction: { open(): Promise<void> } }).sidebarAction.open();
  } else {
    browser.sidePanel.open({ windowId: tab.windowId });
  }
}

export async function handleContextMenuClick(
  info: Browser.contextMenus.OnClickData,
  tab?: Browser.tabs.Tab,
) {
  const menuId = String(info.menuItemId);
  if (!tab?.id || !menuId.startsWith(PROMPT_PREFIX)) return;
  openPanel(tab);

  const prompts = await promptsItem.getValue();
  const prompt = prompts.find((p) => PROMPT_PREFIX + p.id === menuId);
  if (!prompt) return;

  try {
    let page: Partial<PageContent> = {
      title: tab.title,
      url: tab.url,
      selection: info.selectionText ?? '',
    };
    if (needsPage(prompt.template)) {
      // The menu click lets us read this one tab (activeTab), no extra permission needed.
      const full = await readPage(tab.id);
      page = { ...full, selection: info.selectionText || full.selection };
    }
    const text = renderPrompt(prompt.template, page);
    await pendingPromptItem.setValue({ text, createdAt: Date.now() });
  } catch (error) {
    console.error('[screenboo] context menu prompt failed', error);
  }
}
