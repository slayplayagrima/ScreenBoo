import { useEffect, useState } from 'react';
import { selectedSiteItem } from '@/lib/storage';
import { DEFAULT_SITE_ID } from '@/lib/sites';

/** Selected site id, saved in extension storage and synced across open panels. */
export function useSelectedSite() {
  const [selectedId, setSelectedId] = useState(DEFAULT_SITE_ID);

  useEffect(() => {
    selectedSiteItem.getValue().then(setSelectedId);
    const unwatch = selectedSiteItem.watch((value) => setSelectedId(value));
    return unwatch;
  }, []);

  const select = (id: string) => {
    setSelectedId(id);
    selectedSiteItem.setValue(id);
  };

  return [selectedId, select] as const;
}
