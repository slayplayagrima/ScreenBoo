/**
 * Helpers that type into a chat site's message box and press send.
 * They run inside the chat page (see entrypoints/chat.content.ts).
 */

/** Polls `check` until it returns something truthy, or gives up after `timeoutMs`. */
export async function waitFor<T>(
  check: () => T | null | undefined | false,
  timeoutMs = 5000,
  intervalMs = 100,
): Promise<T | null> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const value = check();
    if (value) return value;
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
  return null;
}

function isVisible(el: Element): boolean {
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

/** First visible element matching any selector, in order. */
function queryFirstVisible(selectors: string[]): HTMLElement | null {
  for (const selector of selectors) {
    for (const el of document.querySelectorAll<HTMLElement>(selector)) {
      if (isVisible(el)) return el;
    }
  }
  return null;
}

/** The message box: known selectors first, then the lowest visible editable element. */
export function findInput(selectors: string[]): HTMLElement | null {
  const known = queryFirstVisible(selectors);
  if (known) return known;

  const editables = [
    ...document.querySelectorAll<HTMLElement>('textarea, [contenteditable="true"]'),
  ].filter(isVisible);
  editables.sort((a, b) => b.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom);
  return editables[0] ?? null;
}

function isTextField(el: HTMLElement): el is HTMLTextAreaElement | HTMLInputElement {
  return el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement;
}

/** The text currently in the box, for both plain text fields and rich editors. */
export function getInputText(el: HTMLElement): string {
  return isTextField(el) ? el.value : el.innerText;
}

function normalize(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/** Replaces the box's content with `text` in a way the site's own code notices. */
export function setInputText(el: HTMLElement, text: string): boolean {
  el.focus();

  if (isTextField(el)) {
    // React keeps its own copy of the value, so use the native setter and fire input.
    const proto = Object.getPrototypeOf(el) as HTMLTextAreaElement;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    setter?.call(el, text);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return el.value === text;
  }

  // Rich editors (ProseMirror, Quill): select everything, then insert like typing.
  const selection = window.getSelection();
  const range = document.createRange();
  range.selectNodeContents(el);
  selection?.removeAllRanges();
  selection?.addRange(range);

  const start = normalize(text).slice(0, 40);
  document.execCommand('insertText', false, text);
  if (normalize(el.innerText).includes(start)) return true;

  // Fallback: pretend the text was pasted.
  const data = new DataTransfer();
  data.setData('text/plain', text);
  el.dispatchEvent(
    new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }),
  );
  return normalize(el.innerText).includes(start);
}

function isEnabled(button: HTMLElement): boolean {
  return !(button as HTMLButtonElement).disabled && button.getAttribute('aria-disabled') !== 'true';
}

/** Clicks the send button once it's enabled; falls back to pressing Enter in the box. */
export async function clickSend(selectors: string[], input: HTMLElement): Promise<boolean> {
  const button = await waitFor(() => {
    const found = queryFirstVisible(selectors);
    return found && isEnabled(found) ? found : null;
  }, 5000);

  if (button) {
    button.click();
    return true;
  }

  input.focus();
  const enter = {
    key: 'Enter',
    code: 'Enter',
    keyCode: 13,
    which: 13,
    bubbles: true,
    cancelable: true,
  };
  input.dispatchEvent(new KeyboardEvent('keydown', enter));
  input.dispatchEvent(new KeyboardEvent('keyup', enter));
  return false;
}

/**
 * Adds files (screenshots, a text file) to the chat box by pasting them, the same
 * as pressing ⌘V with files copied. Falls back to the page's file picker input.
 */
export function attachFiles(input: HTMLElement, files: File[]): boolean {
  if (files.length === 0) return false;
  input.focus();
  const data = new DataTransfer();
  for (const file of files) data.items.add(file);

  const paste = new ClipboardEvent('paste', {
    clipboardData: data,
    bubbles: true,
    cancelable: true,
  });
  input.dispatchEvent(paste);
  // The editor calls preventDefault when it takes care of the pasted file.
  if (paste.defaultPrevented) return true;

  const fileInput = document.querySelector<HTMLInputElement>('input[type="file"]');
  if (!fileInput) return false;
  fileInput.files = data.files;
  fileInput.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}

/** Waits for an upload to finish: sites keep send disabled until the image is ready. */
export async function waitForUpload(sendSelectors: string[], minMs = 800, timeoutMs = 20000) {
  await new Promise((resolve) => setTimeout(resolve, minMs));
  await waitFor(() => {
    const button = queryFirstVisible(sendSelectors);
    return button && isEnabled(button);
  }, timeoutMs);
}
