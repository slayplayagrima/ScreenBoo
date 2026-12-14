import type { ChatSite } from '@/lib/sites';
import './SiteView.css';

interface Props {
  site: ChatSite;
}

/** Shows the selected chat site. For now a card with a link; the embedded chat comes next. */
export default function SiteView({ site }: Props) {
  const openInTab = () => browser.tabs.create({ url: site.url });

  return (
    <section className="site-view" style={{ '--site-color': site.color } as React.CSSProperties}>
      <div className="site-view__badge">{site.name.charAt(0)}</div>
      <h2 className="site-view__title">{site.name}</h2>
      <p className="site-view__text">{site.name} will load right here in the sidebar.</p>
      <button className="site-view__button" onClick={openInTab}>
        Open {site.name} in a new tab
      </button>
    </section>
  );
}
