import type { ToastState } from '@/hooks/useToast';
import './Toast.css';

export default function Toast({ toast }: { toast: ToastState | null }) {
  if (!toast) return null;
  return (
    <div className={`toast toast--${toast.kind}`} role="status">
      {toast.message}
    </div>
  );
}
