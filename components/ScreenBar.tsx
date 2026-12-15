import { useEffect, useRef } from 'react';
import './ScreenBar.css';

interface Props {
  stream: MediaStream | null;
  screenAware: boolean;
  onShare: () => void;
  onStop: () => void;
  onSnap: () => void;
  onScreenAwareChange: (value: boolean) => void;
}

/** Screen sharing controls: share, live preview, screenshot, and screen-aware mode. */
export default function ScreenBar({
  stream,
  screenAware,
  onShare,
  onStop,
  onSnap,
  onScreenAwareChange,
}: Props) {
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (video.current) video.current.srcObject = stream;
  }, [stream]);

  return (
    <div className={`screen-bar${stream ? ' screen-bar--live' : ''}`}>
      {stream ? (
        <>
          <video className="screen-bar__preview" ref={video} autoPlay muted playsInline />
          <span className="screen-bar__live">● Sharing</span>
          <button
            className="screen-bar__button"
            onClick={onSnap}
            title="Add the screen to the chat now"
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
            🖥️ Share screen
          </button>
          <button
            className="screen-bar__button"
            onClick={onSnap}
            title="Add a screenshot of this tab to the chat"
          >
            📸 Screenshot
          </button>
        </>
      )}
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
    </div>
  );
}
