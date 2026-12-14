import type { ChatSite } from '@/lib/sites';
import './SiteView.css';

interface Props {
  site: ChatSite;
  message?: string;
  onRetry?: () => void;
}

/** A card for a site that can't be shown in the panel right now, with ways forward. */
export default function SiteView({ site, message, onRetry }: Props) {
  const openInTab = () => browser.tabs.create({ url: site.url });

  return (
    <section className="site-view" style={{ '--site-color': site.color } as React.CSSProperties}>
      <div className="site-view__badge">{site.name.charAt(0)}</div>
      <h2 className="site-view__title">{site.name}</h2>
      <p className="site-view__text">
        {message ?? `${site.name} will load right here in the sidebar.`}
      </p>
      <div className="site-view__buttons">
        {onRetry && (
          <button className="site-view__button site-view__button--secondary" onClick={onRetry}>
            Try again
          </button>
        )}
        <button className="site-view__button" onClick={openInTab}>
          Open in a new tab
        </button>
      </div>
    </section>
  );
}
