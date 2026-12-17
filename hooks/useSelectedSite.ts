import { useEffect, useState } from 'react';
import { selectedSiteItem } from '@/lib/storage';
import { DEFAULT_SITE_ID } from '@/lib/sites';

/**
 * Selected site id, saved in extension storage and synced across open panels.
 * `loaded` turns true once the saved choice has been read.
 */
export function useSelectedSite() {
  const [selectedId, setSelectedId] = useState(DEFAULT_SITE_ID);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    selectedSiteItem.getValue().then((id) => {
      setSelectedId(id);
      setLoaded(true);
    });
    const unwatch = selectedSiteItem.watch((value) => setSelectedId(value));
    return unwatch;
  }, []);

  const select = (id: string) => {
    setSelectedId(id);
    selectedSiteItem.setValue(id);
  };

  return [selectedId, select, loaded] as const;
}
