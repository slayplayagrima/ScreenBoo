import { useEffect, useRef } from 'react';
import { isScreenRequest, type ScreenResponse } from '@/lib/messages';
import { blobToDataUrl, type CaptureResult } from '@/lib/screenCapture';

interface Options {
  enabled: boolean;
  capture: () => Promise<CaptureResult>;
  onCaptured: () => void;
}

/**
 * Answers the chat frame when, in screen-aware mode, it asks for a picture of the
 * screen right before sending your message. Only the panel you're typing in answers.
 */
export function useScreenRequests({ enabled, capture, onCaptured }: Options) {
  const latest = useRef({ enabled, capture, onCaptured });
  latest.current = { enabled, capture, onCaptured };

  useEffect(() => {
    const onMessage = (
      message: unknown,
      _sender: unknown,
      sendResponse: (response: ScreenResponse) => void,
    ) => {
      if (!isScreenRequest(message) || !latest.current.enabled || !document.hasFocus()) {
        return false;
      }
      latest.current
        .capture()
        .then(({ images }) => Promise.all(images.map((image) => blobToDataUrl(image.blob))))
        .catch(() => [])
        .then((dataUrls) => {
          if (dataUrls.length) latest.current.onCaptured();
          sendResponse({ dataUrls });
        });
      return true; // we answer asynchronously
    };

    browser.runtime.onMessage.addListener(onMessage);
    return () => browser.runtime.onMessage.removeListener(onMessage);
  }, []);
}
