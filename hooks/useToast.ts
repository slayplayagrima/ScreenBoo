import { useCallback, useRef, useState } from 'react';

export type ToastKind = 'info' | 'error';
export interface ToastState {
  message: string;
  kind: ToastKind;
}

/** A short message at the bottom of the panel that hides itself. */
export function useToast(durationMs = 4000) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const show = useCallback(
    (message: string, kind: ToastKind = 'info') => {
      clearTimeout(timer.current);
      setToast({ message, kind });
      timer.current = setTimeout(() => setToast(null), durationMs);
    },
    [durationMs],
  );

  return { toast, show };
}
