import type { ChatSite } from '@/lib/sites';
import './SiteTabs.css';

interface Props {
  sites: ChatSite[];
  /** Ids shown as active: one in single view, several in split view. */
  activeIds: string[];
  /** In split view the tabs work as on/off switches. */
  multi: boolean;
  onSelect: (id: string) => void;
}

export default function SiteTabs({ sites, activeIds, multi, onSelect }: Props) {
  return (
    <nav
      className="site-tabs"
      role={multi ? 'toolbar' : 'tablist'}
      aria-label={multi ? 'Chats in split view' : 'Chat sites'}
    >
      {sites.map((site) => {
        const active = activeIds.includes(site.id);
        return (
          <button
            key={site.id}
            role={multi ? undefined : 'tab'}
            aria-selected={multi ? undefined : active}
            aria-pressed={multi ? active : undefined}
            className={`site-tabs__tab${active ? ' site-tabs__tab--active' : ''}`}
            style={{ '--site-color': site.color } as React.CSSProperties}
            onClick={() => onSelect(site.id)}
          >
            {multi ? (
              <span className="site-tabs__check">{active ? '✓' : ''}</span>
            ) : (
              <span className="site-tabs__dot" />
            )}
            {site.name}
          </button>
        );
      })}
    </nav>
  );
}
