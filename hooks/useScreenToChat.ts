import { attachToFrame } from '@/lib/frameBridge';
import { requestPageAccess } from '@/lib/pageContent';
import type { CaptureResult } from '@/lib/screenCapture';
import type { ChatSite } from '@/lib/sites';
import type { CaptureMode } from '@/lib/storage';
import type { ToastKind } from './useToast';

interface Options {
  site: ChatSite;
  sharing: boolean;
  /** What screen-aware mode sends, for the switch's access check and message. */
  captureMode: CaptureMode;
  capture: (
    mode: CaptureMode,
    onProgress?: (done: number, total: number) => void,
  ) => Promise<CaptureResult>;
  getFrame: (siteId: string) => HTMLIFrameElement | null;
  setScreenAware: (value: boolean) => void;
  showToast: (message: string, kind?: ToastKind) => void;
}

async function copyImage(blob: Blob): Promise<boolean> {
  try {
    await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
    return true;
  } catch {
    return false;
  }
}

/** Screenshot buttons and the screen-aware switch. */
export function useScreenToChat({
  site,
  sharing,
  captureMode,
  capture,
  getFrame,
  setScreenAware,
  showToast,
}: Options) {
  /** Without a shared screen we screenshot the tab, which needs page access. */
  const ensureAccess = (mode: CaptureMode) =>
    sharing && mode === 'visible' ? Promise.resolve(true) : requestPageAccess();

  const snap = async (mode: CaptureMode) => {
    const access = ensureAccess(mode); // still inside the click
    if (!(await access)) {
      showToast(
        mode === 'text'
          ? 'Allow ScreenBoo to read pages to copy their text.'
          : 'Share your screen, or allow ScreenBoo to read pages, to take screenshots.',
        'error',
      );
      return;
    }
    if (mode === 'fullPage') showToast('Capturing the whole page…');
    if (mode === 'text') showToast('Copying the page text…');
    const { images, cutShort } = await capture(mode, (done, total) =>
      showToast(`Capturing the whole page… ${done}/${total}`),
    );
    if (images.length === 0) {
      showToast(
        mode === 'text'
          ? "Couldn't read any text on this page."
          : "Couldn't take a screenshot of this page.",
        'error',
      );
      return;
    }

    const frame = getFrame(site.id);
    const result = frame ? await attachToFrame(frame, images) : ({ ok: false } as const);
    if (result.ok) {
      const shots = images.filter((file) => file.blob.type.startsWith('image/')).length;
      const hasText = shots < images.length;
      const what = shots > 1 ? `${shots} screenshots of the page` : shots === 1 ? 'Screenshot' : '';
      const text = !hasText ? '' : what ? ' and the page text' : 'The page text';
      const cut = cutShort ? ' (long page: screenshots of the first part, text of all of it)' : '';
      showToast(`${what}${text} added to ${site.name}${cut}. Type your question and send.`);
      return;
    }
    const copied = images.length === 1 && (await copyImage(images[0]!.blob));
    showToast(
      `Couldn't add it to ${site.name}.${copied ? ' Copied the image, paste it with ⌘V / Ctrl+V.' : ''}`,
      'error',
    );
  };

  const changeScreenAware = async (value: boolean) => {
    if (!value) {
      setScreenAware(false);
      return;
    }
    if (!(await ensureAccess(captureMode))) {
      showToast('Screen-aware mode needs a shared screen or permission to read pages.', 'error');
      return;
    }
    setScreenAware(true);
    const what =
      captureMode === 'text'
        ? "this page's text"
        : captureMode === 'fullPage'
          ? 'the whole page (screenshots and text)'
          : sharing
            ? 'your shared screen'
            : 'this tab. Share your screen to include other apps';
    showToast(`Screen-aware is on: each message you send includes ${what}.`);
  };

  return { snap, changeScreenAware };
}
