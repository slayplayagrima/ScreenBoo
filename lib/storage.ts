import { storage } from '#imports';
import { DEFAULT_SITE_ID } from './sites';

/** The site tab that was open last time. Kept on this device only. */
export const selectedSiteItem = storage.defineItem<string>('local:selectedSite', {
  fallback: DEFAULT_SITE_ID,
});

/** Whether the user has closed the sign-in tip. */
export const signInTipDismissedItem = storage.defineItem<boolean>('local:signInTipDismissed', {
  fallback: false,
});
