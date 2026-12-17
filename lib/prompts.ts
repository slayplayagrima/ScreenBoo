import type { PageContent } from './pageContent';

/** A reusable prompt. `{{page}}`, `{{selection}}`, `{{title}}` and `{{url}}` are filled in. */
export interface SavedPrompt {
  id: string;
  name: string;
  template: string;
}

export const DEFAULT_PROMPTS: SavedPrompt[] = [
  {
    id: 'summarize',
    name: 'Summarize this page',
    template: 'Summarize this page in clear bullet points.\n\n{{page}}',
  },
  {
    id: 'explain',
    name: 'Explain selection',
    template: 'Explain this simply, with an example if it helps:\n\n{{selection}}',
  },
  {
    id: 'takeaways',
    name: 'Key takeaways',
    template: 'What are the 5 most important takeaways from this page?\n\n{{page}}',
  },
  {
    id: 'improve',
    name: 'Improve writing',
    template:
      'Improve this text: fix grammar, make it clearer, keep the meaning and tone.\n\n{{selection}}',
  },
];

export const needsPage = (template: string) => /\{\{(page|title|url)\}\}/.test(template);
export const needsSelection = (template: string) => template.includes('{{selection}}');

export class PromptError extends Error {}

/** Page details for a prompt. `attached` means the text goes in a file instead. */
export type PromptPage = Partial<PageContent> & { attached?: boolean };

function formatPage(page: PromptPage): string {
  const header = `Page: ${page.title}\nURL: ${page.url}`;
  return page.attached
    ? `${header}\n\n(The page is long, so its full text is in the attached text file.)`
    : `${header}\n\n---\n${page.text}`;
}

/** Fills the placeholders in a template. Throws PromptError if something is missing. */
export function renderPrompt(template: string, page: PromptPage): string {
  if (needsSelection(template) && !page.selection) {
    throw new PromptError('Select some text on the page first.');
  }
  return template
    .replaceAll('{{page}}', page.text !== undefined ? formatPage(page) : '')
    .replaceAll('{{selection}}', page.selection ?? '')
    .replaceAll('{{title}}', page.title ?? '')
    .replaceAll('{{url}}', page.url ?? '')
    .trim();
}
