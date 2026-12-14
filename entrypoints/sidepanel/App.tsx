import { useRef, useState } from 'react';
import ChatFrame from '@/components/ChatFrame';
import Header from '@/components/Header';
import PromptEditor from '@/components/PromptEditor';
import QuickActions from '@/components/QuickActions';
import SignInTip from '@/components/SignInTip';
import SiteTabs from '@/components/SiteTabs';
import Toast from '@/components/Toast';
import { DEFAULT_PROMPTS } from '@/lib/prompts';
import { SITES, getSite } from '@/lib/sites';
import { autoSendItem, promptsItem } from '@/lib/storage';
import { useFrameRules } from '@/hooks/useFrameRules';
import { useOpenedSites } from '@/hooks/useOpenedSites';
import { usePendingPrompt } from '@/hooks/usePendingPrompt';
import { useSelectedSite } from '@/hooks/useSelectedSite';
import { useSendToChat } from '@/hooks/useSendToChat';
import { useStorageValue } from '@/hooks/useStorageValue';
import { useToast } from '@/hooks/useToast';
import './App.css';

export default function App() {
  const [selectedId, setSelectedId] = useSelectedSite();
  const opened = useOpenedSites(selectedId);
  const rulesReady = useFrameRules();
  const [reloadKeys, setReloadKeys] = useState<Record<string, number>>({});
  const [prompts, setPrompts] = useStorageValue(promptsItem, DEFAULT_PROMPTS);
  const [autoSend, setAutoSend] = useStorageValue(autoSendItem, true);
  const [editingPrompts, setEditingPrompts] = useState(false);
  const { toast, show: showToast } = useToast();
  const frames = useRef<Record<string, HTMLIFrameElement | null>>({});
  const site = getSite(selectedId);

  const { busy, sendText, runPrompt } = useSendToChat({
    site,
    autoSend,
    getFrame: (id) => frames.current[id] ?? null,
    showToast,
  });
  usePendingPrompt(sendText, rulesReady);

  const reload = (id: string) => setReloadKeys((keys) => ({ ...keys, [id]: (keys[id] ?? 0) + 1 }));

  return (
    <div className="app">
      <Header site={site} onReload={() => reload(site.id)} />
      <SiteTabs sites={SITES} selectedId={selectedId} onSelect={setSelectedId} />
      <QuickActions
        prompts={prompts}
        autoSend={autoSend}
        busy={busy}
        onRun={runPrompt}
        onAutoSendChange={setAutoSend}
        onEditPrompts={() => setEditingPrompts(true)}
      />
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
              frameRef={(element) => {
                frames.current[s.id] = element;
              }}
            />
          ))}
        {editingPrompts && (
          <PromptEditor
            prompts={prompts}
            onSave={setPrompts}
            onClose={() => setEditingPrompts(false)}
          />
        )}
        <Toast toast={toast} />
      </main>
    </div>
  );
}
