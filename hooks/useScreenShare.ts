import { useCallback, useEffect, useRef, useState } from 'react';
import { getActiveTab } from '@/lib/pageContent';
import { captureTab, grabFrame, startScreenShare, stopScreenShare } from '@/lib/screenCapture';

/**
 * Holds the shared screen while the panel is open. `capture` returns the latest
 * frame, or a screenshot of the current tab when nothing is being shared.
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

  const capture = useCallback(async (): Promise<Blob | null> => {
    try {
      if (streamRef.current) return await grabFrame(streamRef.current);
      const tab = await getActiveTab();
      return tab?.windowId !== undefined ? await captureTab(tab.windowId) : null;
    } catch (error) {
      console.error('[screenboo] capture failed', error);
      return null;
    }
  }, []);

  // Closing the panel ends the share.
  useEffect(() => () => stopScreenShare(streamRef.current), []);

  return { stream, sharing: stream !== null, start, stop, capture };
}
