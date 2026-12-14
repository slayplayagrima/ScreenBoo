import { useState } from 'react';
import { sendToFrame, type SendResult } from '@/lib/frameBridge';
import { PageReadError, getActiveTab, readPage, requestPageAccess } from '@/lib/pageContent';
import {
  PromptError,
  needsPage,
  needsSelection,
  renderPrompt,
  type SavedPrompt,
} from '@/lib/prompts';
import type { ChatSite } from '@/lib/sites';
import type { ToastKind } from './useToast';

interface Options {
  site: ChatSite;
  autoSend: boolean;
  getFrame: (siteId: string) => HTMLIFrameElement | null;
  showToast: (message: string, kind?: ToastKind) => void;
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function failureMessage(site: ChatSite, result: Extract<SendResult, { ok: false }>): string {
  if (result.error === 'not-ready') {
    return `${site.name} didn't answer. Check it has loaded and you're signed in.`;
  }
  return `Couldn't find ${site.name}'s message box.`;
}

/** Sends text, or a saved prompt filled with the current page, to the selected chat. */
export function useSendToChat({ site, autoSend, getFrame, showToast }: Options) {
  const [busy, setBusy] = useState(false);

  const sendText = async (text: string) => {
    const frame = getFrame(site.id);
    const result: SendResult = frame
      ? await sendToFrame(frame, text, autoSend)
      : { ok: false, error: 'not-ready' };

    if (result.ok) {
      if (autoSend && !result.sent)
        showToast(`Typed into ${site.name}. Press send if it didn't go.`);
      return;
    }
    const copied = await copyToClipboard(text);
    showToast(
      `${failureMessage(site, result)}${copied ? ' Copied it, paste with ⌘V / Ctrl+V.' : ''}`,
      'error',
    );
  };

  const runPrompt = async (prompt: SavedPrompt) => {
    const usesPage = needsPage(prompt.template) || needsSelection(prompt.template);
    // Ask for access first, while we're still inside the click.
    const access = usesPage ? requestPageAccess() : Promise.resolve(true);

    setBusy(true);
    try {
      if (!(await access)) {
        showToast('ScreenBoo needs permission to read pages for this.', 'error');
        return;
      }
      const tab = usesPage ? await getActiveTab() : undefined;
      const page = tab?.id ? await readPage(tab.id) : {};
      await sendText(renderPrompt(prompt.template, page));
    } catch (error) {
      const known = error instanceof PromptError || error instanceof PageReadError;
      showToast(known ? error.message : 'Something went wrong. Try again.', 'error');
      if (!known) console.error('[screenboo] prompt failed', error);
    } finally {
      setBusy(false);
    }
  };

  return { busy, sendText, runPrompt };
}
