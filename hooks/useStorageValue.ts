import { useEffect, useState } from 'react';
import type { WxtStorageItem } from '#imports';

/**
 * Reads a storage item, follows its changes, and returns a setter that saves it.
 * The third value turns true once the saved value has been read.
 */
export function useStorageValue<T>(item: WxtStorageItem<T, Record<string, unknown>>, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    item.getValue().then((saved) => {
      setValue(saved);
      setLoaded(true);
    });
    return item.watch((next) => setValue(next));
  }, [item]);

  const save = (next: T) => {
    setValue(next);
    item.setValue(next);
  };

  return [value, save, loaded] as const;
}
