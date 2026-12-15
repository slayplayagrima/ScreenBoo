import { storage } from '#imports';
import { DEFAULT_PROMPTS, type SavedPrompt } from './prompts';
import { DEFAULT_SITE_ID } from './sites';

/** The site tab that was open last time. Kept on this device only. */
export const selectedSiteItem = storage.defineItem<string>('local:selectedSite', {
  fallback: DEFAULT_SITE_ID,
});

/** Whether the user has closed the sign-in tip. */
export const signInTipDismissedItem = storage.defineItem<boolean>('local:signInTipDismissed', {
  fallback: false,
});

/** Your saved prompts, synced across your browsers. */
export const promptsItem = storage.defineItem<SavedPrompt[]>('sync:prompts', {
  fallback: DEFAULT_PROMPTS,
});

/** Press send automatically after typing into the chat. */
export const autoSendItem = storage.defineItem<boolean>('local:autoSend', {
  fallback: true,
});

/** A prompt waiting to be sent, e.g. from the right-click menu while the panel was closed. */
export interface PendingPrompt {
  text: string;
  createdAt: number;
}

export const pendingPromptItem = storage.defineItem<PendingPrompt | null>('local:pendingPrompt', {
  fallback: null,
});

/** Attach a picture of your screen to every message you send in the chat. */
export const screenAwareItem = storage.defineItem<boolean>('local:screenAware', {
  fallback: false,
});

export type Layout = 'single' | 'split';

/** One chat at a time, or several side by side. */
export const layoutItem = storage.defineItem<Layout>('local:layout', { fallback: 'single' });

/** Which sites are shown in split view. */
export const splitSitesItem = storage.defineItem<string[]>('local:splitSites', {
  fallback: ['chatgpt', 'claude'],
});

export type CaptureMode = 'visible' | 'fullPage';

/** What screen-aware mode captures from a tab: what you see, or the whole page. */
export const captureModeItem = storage.defineItem<CaptureMode>('local:captureMode', {
  fallback: 'visible',
});
