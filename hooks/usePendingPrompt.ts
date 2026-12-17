import { useEffect, useRef } from 'react';
import { pendingPromptItem, type PendingPrompt } from '@/lib/storage';

/** Older right-click requests than this are ignored rather than sent by surprise. */
const MAX_AGE_MS = 2 * 60 * 1000;

/**
 * Picks up prompts from the right-click menu (saved by the background) and hands
 * them to `onPrompt`, then clears them so they're sent only once.
 */
export function usePendingPrompt(
  onPrompt: (text: string, attachmentText?: string) => void,
  enabled: boolean,
) {
  const handler = useRef(onPrompt);
  handler.current = onPrompt;

  useEffect(() => {
    if (!enabled) return;

    const take = (pending: PendingPrompt | null) => {
      if (!pending) return;
      pendingPromptItem.setValue(null);
      if (Date.now() - pending.createdAt < MAX_AGE_MS)
        handler.current(pending.text, pending.attachmentText);
    };

    pendingPromptItem.getValue().then(take);
    return pendingPromptItem.watch(take);
  }, [enabled]);
}
