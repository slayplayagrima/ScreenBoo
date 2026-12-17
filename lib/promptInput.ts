import { readAllText, readPage, type PageContent } from './pageContent';
import { needsPage, renderPrompt, type SavedPrompt } from './prompts';

/** A filled prompt, plus the full page text to attach when the page is long. */
export interface PromptInput {
  text: string;
  attachmentText?: string;
}

interface TabInfo {
  id: number;
  title?: string;
  url?: string;
}

/**
 * Fills a saved prompt from the page in `tab`. Short pages are typed into the
 * message; long pages are attached in full as a text file, so nothing gets cut.
 * `selection` overrides the page's own selection (the right-click menu has it).
 */
export async function preparePrompt(
  prompt: SavedPrompt,
  tab: TabInfo | undefined,
  selection?: string,
): Promise<PromptInput> {
  if (!tab || !needsPage(prompt.template)) {
    const page: Partial<PageContent> = {
      title: tab?.title,
      url: tab?.url,
      selection: selection ?? (tab ? (await readPage(tab.id)).selection : ''),
    };
    return { text: renderPrompt(prompt.template, page) };
  }

  const page = await readPage(tab.id);
  const withSelection = { ...page, selection: selection || page.selection };
  if (!page.truncated) return { text: renderPrompt(prompt.template, withSelection) };

  // Too long to type in: attach the whole page (all of it, frames included).
  const full = await readAllText(tab.id);
  return {
    text: renderPrompt(prompt.template, { ...withSelection, attached: true }),
    attachmentText: full,
  };
}
