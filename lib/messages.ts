/**
 * Messages between the ScreenBoo panel and the chat site inside its frame.
 * They travel with window.postMessage; both sides check where a message came from.
 */

export const PANEL_SOURCE = 'screenboo-panel';
export const FRAME_SOURCE = 'screenboo-frame';

export type PanelMessage =
  | { source: typeof PANEL_SOURCE; type: 'ping'; id: string }
  | { source: typeof PANEL_SOURCE; type: 'send'; id: string; text: string; autoSend: boolean };

export type SendFailure = 'no-input' | 'no-send-button';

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
