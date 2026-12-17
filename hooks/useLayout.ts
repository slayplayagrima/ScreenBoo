import { SITES } from '@/lib/sites';
import { layoutItem, splitSitesItem, type Layout } from '@/lib/storage';
import { useStorageValue } from './useStorageValue';

/** Split view needs at least two chats to make sense. */
const MIN_SPLIT = 2;

/** Single or split layout, and which sites are shown side by side. */
export function useLayout() {
  const [layout, setLayout, layoutLoaded] = useStorageValue<Layout>(layoutItem, 'single');
  const [splitIds, setSplitIds, splitLoaded] = useStorageValue<string[]>(splitSitesItem, [
    'chatgpt',
    'claude',
  ]);

  // Keep the order of the tabs, and drop ids of sites that no longer exist.
  const splitSites = SITES.filter((site) => splitIds.includes(site.id));

  /** Adds or removes a site from split view, keeping at least two. */
  const toggleSplitSite = (id: string): boolean => {
    if (splitIds.includes(id)) {
      if (splitSites.length <= MIN_SPLIT) return false;
      setSplitIds(splitIds.filter((x) => x !== id));
    } else {
      setSplitIds([...splitIds, id]);
    }
    return true;
  };

  const toggleLayout = () => setLayout(layout === 'split' ? 'single' : 'split');

  const loaded = layoutLoaded && splitLoaded;

  return { layout, setLayout, toggleLayout, splitSites, toggleSplitSite, loaded };
}
