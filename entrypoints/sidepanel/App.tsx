import Header from '@/components/Header';
import SiteTabs from '@/components/SiteTabs';
import SiteView from '@/components/SiteView';
import { SITES, getSite } from '@/lib/sites';
import { useSelectedSite } from '@/hooks/useSelectedSite';
import './App.css';

export default function App() {
  const [selectedId, setSelectedId] = useSelectedSite();
  const site = getSite(selectedId);

  return (
    <div className="app">
      <Header />
      <SiteTabs sites={SITES} selectedId={selectedId} onSelect={setSelectedId} />
      <main className="app__content">
        <SiteView site={site} />
      </main>
    </div>
  );
}
