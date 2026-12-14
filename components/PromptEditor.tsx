import { useState } from 'react';
import { DEFAULT_PROMPTS, type SavedPrompt } from '@/lib/prompts';
import './PromptEditor.css';

interface Props {
  prompts: SavedPrompt[];
  onSave: (prompts: SavedPrompt[]) => void;
  onClose: () => void;
}

const newId = () => `custom-${Date.now().toString(36)}`;

/** Full-panel editor for saved prompts. Changes are kept only when you press Save. */
export default function PromptEditor({ prompts, onSave, onClose }: Props) {
  const [draft, setDraft] = useState<SavedPrompt[]>(prompts);

  const update = (id: string, change: Partial<SavedPrompt>) =>
    setDraft((list) => list.map((p) => (p.id === id ? { ...p, ...change } : p)));
  const remove = (id: string) => setDraft((list) => list.filter((p) => p.id !== id));
  const add = () =>
    setDraft((list) => [
      ...list,
      { id: newId(), name: 'New prompt', template: 'Help me with this page:\n\n{{page}}' },
    ]);

  const save = () => {
    onSave(draft.filter((p) => p.name.trim() && p.template.trim()));
    onClose();
  };

  return (
    <div className="prompt-editor" role="dialog" aria-label="Edit prompts">
      <div className="prompt-editor__top">
        <h2 className="prompt-editor__title">Prompts</h2>
        <button className="prompt-editor__link" onClick={() => setDraft(DEFAULT_PROMPTS)}>
          Reset to defaults
        </button>
      </div>
      <p className="prompt-editor__help">
        Use <code>{'{{page}}'}</code> for the page text, <code>{'{{selection}}'}</code> for selected
        text, <code>{'{{title}}'}</code> and <code>{'{{url}}'}</code>.
      </p>

      <div className="prompt-editor__list">
        {draft.map((prompt) => (
          <div key={prompt.id} className="prompt-editor__card">
            <div className="prompt-editor__row">
              <input
                className="prompt-editor__name"
                value={prompt.name}
                aria-label="Prompt name"
                onChange={(e) => update(prompt.id, { name: e.target.value })}
              />
              <button
                className="prompt-editor__link prompt-editor__link--danger"
                onClick={() => remove(prompt.id)}
              >
                Delete
              </button>
            </div>
            <textarea
              className="prompt-editor__template"
              value={prompt.template}
              aria-label="Prompt text"
              rows={3}
              onChange={(e) => update(prompt.id, { template: e.target.value })}
            />
          </div>
        ))}
        <button className="prompt-editor__add" onClick={add}>
          + Add prompt
        </button>
      </div>

      <div className="prompt-editor__footer">
        <button className="prompt-editor__button" onClick={onClose}>
          Cancel
        </button>
        <button className="prompt-editor__button prompt-editor__button--primary" onClick={save}>
          Save
        </button>
      </div>
    </div>
  );
}
