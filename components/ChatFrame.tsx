import { useEffect, useState } from 'react';
import type { ChatSite } from '@/lib/sites';
import SiteView from './SiteView';
import Spinner from './Spinner';
import './ChatFrame.css';

/** After this long without a load event we offer other options. */
const SLOW_LOAD_MS = 15_000;

type Status = 'loading' | 'loaded' | 'slow';

interface Props {
  site: ChatSite;
  visible: boolean;
  /** Changing this number reloads the frame. */
  reloadKey: number;
  onReload: () => void;
  /** Receives the iframe element, so the panel can talk to the chat inside it. */
  frameRef: (element: HTMLIFrameElement | null) => void;
}

/** Shows a chat site in an iframe. Stays mounted while hidden so the chat isn't lost. */
export default function ChatFrame({ site, visible, reloadKey, onReload, frameRef }: Props) {
  const [status, setStatus] = useState<Status>('loading');

  useEffect(() => {
    setStatus('loading');
    const timer = setTimeout(
      () => setStatus((current) => (current === 'loading' ? 'slow' : current)),
      SLOW_LOAD_MS,
    );
    return () => clearTimeout(timer);
  }, [reloadKey]);

  return (
    <div className={`chat-frame${visible ? '' : ' chat-frame--hidden'}`}>
      <iframe
        key={reloadKey}
        ref={frameRef}
        className="chat-frame__iframe"
        src={site.url}
        title={site.name}
        allow="clipboard-read; clipboard-write; microphone; camera; display-capture"
        onLoad={() => setStatus('loaded')}
      />
      {status === 'loading' && (
        <div className="chat-frame__overlay">
          <Spinner label={`Loading ${site.name}`} />
        </div>
      )}
      {status === 'slow' && (
        <div className="chat-frame__overlay">
          <SiteView
            site={site}
            message={`${site.name} is taking a while. It may want you to sign in or prove you're human in a normal tab first.`}
            onRetry={onReload}
          />
        </div>
      )}
    </div>
  );
}
