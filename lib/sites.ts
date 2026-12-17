/** A chat website that ScreenBoo can show in the sidebar. */
export interface ChatSite {
  /** Stable id used in storage. Never change it once released. */
  id: string;
  name: string;
  /** Page to open when the site is selected. */
  url: string;
  /** Domains the site uses (for host permissions and frame rules). */
  domains: string[];
  /** Brand colour used for the tab indicator. */
  color: string;
  /** CSS selectors for the message box, tried in order. */
  inputSelectors: string[];
  /** CSS selectors for the send button, tried in order. */
  sendSelectors: string[];
}

const CHATGPT: ChatSite = {
  id: 'chatgpt',
  name: 'ChatGPT',
  url: 'https://chatgpt.com/',
  domains: ['chatgpt.com', 'chat.openai.com'],
  color: '#10a37f',
  inputSelectors: ['#prompt-textarea', 'div.ProseMirror[contenteditable="true"]', 'textarea'],
  sendSelectors: [
    'button[data-testid="send-button"]',
    '#composer-submit-button',
    'button[aria-label="Send prompt"]',
  ],
};

export const SITES: ChatSite[] = [
  CHATGPT,
  {
    id: 'claude',
    name: 'Claude',
    url: 'https://claude.ai/new',
    domains: ['claude.ai'],
    color: '#d97757',
    inputSelectors: ['div.ProseMirror[contenteditable="true"]', '[contenteditable="true"]'],
    sendSelectors: ['button[aria-label="Send message"]', 'button[aria-label="Send Message"]'],
  },
  {
    id: 'gemini',
    name: 'Gemini',
    url: 'https://gemini.google.com/app',
    domains: ['gemini.google.com'],
    color: '#4285f4',
    inputSelectors: ['rich-textarea .ql-editor', '.ql-editor[contenteditable="true"]'],
    sendSelectors: ['button.send-button', 'button[aria-label="Send message"]'],
  },
];

export const DEFAULT_SITE_ID = CHATGPT.id;

/** The site a page belongs to, matched by hostname (subdomains included). */
export function findSiteByHost(hostname: string): ChatSite | undefined {
  return SITES.find((site) =>
    site.domains.some((domain) => hostname === domain || hostname.endsWith(`.${domain}`)),
  );
}

export function getSite(id: string): ChatSite {
  return SITES.find((site) => site.id === id) ?? CHATGPT;
}

/** Every domain used by the built-in chat sites. */
export const CHAT_DOMAINS: string[] = SITES.flatMap((site) => site.domains);

/** Sign-in pages the chat sites send you to inside the frame. */
export const AUTH_DOMAINS: string[] = ['auth.openai.com', 'accounts.google.com'];

/**
 * Separate sites the chats use to show things they made inside the chat: Claude's
 * artifacts, ChatGPT's canvas and apps, Gemini's canvas. Each only allows being
 * shown inside its own chat site, so they need the same frame rules.
 */
export const USER_CONTENT_DOMAINS: string[] = [
  'claudeusercontent.com',
  'oaiusercontent.com',
  'usercontent.goog',
];

/** Every domain that may load inside a ScreenBoo chat frame. */
export const FRAME_DOMAINS: string[] = [...CHAT_DOMAINS, ...AUTH_DOMAINS, ...USER_CONTENT_DOMAINS];

/** Match patterns for a domain and its subdomains, e.g. for host_permissions. */
export function hostPatterns(domains: string[]): string[] {
  return domains.flatMap((domain) => [`https://${domain}/*`, `https://*.${domain}/*`]);
}
