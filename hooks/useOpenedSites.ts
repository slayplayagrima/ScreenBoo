import { useEffect, useState } from 'react';

/**
 * Ids of the sites opened so far in this panel. A site's frame is created the first
 * time you open it and then kept, so switching tabs doesn't reload the chat.
 */
export function useOpenedSites(selectedId: string): Set<string> {
  const [opened, setOpened] = useState<Set<string>>(() => new Set([selectedId]));

  useEffect(() => {
    setOpened((current) => (current.has(selectedId) ? current : new Set(current).add(selectedId)));
  }, [selectedId]);

  return opened;
}
