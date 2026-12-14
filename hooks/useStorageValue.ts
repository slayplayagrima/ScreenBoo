import { useEffect, useState } from 'react';
import type { WxtStorageItem } from '#imports';

/** Reads a storage item, follows its changes, and returns a setter that saves it. */
export function useStorageValue<T>(item: WxtStorageItem<T, Record<string, unknown>>, initial: T) {
  const [value, setValue] = useState<T>(initial);

  useEffect(() => {
    item.getValue().then(setValue);
    return item.watch((next) => setValue(next));
  }, [item]);

  const save = (next: T) => {
    setValue(next);
    item.setValue(next);
  };

  return [value, save] as const;
}
