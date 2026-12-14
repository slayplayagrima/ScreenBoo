import { useEffect, useState } from 'react';
import { installFrameRules } from '@/lib/frameRules';

/**
 * Makes sure the frame rules exist before any chat frame loads. Returns true once
 * they're in place (or if installing failed, so the frames still get a chance).
 */
export function useFrameRules(): boolean {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    installFrameRules()
      .catch((error) => console.error('[screenboo] could not install frame rules', error))
      .finally(() => setReady(true));
  }, []);

  return ready;
}
