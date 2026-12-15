/**
 * Messages between the ScreenBoo panel and the chat site inside its frame.
 * They travel with window.postMessage; both sides check where a message came from.
 */

export const PANEL_SOURCE = 'screenboo-panel';
export const FRAME_SOURCE = 'screenboo-frame';

export type PanelMessage =
  | { source: typeof PANEL_SOURCE; type: 'ping'; id: string }
  | {
      source: typeof PANEL_SOURCE;
      type: 'send';
      id: string;
      text: string;
      autoSend: boolean;
      /** Optional pictures added to the message, e.g. your screen in screen-aware mode. */
      images?: Blob[];
      imageNames?: string[];
    }
  | { source: typeof PANEL_SOURCE; type: 'attach'; id: string; images: Blob[]; names: string[] };

export type SendFailure = 'no-input' | 'no-send-button' | 'no-attach';

export type FrameMessage =
  | { source: typeof FRAME_SOURCE; type: 'pong'; id: string }
  | { source: typeof FRAME_SOURCE; type: 'result'; id: string; ok: true; sent: boolean }
  | { source: typeof FRAME_SOURCE; type: 'result'; id: string; ok: false; error: SendFailure };

export function isPanelMessage(data: unknown): data is PanelMessage {
  return (
    typeof data === 'object' && data !== null && (data as PanelMessage).source === PANEL_SOURCE
  );
}

export function isFrameMessage(data: unknown): data is FrameMessage {
  return (
    typeof data === 'object' && data !== null && (data as FrameMessage).source === FRAME_SOURCE
  );
}

export function newMessageId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

/**
 * Sent by the chat frame's content script through the extension's own messaging
 * (which the chat page itself can't use) to ask the panel for a picture of the screen.
 */
export const SCREEN_REQUEST = 'screenboo:screen-request';

export interface ScreenRequest {
  type: typeof SCREEN_REQUEST;
}

export interface ScreenResponse {
  /** One screenshot, or several plus the page text for a full page. Empty if none. */
  files: { dataUrl: string; name: string }[];
}

export function isScreenRequest(data: unknown): data is ScreenRequest {
  return (
    typeof data === 'object' && data !== null && (data as ScreenRequest).type === SCREEN_REQUEST
  );
}
