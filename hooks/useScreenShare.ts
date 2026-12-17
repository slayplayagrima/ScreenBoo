import { useCallback, useEffect, useRef, useState } from 'react';
import { getActiveTab, readAllText } from '@/lib/pageContent';
import { captureFullPage } from '@/lib/fullPage';
import {
  captureTab,
  grabFrame,
  startScreenShare,
  stopScreenShare,
  textAttachment,
  toAttachments,
  type CaptureResult,
} from '@/lib/screenCapture';
import type { CaptureMode } from '@/lib/storage';

/**
 * Holds the shared screen while the panel is open, and takes pictures of the
 * screen for the chat.
 */
export function useScreenShare() {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  streamRef.current = stream;

  const stop = useCallback(() => {
    stopScreenShare(streamRef.current);
    setStream(null);
  }, []);

  /** 'cancelled' if you closed the browser's share picker, 'failed' for other errors. */
  const start = useCallback(async (): Promise<'started' | 'cancelled' | 'failed'> => {
    try {
      const next = await startScreenShare();
      // Fires when you press the browser's own "Stop sharing" button.
      next.getVideoTracks()[0]?.addEventListener('ended', () => setStream(null));
      setStream(next);
      return 'started';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'NotAllowedError') return 'cancelled';
      console.error('[screenboo] screen share failed', error);
      return 'failed';
    }
  }, []);

  /**
   * What goes to the chat: the shared screen's current frame or what's visible in
   * the current tab, the whole page (several images plus its text), or only its text.
   */
  const capture = useCallback(
    async (
      mode: CaptureMode = 'visible',
      onProgress?: (done: number, total: number) => void,
    ): Promise<CaptureResult> => {
      const one = (blob: Blob) => ({ images: toAttachments([blob]), cutShort: false });
      try {
        // A shared screen stands in for "what you see"; full page and text always
        // come from the current tab, since only a tab can be scrolled and read.
        if (streamRef.current && mode === 'visible') {
          return one(await grabFrame(streamRef.current));
        }
        const tab = await getActiveTab();
        if (tab?.id === undefined || tab.windowId === undefined) {
          return { images: [], cutShort: false };
        }
        if (mode === 'visible') return one(await captureTab(tab.windowId));
        if (mode === 'text') {
          const text = await readAllText(tab.id);
          return { images: text ? [textAttachment(text)] : [], cutShort: false };
        }
        const page = await captureFullPage(tab.id, tab.windowId, onProgress);
        // The text covers what screenshots can't: inner scroll boxes, frames, long pages.
        const text = await readAllText(tab.id).catch(() => '');
        const files = toAttachments(page.images);
        if (text) files.push(textAttachment(text));
        return { images: files, cutShort: page.cutShort };
      } catch (error) {
        console.error('[screenboo] capture failed', error);
        return { images: [], cutShort: false };
      }
    },
    [],
  );

  // Closing the panel ends the share.
  useEffect(() => () => stopScreenShare(streamRef.current), []);

  return { stream, sharing: stream !== null, start, stop, capture };
}
