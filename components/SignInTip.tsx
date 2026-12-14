import { useEffect, useState } from 'react';
import type { ChatSite } from '@/lib/sites';
import { signInTipDismissedItem } from '@/lib/storage';
import './SignInTip.css';

/** One-time tip: signing in works best in a normal tab, the panel then reuses it. */
export default function SignInTip({ site }: { site: ChatSite }) {
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    signInTipDismissedItem.getValue().then(setDismissed);
  }, []);

  if (dismissed) return null;

  const dismiss = () => {
    setDismissed(true);
    signInTipDismissedItem.setValue(true);
  };
  const openInTab = () => browser.tabs.create({ url: site.url });

  return (
    <div className="sign-in-tip" role="note">
      <span className="sign-in-tip__text">
        Not signed in? Sign in to {site.name} once in a normal tab, then press reload here.
      </span>
      <button className="sign-in-tip__link" onClick={openInTab}>
        Open tab
      </button>
      <button className="sign-in-tip__close" aria-label="Dismiss tip" onClick={dismiss}>
        ×
      </button>
    </div>
  );
}
