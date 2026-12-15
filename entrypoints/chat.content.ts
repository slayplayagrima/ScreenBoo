import {
  attachImages,
  clickSend,
  findInput,
  getInputText,
  setInputText,
  waitFor,
  waitForUpload,
} from '@/lib/composer';
import {
  FRAME_SOURCE,
  SCREEN_REQUEST,
  isPanelMessage,
  type FrameMessage,
  type ScreenResponse,
} from '@/lib/messages';
import { dataUrlToFile, screenshotName } from '@/lib/screenCapture';
import { CHAT_DOMAINS, findSiteByHost, hostPatterns, type ChatSite } from '@/lib/sites';
import { screenAwareItem } from '@/lib/storage';

/**
 * Runs inside the chat sites. When the site is shown in the ScreenBoo panel, it
 * types and sends text from the panel, attaches screenshots, and in screen-aware
 * mode adds a picture of your screen to each message you send.
 */
export default defineContentScript({
  matches: hostPatterns(CHAT_DOMAINS),
  allFrames: true,
  runAt: 'document_idle',

  main() {
    // Only act inside a frame; a chat site opened in a normal tab is left alone.
    if (window.top === window) return;

    const site = findSiteByHost(location.hostname);
    if (!site) return;

    listenToPanel(site);
    watchForSends(site);
  },
});

function listenToPanel(site: ChatSite) {
  const panelOrigin = new URL(browser.runtime.getURL('/')).origin;

  window.addEventListener('message', async (event) => {
    // Only the ScreenBoo panel may talk to us.
    if (event.origin !== panelOrigin || !isPanelMessage(event.data)) return;
    const message = event.data;
    const reply = (response: FrameMessage) =>
      (event.source as Window | null)?.postMessage(response, event.origin);

    if (message.type === 'ping') {
      reply({ source: FRAME_SOURCE, type: 'pong', id: message.id });
    } else if (message.type === 'send') {
      const files = toFiles(message.images ?? [], message.imageNames ?? []);
      const result = await fillAndSend(site, message.text, message.autoSend, files);
      reply({ source: FRAME_SOURCE, type: 'result', id: message.id, ...result });
    } else if (message.type === 'attach') {
      const input = await waitFor(() => findInput(site.inputSelectors), 8000);
      const ok = !!input && attachImages(input, toFiles(message.images, message.names));
      reply(
        ok
          ? { source: FRAME_SOURCE, type: 'result', id: message.id, ok: true, sent: false }
          : { source: FRAME_SOURCE, type: 'result', id: message.id, ok: false, error: 'no-attach' },
      );
    }
  });
}

function toFiles(blobs: Blob[], names: string[]): File[] {
  return blobs.map(
    (blob, i) => new File([blob], names[i] ?? `image-${i + 1}.png`, { type: blob.type }),
  );
}

async function fillAndSend(site: ChatSite, text: string, autoSend: boolean, images: File[]) {
  const input = await waitFor(() => findInput(site.inputSelectors), 8000);
  if (!input || !setInputText(input, text)) {
    return { ok: false as const, error: 'no-input' as const };
  }

  // Text first, then the picture: many sites only enable send once there's text,
  // and keep it disabled while the picture uploads.
  if (images.length && attachImages(input, images)) await waitForUpload(site.sendSelectors);
  if (!autoSend) return { ok: true as const, sent: false };

  const clicked = await clickSend(site.sendSelectors, input);
  return { ok: true as const, sent: clicked };
}

/** Asks the panel for pictures of the screen. Resolves [] if none are available. */
async function requestScreen(): Promise<File[]> {
  try {
    const response = (await browser.runtime.sendMessage({ type: SCREEN_REQUEST })) as
      ScreenResponse | undefined;
    return (response?.dataUrls ?? []).map((url, i) => dataUrlToFile(url, screenshotName(i + 1)));
  } catch {
    return [];
  }
}

/**
 * Screen-aware mode: when you press Enter or click send yourself, hold the message
 * for a moment, attach a picture of your screen, then send it.
 */
function watchForSends(site: ChatSite) {
  let screenAware = false;
  let busy = false;
  screenAwareItem.getValue().then((value) => (screenAware = value));
  screenAwareItem.watch((value) => (screenAware = value));

  const sendWithScreen = async (input: HTMLElement) => {
    busy = true;
    try {
      const files = await requestScreen();
      // More pictures take longer to upload.
      if (attachImages(input, files)) await waitForUpload(site.sendSelectors, 800 * files.length);
      // Our own click is not a trusted event, so the listeners below let it through.
      await clickSend(site.sendSelectors, input);
    } finally {
      busy = false;
    }
  };

  // Only real presses and clicks by you count (isTrusted); our own are ignored.
  document.addEventListener(
    'keydown',
    (event) => {
      if (!screenAware || busy || !event.isTrusted) return;
      if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
      const input = findInput(site.inputSelectors);
      if (!input?.contains(event.target as Node) || !getInputText(input).trim()) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      sendWithScreen(input);
    },
    true,
  );

  document.addEventListener(
    'click',
    (event) => {
      if (!screenAware || busy || !event.isTrusted) return;
      const button = (event.target as Element | null)?.closest(site.sendSelectors.join(','));
      const input = findInput(site.inputSelectors);
      if (!button || !input) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      sendWithScreen(input);
    },
    true,
  );
}
