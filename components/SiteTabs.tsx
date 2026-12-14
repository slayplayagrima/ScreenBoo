import type { ChatSite } from '@/lib/sites';
import './SiteTabs.css';

interface Props {
  sites: ChatSite[];
  selectedId: string;
  onSelect: (id: string) => void;
}

export default function SiteTabs({ sites, selectedId, onSelect }: Props) {
  return (
    <nav className="site-tabs" role="tablist" aria-label="Chat sites">
      {sites.map((site) => {
        const selected = site.id === selectedId;
        return (
          <button
            key={site.id}
            role="tab"
            aria-selected={selected}
            className={`site-tabs__tab${selected ? ' site-tabs__tab--active' : ''}`}
            style={{ '--site-color': site.color } as React.CSSProperties}
            onClick={() => onSelect(site.id)}
          >
            <span className="site-tabs__dot" />
            {site.name}
          </button>
        );
      })}
    </nav>
  );
}
