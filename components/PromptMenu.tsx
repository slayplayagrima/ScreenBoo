import { useEffect, useRef, useState } from 'react';
import type { SavedPrompt } from '@/lib/prompts';
import './PromptMenu.css';

interface Props {
  prompts: SavedPrompt[];
  autoSend: boolean;
  onRun: (prompt: SavedPrompt) => void;
  onAutoSendChange: (value: boolean) => void;
  onEdit: () => void;
}

/** "Prompts" dropdown: run a saved prompt, toggle auto-send, or edit the list. */
export default function PromptMenu({ prompts, autoSend, onRun, onAutoSendChange, onEdit }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close on a click elsewhere, on Escape, or when focus moves into the chat frame
  // (clicks inside the frame never reach this page, but the panel loses focus).
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onClick = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    window.addEventListener('blur', close);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('blur', close);
    };
  }, [open]);

  const pick = (action: () => void) => () => {
    setOpen(false);
    action();
  };

  return (
    <div className="prompt-menu" ref={ref}>
      <button
        className="quick-actions__button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        Prompts ▾
      </button>
      {open && (
        <div className="prompt-menu__list" role="menu">
          {prompts.map((prompt) => (
            <button
              key={prompt.id}
              role="menuitem"
              className="prompt-menu__item"
              onClick={pick(() => onRun(prompt))}
            >
              {prompt.name}
            </button>
          ))}
          <div className="prompt-menu__divider" />
          <label className="prompt-menu__item prompt-menu__toggle">
            <input
              type="checkbox"
              checked={autoSend}
              onChange={(event) => onAutoSendChange(event.target.checked)}
            />
            Send automatically
          </label>
          <button role="menuitem" className="prompt-menu__item" onClick={pick(onEdit)}>
            Edit prompts…
          </button>
        </div>
      )}
    </div>
  );
}
