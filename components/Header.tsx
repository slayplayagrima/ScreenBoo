import type { ChatSite } from '@/lib/sites';
import type { Layout } from '@/lib/storage';
import IconButton from './IconButton';
import './Header.css';

interface Props {
  site: ChatSite;
  layout: Layout;
  onReload: () => void;
  onToggleLayout: () => void;
}

export default function Header({ site, layout, onReload, onToggleLayout }: Props) {
  const openInTab = () => browser.tabs.create({ url: site.url });
  const split = layout === 'split';

  return (
    <header className="header">
      <img className="header__logo" src="/icon/32.png" alt="" width={20} height={20} />
      <span className="header__title">ScreenBoo</span>
      <div className="header__actions">
        {!split && (
          <>
            <IconButton label={`Reload ${site.name}`} onClick={onReload}>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                <path d="M21 3v6h-6" />
              </svg>
            </IconButton>
            <IconButton label={`Open ${site.name} in a new tab`} onClick={openInTab}>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M14 3h7v7" />
                <path d="M10 14 21 3" />
                <path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5" />
              </svg>
            </IconButton>
          </>
        )}
        <IconButton
          label={split ? 'Show one chat' : 'Split view: several chats side by side'}
          onClick={onToggleLayout}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {split ? (
              <rect x="3" y="4" width="18" height="16" rx="2" />
            ) : (
              <>
                <rect x="3" y="4" width="18" height="16" rx="2" />
                <path d="M12 4v16" />
              </>
            )}
          </svg>
        </IconButton>
      </div>
    </header>
  );
}
