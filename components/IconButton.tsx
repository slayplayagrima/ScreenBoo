import type { ReactNode } from 'react';
import './IconButton.css';

interface Props {
  label: string;
  onClick: () => void;
  children: ReactNode;
}

/** Small square button that shows an icon; the label is used as tooltip and for screen readers. */
export default function IconButton({ label, onClick, children }: Props) {
  return (
    <button className="icon-button" title={label} aria-label={label} onClick={onClick}>
      {children}
    </button>
  );
}
