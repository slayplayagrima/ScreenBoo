import { useEffect, useRef } from 'react';
import type { CaptureMode } from '@/lib/storage';
import './ScreenBar.css';

interface Props {
  stream: MediaStream | null;
  screenAware: boolean;
  captureMode: CaptureMode;
  onShare: () => void;
  onStop: () => void;
  onSnap: (mode: CaptureMode) => void;
  onScreenAwareChange: (value: boolean) => void;
  onCaptureModeChange: (mode: CaptureMode) => void;
}

/** Screen sharing controls: share, live preview, screenshots, and screen-aware mode. */
export default function ScreenBar({
  stream,
  screenAware,
  captureMode,
  onShare,
  onStop,
  onSnap,
  onScreenAwareChange,
  onCaptureModeChange,
}: Props) {
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (video.current) video.current.srcObject = stream;
  }, [stream]);

  return (
    <div className={`screen-bar${stream ? ' screen-bar--live' : ''}`}>
      <div className="screen-bar__row">
        {stream ? (
          <>
            <video className="screen-bar__preview" ref={video} autoPlay muted playsInline />
            <span className="screen-bar__live">● Sharing</span>
            <button
              className="screen-bar__button"
              onClick={() => onSnap('visible')}
              title="Add the shared screen to the chat now"
            >
              📸 Add now
            </button>
            <button className="screen-bar__button" onClick={onStop}>
              Stop
            </button>
          </>
        ) : (
          <>
            <button
              className="screen-bar__button"
              onClick={onShare}
              title="Share a screen, window or tab"
            >
              🖥️ Share
            </button>
            <button
              className="screen-bar__button"
              onClick={() => onSnap('visible')}
              title="Add a screenshot of what you see in this tab"
            >
              📸 Visible
            </button>
          </>
        )}
        <button
          className="screen-bar__button"
          onClick={() => onSnap('fullPage')}
          title="Scroll through this tab's page and add all of it"
        >
          📜 Full page
        </button>
        <button
          className="screen-bar__button"
          onClick={() => onSnap('text')}
          title="Add only the text of this tab's page, as a text file"
        >
          📄 Text only
        </button>
      </div>
      <div className="screen-bar__row">
        <label
          className="screen-bar__aware"
          title="Adds a picture of your screen to every message you send"
        >
          <input
            type="checkbox"
            role="switch"
            checked={screenAware}
            onChange={(event) => onScreenAwareChange(event.target.checked)}
          />
          Screen-aware
        </label>
        <select
          className="screen-bar__mode"
          value={captureMode}
          aria-label="What screen-aware mode sends"
          title={
            stream && captureMode === 'visible'
              ? 'While sharing, the shared screen is sent'
              : undefined
          }
          onChange={(event) => onCaptureModeChange(event.target.value as CaptureMode)}
        >
          <option value="visible">visible part</option>
          <option value="fullPage">whole page</option>
          <option value="text">page text only</option>
        </select>
      </div>
    </div>
  );
}
