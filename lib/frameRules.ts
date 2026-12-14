import type { Browser } from 'wxt/browser';
import { FRAME_DOMAINS } from './sites';

type Rule = Browser.declarativeNetRequest.Rule;

/**
 * Chat sites send headers that stop other pages from showing them in a frame
 * (X-Frame-Options and the CSP frame-ancestors directive). These rules remove
 * those headers, but only for frames that ScreenBoo opens and the pages loaded
 * inside them.
 */
const BLOCKING_HEADERS = [
  'x-frame-options',
  'content-security-policy',
  'content-security-policy-report-only',
];

const RULE_ID_FROM_PANEL = 1;
const RULE_ID_INSIDE_FRAME = 2;

export function buildFrameRules(extensionId: string, domains: string[] = FRAME_DOMAINS): Rule[] {
  const action = {
    type: 'modifyHeaders',
    responseHeaders: BLOCKING_HEADERS.map((header) => ({ header, operation: 'remove' })),
  } as Rule['action'];
  const resourceTypes = ['sub_frame'] as Rule['condition']['resourceTypes'];

  return [
    {
      // The first load: a frame that the ScreenBoo panel itself opens.
      id: RULE_ID_FROM_PANEL,
      priority: 1,
      action,
      condition: { resourceTypes, initiatorDomains: [extensionId], requestDomains: domains },
    },
    {
      // Later pages inside that frame, like a sign-in redirect or a new chat.
      // These are started by the chat page, not by the panel.
      id: RULE_ID_INSIDE_FRAME,
      priority: 1,
      action,
      condition: { resourceTypes, initiatorDomains: domains, requestDomains: domains },
    },
  ];
}

/** Replaces ScreenBoo's frame rules with a fresh copy. Safe to call any number of times. */
export async function installFrameRules() {
  const rules = buildFrameRules(browser.runtime.id);
  await browser.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: rules.map((rule) => rule.id),
    addRules: rules,
  });
}
