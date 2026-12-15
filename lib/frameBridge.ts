import {
  PANEL_SOURCE,
  isFrameMessage,
  newMessageId,
  type FrameMessage,
  type SendFailure,
} from './messages';
import type { Attachment } from './screenCapture';

export type SendResult =
  { ok: true; sent: boolean } | { ok: false; error: SendFailure | 'not-ready' };

/** Posts a message to the frame and waits for the reply with the same id. */
function request(
  frame: HTMLIFrameElement,
  message: Record<string, unknown> & { id: string },
  targetOrigin: string,
  timeoutMs: number,
): Promise<{ data: FrameMessage; origin: string } | null> {
  return new Promise((resolve) => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frame.contentWindow) return;
      if (!isFrameMessage(event.data) || event.data.id !== message.id) return;
      cleanup();
      resolve({ data: event.data, origin: event.origin });
    };
    const timer = setTimeout(() => {
      cleanup();
      resolve(null);
    }, timeoutMs);
    const cleanup = () => {
      clearTimeout(timer);
      window.removeEventListener('message', onMessage);
    };
    window.addEventListener('message', onMessage);
    frame.contentWindow?.postMessage({ source: PANEL_SOURCE, ...message }, targetOrigin);
  });
}

/**
 * Waits until ScreenBoo's script inside the frame answers, and returns the frame's
 * current origin. The ping carries no data, so sending it to any origin is safe.
 */
async function waitForFrame(frame: HTMLIFrameElement, timeoutMs = 15000): Promise<string | null> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const pong = await request(frame, { type: 'ping', id: newMessageId() }, '*', 500);
    if (pong) return pong.origin;
  }
  return null;
}

/** Sends a request once the frame is ready, and turns the reply into a SendResult. */
async function deliver(
  frame: HTMLIFrameElement,
  message: Record<string, unknown>,
): Promise<SendResult> {
  const origin = await waitForFrame(frame);
  if (!origin) return { ok: false, error: 'not-ready' };

  // The content goes only to the origin that just answered as a ScreenBoo chat frame.
  const reply = await request(frame, { ...message, id: newMessageId() }, origin, 20000);
  if (!reply || reply.data.type !== 'result') return { ok: false, error: 'not-ready' };
  return reply.data.ok
    ? { ok: true, sent: reply.data.sent }
    : { ok: false, error: reply.data.error };
}

/**
 * Types `text` into the chat in `frame`, and presses send when `autoSend` is on.
 * Any `images` are added to the same message.
 */
export function sendToFrame(
  frame: HTMLIFrameElement,
  text: string,
  autoSend: boolean,
  images: Attachment[] = [],
) {
  return deliver(frame, {
    type: 'send',
    text,
    autoSend,
    images: images.map((image) => image.blob),
    imageNames: images.map((image) => image.name),
  });
}

/** Adds images to the chat box in `frame`, without sending. */
export function attachToFrame(frame: HTMLIFrameElement, images: Attachment[]) {
  return deliver(frame, {
    type: 'attach',
    images: images.map((image) => image.blob),
    names: images.map((image) => image.name),
  });
}
