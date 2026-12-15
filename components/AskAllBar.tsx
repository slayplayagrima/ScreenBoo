import { useState, type KeyboardEvent } from 'react';
import type { ChatSite } from '@/lib/sites';
import './AskAllBar.css';

interface Props {
  sites: ChatSite[];
  busy: boolean;
  screenAware: boolean;
  onAsk: (text: string) => Promise<void>;
}

/** One box that sends the same question to every chat in split view. */
export default function AskAllBar({ sites, busy, screenAware, onAsk }: Props) {
  const [text, setText] = useState('');

  const submit = async () => {
    const question = text.trim();
    if (!question || busy) return;
    setText('');
    await onAsk(question);
  };

  // Enter sends, Shift+Enter adds a new line.
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <div className="ask-all">
      <textarea
        className="ask-all__input"
        rows={1}
        value={text}
        placeholder={`Ask ${sites.map((s) => s.name).join(', ')}…`}
        aria-label="Ask all chats"
        onChange={(event) => setText(event.target.value)}
        onKeyDown={onKeyDown}
      />
      <button className="ask-all__send" onClick={submit} disabled={busy || !text.trim()}>
        {busy ? 'Sending…' : 'Ask all'}
      </button>
      {screenAware && <span className="ask-all__hint">📸 includes your screen</span>}
    </div>
  );
}
