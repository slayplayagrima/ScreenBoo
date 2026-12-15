import { attachToFrame } from '@/lib/frameBridge';
import { requestPageAccess } from '@/lib/pageContent';
import { screenshotName } from '@/lib/screenCapture';
import type { ChatSite } from '@/lib/sites';
import type { ToastKind } from './useToast';

interface Options {
  site: ChatSite;
  sharing: boolean;
  capture: () => Promise<Blob | null>;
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

/** Screenshot button and the screen-aware switch. */
export function useScreenToChat({
  site,
  sharing,
  capture,
  getFrame,
  setScreenAware,
  showToast,
}: Options) {
  /** Without a shared screen we screenshot the tab, which needs page access. */
  const ensureAccess = () => (sharing ? Promise.resolve(true) : requestPageAccess());

  const snap = async () => {
    const access = ensureAccess(); // still inside the click
    if (!(await access)) {
      showToast(
        'Share your screen, or allow ScreenBoo to read pages, to take screenshots.',
        'error',
      );
      return;
    }
    const image = await capture();
    if (!image) {
      showToast("Couldn't take a screenshot of this page.", 'error');
      return;
    }
    const frame = getFrame(site.id);
    const result = frame
      ? await attachToFrame(frame, image, screenshotName())
      : ({ ok: false } as const);
    if (result.ok) {
      showToast(`Screenshot added to ${site.name}. Type your question and send.`);
      return;
    }
    const copied = await copyImage(image);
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
    if (!(await ensureAccess())) {
      showToast('Screen-aware mode needs a shared screen or permission to read pages.', 'error');
      return;
    }
    setScreenAware(true);
    showToast(
      sharing
        ? 'Screen-aware is on: each message you send includes your shared screen.'
        : 'Screen-aware is on: each message includes this tab. Share your screen to include other apps.',
    );
  };

  return { snap, changeScreenAware };
}
