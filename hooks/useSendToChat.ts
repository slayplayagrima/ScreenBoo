import { useState } from 'react';
import { sendToFrame, type SendResult } from '@/lib/frameBridge';
import { PageReadError, getActiveTab, requestPageAccess } from '@/lib/pageContent';
import { PromptError, needsPage, needsSelection, type SavedPrompt } from '@/lib/prompts';
import { preparePrompt } from '@/lib/promptInput';
import { textAttachment, type CaptureResult } from '@/lib/screenCapture';
import type { ChatSite } from '@/lib/sites';
import type { ToastKind } from './useToast';

interface Options {
  /** Where messages go: the open chat, or every chat in split view. */
  targets: ChatSite[];
  autoSend: boolean;
  /** When on, a picture of the screen is added to every message. */
  screenAware: boolean;
  capture: () => Promise<CaptureResult>;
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

const names = (sites: ChatSite[]) => sites.map((s) => s.name).join(', ');

/** Sends text, or a saved prompt filled with the current page, to the target chats. */
export function useSendToChat({
  targets,
  autoSend,
  screenAware,
  capture,
  getFrame,
  showToast,
}: Options) {
  const [busy, setBusy] = useState(false);

  /** `attachmentText` is sent as a page-text file with the message (for long pages). */
  const sendText = async (text: string, attachmentText?: string) => {
    // One set of pictures of the screen, shared by every chat this message goes to.
    const images = screenAware ? (await capture()).images : [];
    // Screen-aware may already attach the page text; don't attach it twice.
    const hasText = images.some((file) => file.blob.type === 'text/plain');
    if (attachmentText && !hasText) images.push(textAttachment(attachmentText));

    const results = await Promise.all(
      targets.map(async (site) => {
        const frame = getFrame(site.id);
        const result: SendResult = frame
          ? await sendToFrame(frame, text, autoSend, images)
          : { ok: false, error: 'not-ready' };
        return { site, result };
      }),
    );

    const failed = results.filter((r) => !r.result.ok);
    const typedOnly = results.filter((r) => r.result.ok && autoSend && !r.result.sent);

    if (failed.length === 0) {
      if (typedOnly.length) {
        showToast(`Typed into ${names(typedOnly.map((r) => r.site))}. Press send if it didn't go.`);
      } else if (targets.length > 1) {
        showToast(`Sent to ${names(targets)}.`);
      }
      return;
    }

    const copied = await copyToClipboard(text);
    const first = failed[0]!;
    const reason =
      failed.length === 1
        ? failureMessage(first.site, first.result as Extract<SendResult, { ok: false }>)
        : `Couldn't send to ${names(failed.map((r) => r.site))}.`;
    showToast(`${reason}${copied ? ' Copied it, paste with ⌘V / Ctrl+V.' : ''}`, 'error');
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
      const input = await preparePrompt(
        prompt,
        tab?.id !== undefined ? { id: tab.id, title: tab.title, url: tab.url } : undefined,
      );
      if (input.attachmentText) {
        showToast('Long page: sending the full text as an attached file so nothing gets cut.');
      }
      await sendText(input.text, input.attachmentText);
    } catch (error) {
      const known = error instanceof PromptError || error instanceof PageReadError;
      showToast(known ? error.message : 'Something went wrong. Try again.', 'error');
      if (!known) console.error('[screenboo] prompt failed', error);
    } finally {
      setBusy(false);
    }
  };

  /** For the Ask all box: shows the busy state while sending. */
  const ask = async (text: string) => {
    setBusy(true);
    try {
      await sendText(text);
    } finally {
      setBusy(false);
    }
  };

  return { busy, sendText, runPrompt, ask };
}
