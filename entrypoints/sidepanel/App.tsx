import { useState } from 'react';
import ChatFrame from '@/components/ChatFrame';
import Header from '@/components/Header';
import SignInTip from '@/components/SignInTip';
import SiteTabs from '@/components/SiteTabs';
import { SITES, getSite } from '@/lib/sites';
import { useFrameRules } from '@/hooks/useFrameRules';
import { useOpenedSites } from '@/hooks/useOpenedSites';
import { useSelectedSite } from '@/hooks/useSelectedSite';
import './App.css';

export default function App() {
  const [selectedId, setSelectedId] = useSelectedSite();
  const opened = useOpenedSites(selectedId);
  const [reloadKeys, setReloadKeys] = useState<Record<string, number>>({});
  const rulesReady = useFrameRules();
  const site = getSite(selectedId);

  const reload = (id: string) => setReloadKeys((keys) => ({ ...keys, [id]: (keys[id] ?? 0) + 1 }));

  return (
    <div className="app">
      <Header site={site} onReload={() => reload(site.id)} />
      <SiteTabs sites={SITES} selectedId={selectedId} onSelect={setSelectedId} />
      <SignInTip site={site} />
      <main className="app__content">
        {rulesReady &&
          SITES.filter((s) => opened.has(s.id)).map((s) => (
            <ChatFrame
              key={s.id}
              site={s}
              visible={s.id === selectedId}
              reloadKey={reloadKeys[s.id] ?? 0}
              onReload={() => reload(s.id)}
            />
          ))}
      </main>
    </div>
  );
}
