/**
 * Full-page screenshots: scroll through the page and capture it one screen at a
 * time. The result is a list of screen-sized images, not one tall image, because
 * chat sites shrink very tall images until the text can't be read.
 */
import { captureTab } from './screenCapture';

/** Cap, so a very long page doesn't turn into dozens of uploads. */
export const MAX_FULL_PAGE_SHOTS = 8;

/** Chrome allows about two tab captures per second. */
const CAPTURE_GAP_MS = 600;

interface ScrollInfo {
  /** Total scrollable height in CSS pixels. */
  height: number;
  /** Visible height of the scrolling area in CSS pixels. */
  viewport: number;
  /** True when the whole page scrolls, false for a box inside the page. */
  isDocument: boolean;
}

// ---- These run inside the page (executeScript), so they must be self-contained. ----

type PageState = {
  scroller: Element;
  startTop: number;
  hidden: { el: HTMLElement; visibility: string }[];
};

/**
 * Finds what actually scrolls. Many web apps (Google Drive, Gmail, dashboards)
 * scroll a box inside the page, while the page itself moves only a few pixels.
 * Each candidate is scored by how much of the screen it covers times how far it
 * can scroll, and must really move when nudged.
 */
function pagePrepare(): ScrollInfo | null {
  const screenArea = innerWidth * innerHeight;
  const root = document.scrollingElement ?? document.documentElement;

  const visibleArea = (el: Element) => {
    if (el === root) return screenArea;
    const r = el.getBoundingClientRect();
    const w = Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0));
    const h = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
    return w * h;
  };
  const range = (el: Element) =>
    el === root ? el.scrollHeight - innerHeight : el.scrollHeight - el.clientHeight;
  const moves = (el: Element) => {
    const before = el.scrollTop;
    el.scrollTop = before + 1;
    const moved = el.scrollTop !== before;
    el.scrollTop = before;
    return moved || before > 0;
  };

  const candidates: Element[] = [root];
  for (const el of document.querySelectorAll<HTMLElement>('body *')) {
    if (el.scrollHeight <= el.clientHeight + 20) continue;
    const overflow = getComputedStyle(el).overflowY;
    if (overflow === 'auto' || overflow === 'scroll' || overflow === 'overlay') candidates.push(el);
  }

  const scored = candidates
    .map((el) => ({ el, area: visibleArea(el), range: range(el) }))
    // Big enough to matter, with real content to scroll through.
    .filter((c) => c.range > 20 && c.area >= screenArea * 0.15)
    .sort((a, b) => b.area * b.range - a.area * a.range);
  const scroller = scored.find((c) => moves(c.el))?.el;
  if (!scroller) return null;

  (window as unknown as { __screenboo?: PageState }).__screenboo = {
    scroller,
    startTop: scroller.scrollTop,
    hidden: [],
  };
  const isDocument = scroller === root;
  return {
    height: scroller.scrollHeight,
    viewport: isDocument ? innerHeight : scroller.clientHeight,
    isDocument,
  };
}

/** Scrolls to `top` and returns where it really ended up. */
function pageScrollTo(top: number, hideFixed: boolean): number {
  const state = (window as unknown as { __screenboo?: PageState }).__screenboo;
  if (!state) return 0;

  // After the first shot, hide small sticky bars and pop-ups so they don't repeat.
  // Never hide anything that holds the scrolling area: some apps pin their whole layout.
  if (hideFixed && state.hidden.length === 0) {
    const screenArea = innerWidth * innerHeight;
    for (const el of document.querySelectorAll<HTMLElement>('body *')) {
      const position = getComputedStyle(el).position;
      if (position !== 'fixed' && position !== 'sticky') continue;
      if (el.contains(state.scroller)) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width * rect.height > screenArea * 0.3) continue;
      state.hidden.push({ el, visibility: el.style.visibility });
      el.style.visibility = 'hidden';
    }
  }
  state.scroller.scrollTo({ top, behavior: 'instant' as ScrollBehavior });
  return state.scroller.scrollTop;
}

function pageRestore() {
  const state = (window as unknown as { __screenboo?: PageState }).__screenboo;
  if (!state) return;
  for (const { el, visibility } of state.hidden) el.style.visibility = visibility;
  state.scroller.scrollTo({ top: state.startTop, behavior: 'instant' as ScrollBehavior });
  delete (window as unknown as { __screenboo?: PageState }).__screenboo;
}

// ---- Panel side ----

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function run<Args extends unknown[], Result>(
  tabId: number,
  func: (...args: Args) => Result,
  ...args: Args
): Promise<Result> {
  const [result] = await browser.scripting.executeScript({ target: { tabId }, func, args });
  return result?.result as Result;
}

/** Keeps only the bottom `keepRatio` of an image (for the last, overlapping shot). */
async function cropBottom(image: Blob, keepRatio: number): Promise<Blob> {
  const bitmap = await createImageBitmap(image);
  const keep = Math.max(1, Math.round(bitmap.height * keepRatio));
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = keep;
  canvas
    .getContext('2d')!
    .drawImage(bitmap, 0, bitmap.height - keep, bitmap.width, keep, 0, 0, bitmap.width, keep);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('crop failed'))), 'image/png'),
  );
}

export interface FullPageResult {
  images: Blob[];
  /** True if the page was longer than MAX_FULL_PAGE_SHOTS screens. */
  cutShort: boolean;
}

/** Captures the whole page in the given tab, top to bottom, then scrolls back. */
export async function captureFullPage(
  tabId: number,
  windowId: number,
  onProgress?: (done: number, total: number) => void,
): Promise<FullPageResult> {
  const info = await run(tabId, pagePrepare);
  // Nothing to scroll: one normal screenshot is the whole page.
  if (!info || info.height <= info.viewport) {
    return { images: [await captureTab(windowId)], cutShort: false };
  }

  const needed = Math.ceil(info.height / info.viewport);
  const total = Math.min(needed, MAX_FULL_PAGE_SHOTS);
  const images: Blob[] = [];
  let previousTop = -1;

  try {
    for (let i = 0; i < total; i++) {
      const top = await run(tabId, pageScrollTo, i * info.viewport, i > 0);
      if (top === previousTop) break; // reached the bottom early
      await wait(i === 0 ? 150 : CAPTURE_GAP_MS); // let lazy content draw; respect the rate limit
      let shot = await captureTab(windowId);
      // The last screen usually overlaps the one before; keep only the new part.
      // (Only for whole pages: a box inside the page isn't the full screenshot height.)
      if (info.isDocument && previousTop >= 0 && top - previousTop < info.viewport) {
        shot = await cropBottom(shot, (top - previousTop) / info.viewport);
      }
      images.push(shot);
      previousTop = top;
      onProgress?.(images.length, total);
    }
  } finally {
    await run(tabId, pageRestore);
  }
  return { images, cutShort: needed > total };
}
