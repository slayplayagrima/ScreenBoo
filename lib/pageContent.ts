/** Reading the page you're looking at, so it can be sent to the chat. */

export interface PageContent {
  title: string;
  url: string;
  text: string;
  selection: string;
  /** True when the page was longer than MAX_PAGE_CHARS and `text` was cut. */
  truncated: boolean;
}

/**
 * Up to this many characters of page text are typed into the chat box. Longer
 * pages are sent as an attached text file instead (see lib/promptInput.ts).
 */
export const MAX_PAGE_CHARS = 15_000;

/** Runs inside the page. Must be self-contained: it's serialized by executeScript. */
function collectPage(maxChars: number): PageContent {
  const main = document.querySelector('main, article, [role="main"]') as HTMLElement | null;
  const raw = (main ?? document.body)?.innerText ?? '';
  const text = raw.replace(/\n{3,}/g, '\n\n').trim();
  return {
    title: document.title,
    url: location.href,
    text: text.length > maxChars ? text.slice(0, maxChars) : text,
    selection: window.getSelection()?.toString().trim() ?? '',
    truncated: text.length > maxChars,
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

/**
 * Limit for the page text file (about 100,000 words). Large enough for long docs
 * and books' chapters, while staying under what Claude accepts in one message.
 */
export const MAX_TEXT_FILE_CHARS = 600_000;

interface FrameText {
  title: string;
  url: string;
  text: string;
}

/**
 * Runs inside the page and every frame in it. Reads all readable text, including
 * parts that scroll inside their own box and content far below, then adds text
 * that's on the page but hidden (collapsed sections, closed tabs) in its own section.
 * Must be self-contained: it's serialized by executeScript.
 */
function collectAllText(): FrameText {
  const body = document.body;
  const tidy = (text: string) =>
    text
      .replace(/[ \t]+/g, ' ')
      .replace(/\n\s*\n\s*\n+/g, '\n\n')
      .trim();
  const visible = tidy(body?.innerText ?? '');

  // Hidden text: text nodes inside elements that aren't rendered. Code and styles skipped.
  const skip = 'script, style, noscript, template, svg, canvas';
  const hiddenCache = new Map<Element, boolean>();
  const isHidden = (el: Element) => {
    let hidden = hiddenCache.get(el);
    if (hidden === undefined) {
      hidden = typeof el.checkVisibility === 'function' ? !el.checkVisibility() : false;
      hiddenCache.set(el, hidden);
    }
    return hidden;
  };
  const hiddenParts: string[] = [];
  let hiddenLength = 0;
  if (body) {
    const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node && hiddenLength < 100_000; node = walker.nextNode()) {
      const parent = node.parentElement;
      const text = node.textContent?.trim();
      if (!parent || !text || text.length < 3 || parent.closest(skip) || !isHidden(parent))
        continue;
      hiddenParts.push(text);
      hiddenLength += text.length;
    }
  }
  const hidden = tidy(hiddenParts.join('\n'));

  return {
    title: document.title,
    url: location.href,
    text: hidden
      ? `${visible}\n\n--- Hidden on the page (collapsed or in closed tabs) ---\n${hidden}`
      : visible,
  };
}

/**
 * All the text of the page in a tab, including text in frames on the page, as one
 * document. Used next to full-page screenshots, for the parts no screenshot shows.
 */
export async function readAllText(tabId: number): Promise<string> {
  const results = await browser.scripting.executeScript({
    target: { tabId, allFrames: true },
    func: collectAllText,
  });
  const frames = results
    .map((r) => r.result as FrameText | undefined)
    .filter((f): f is FrameText => !!f && f.text.length > 0);
  const [main, ...inner] = frames;
  if (!main) return '';

  let doc = `Page: ${main.title}\nURL: ${main.url}\n\n${main.text}`;
  for (const frame of inner) {
    doc += `\n\n--- Embedded frame: ${frame.title || frame.url} ---\n${frame.text}`;
  }
  return doc.length > MAX_TEXT_FILE_CHARS
    ? `${doc.slice(0, MAX_TEXT_FILE_CHARS)}\n\n[...text cut short]`
    : doc;
}
