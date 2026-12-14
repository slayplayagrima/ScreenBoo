/** A chat website that ScreenBoo can show in the sidebar. */
export interface ChatSite {
  /** Stable id used in storage. Never change it once released. */
  id: string;
  name: string;
  /** Page to open when the site is selected. */
  url: string;
  /** Domains the site uses; later used for frame rules and content scripts. */
  domains: string[];
  /** Brand colour used for the tab indicator. */
  color: string;
}

const CHATGPT: ChatSite = {
  id: 'chatgpt',
  name: 'ChatGPT',
  url: 'https://chatgpt.com/',
  domains: ['chatgpt.com', 'chat.openai.com'],
  color: '#10a37f',
};

export const SITES: ChatSite[] = [
  CHATGPT,
  {
    id: 'claude',
    name: 'Claude',
    url: 'https://claude.ai/new',
    domains: ['claude.ai'],
    color: '#d97757',
  },
  {
    id: 'gemini',
    name: 'Gemini',
    url: 'https://gemini.google.com/app',
    domains: ['gemini.google.com'],
    color: '#4285f4',
  },
];

export const DEFAULT_SITE_ID = CHATGPT.id;

export function getSite(id: string): ChatSite {
  return SITES.find((site) => site.id === id) ?? CHATGPT;
}
