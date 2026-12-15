import { useEffect, useState } from 'react';

/**
 * Ids of the sites opened so far in this panel. A site's frame is created the first
 * time it's shown and then kept, so switching tabs or layouts doesn't reload the chat.
 */
export function useOpenedSites(visibleIds: string[]): Set<string> {
  const [opened, setOpened] = useState<Set<string>>(() => new Set(visibleIds));
  const key = visibleIds.join(',');

  useEffect(() => {
    setOpened((current) =>
      visibleIds.every((id) => current.has(id)) ? current : new Set([...current, ...visibleIds]),
    );
  }, [key]);

  return opened;
}
