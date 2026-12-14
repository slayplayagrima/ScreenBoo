/** Reading the page you're looking at, so it can be sent to the chat. */

export interface PageContent {
  title: string;
  url: string;
  text: string;
  selection: string;
}

/** Long pages are cut to this many characters so the chat box can take them. */
export const MAX_PAGE_CHARS = 15_000;

/** Runs inside the page. Must be self-contained: it's serialized by executeScript. */
function collectPage(maxChars: number): PageContent {
  const main = document.querySelector('main, article, [role="main"]') as HTMLElement | null;
  const raw = (main ?? document.body)?.innerText ?? '';
  const text = raw.replace(/\n{3,}/g, '\n\n').trim();
  return {
    title: document.title,
    url: location.href,
    text: text.length > maxChars ? `${text.slice(0, maxChars)}\n\n[...page cut short]` : text,
    selection: window.getSelection()?.toString().trim() ?? '',
  };
}

export async function getActiveTab() {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  return tab;
}

/**
 * Asks once for permission to read pages. Must be called straight from a click,
 * before any other await, or the browser refuses to show the prompt.
 */
export function requestPageAccess(): Promise<boolean> {
  return browser.permissions.request({ origins: ['<all_urls>'] });
}

export class PageReadError extends Error {}

export async function readPage(tabId: number): Promise<PageContent> {
  try {
    const [result] = await browser.scripting.executeScript({
      target: { tabId },
      func: collectPage,
      args: [MAX_PAGE_CHARS],
    });
    if (!result?.result) throw new Error('empty result');
    return result.result as PageContent;
  } catch {
    throw new PageReadError(
      "ScreenBoo can't read this page. Browser pages like chrome:// and the Web Store are off-limits.",
    );
  }
}
