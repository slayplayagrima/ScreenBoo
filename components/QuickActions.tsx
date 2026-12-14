import type { SavedPrompt } from '@/lib/prompts';
import PromptMenu from './PromptMenu';
import './QuickActions.css';

interface Props {
  prompts: SavedPrompt[];
  autoSend: boolean;
  busy: boolean;
  onRun: (prompt: SavedPrompt) => void;
  onAutoSendChange: (value: boolean) => void;
  onEditPrompts: () => void;
}

/** One-click actions that send the current page or selection to the chat. */
export default function QuickActions({ prompts, busy, ...menu }: Props) {
  const summarize = prompts.find((p) => p.id === 'summarize');
  const explain = prompts.find((p) => p.id === 'explain');

  return (
    <div className={`quick-actions${busy ? ' quick-actions--busy' : ''}`}>
      {summarize && (
        <button className="quick-actions__button" onClick={() => menu.onRun(summarize)}>
          📄 Summarize page
        </button>
      )}
      {explain && (
        <button className="quick-actions__button" onClick={() => menu.onRun(explain)}>
          ✂️ Explain selection
        </button>
      )}
      <div className="quick-actions__spacer" />
      <PromptMenu prompts={prompts} {...menu} onEdit={menu.onEditPrompts} />
    </div>
  );
}
