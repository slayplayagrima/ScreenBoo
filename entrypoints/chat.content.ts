import { clickSend, findInput, setInputText, waitFor } from '@/lib/composer';
import { FRAME_SOURCE, isPanelMessage, type FrameMessage } from '@/lib/messages';
import { CHAT_DOMAINS, findSiteByHost, hostPatterns, type ChatSite } from '@/lib/sites';

/**
 * Runs inside the chat sites. When the site is shown in the ScreenBoo panel, it
 * listens for text from the panel, types it into the message box and sends it.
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

    const panelOrigin = new URL(browser.runtime.getURL('/')).origin;

    window.addEventListener('message', async (event) => {
      // Only the ScreenBoo panel may talk to us.
      if (event.origin !== panelOrigin || !isPanelMessage(event.data)) return;
      const message = event.data;
      const reply = (response: FrameMessage) =>
        (event.source as Window | null)?.postMessage(response, event.origin);

      if (message.type === 'ping') {
        reply({ source: FRAME_SOURCE, type: 'pong', id: message.id });
        return;
      }

      if (message.type === 'send') {
        const result = await fillAndSend(site, message.text, message.autoSend);
        reply({ source: FRAME_SOURCE, type: 'result', id: message.id, ...result });
      }
    });
  },
});

async function fillAndSend(site: ChatSite, text: string, autoSend: boolean) {
  const input = await waitFor(() => findInput(site.inputSelectors), 8000);
  if (!input || !setInputText(input, text)) {
    return { ok: false as const, error: 'no-input' as const };
  }
  if (!autoSend) return { ok: true as const, sent: false };

  const clicked = await clickSend(site.sendSelectors, input);
  return { ok: true as const, sent: clicked };
}
