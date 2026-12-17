import { useRef, useState } from 'react';
import AskAllBar from '@/components/AskAllBar';
import ChatFrame from '@/components/ChatFrame';
import Header from '@/components/Header';
import PromptEditor from '@/components/PromptEditor';
import QuickActions from '@/components/QuickActions';
import ScreenBar from '@/components/ScreenBar';
import SignInTip from '@/components/SignInTip';
import SiteTabs from '@/components/SiteTabs';
import Toast from '@/components/Toast';
import { DEFAULT_PROMPTS } from '@/lib/prompts';
import { SITES, getSite } from '@/lib/sites';
import { autoSendItem, captureModeItem, promptsItem, screenAwareItem } from '@/lib/storage';
import { useFrameRules } from '@/hooks/useFrameRules';
import { useLayout } from '@/hooks/useLayout';
import { useOpenedSites } from '@/hooks/useOpenedSites';
import { usePendingPrompt } from '@/hooks/usePendingPrompt';
import { useScreenRequests } from '@/hooks/useScreenRequests';
import { useScreenShare } from '@/hooks/useScreenShare';
import { useScreenToChat } from '@/hooks/useScreenToChat';
import { useSelectedSite } from '@/hooks/useSelectedSite';
import { useSendToChat } from '@/hooks/useSendToChat';
import { useStorageValue } from '@/hooks/useStorageValue';
import { useToast } from '@/hooks/useToast';
import './App.css';

export default function App() {
  const [selectedId, setSelectedId, siteLoaded] = useSelectedSite();
  const {
    layout,
    setLayout,
    toggleLayout,
    splitSites,
    toggleSplitSite,
    loaded: layoutLoaded,
  } = useLayout();
  const split = layout === 'split';
  const rulesReady = useFrameRules();
  const [reloadKeys, setReloadKeys] = useState<Record<string, number>>({});
  const [prompts, setPrompts] = useStorageValue(promptsItem, DEFAULT_PROMPTS);
  const [autoSend, setAutoSend] = useStorageValue(autoSendItem, true);
  const [screenAware, setScreenAware] = useStorageValue(screenAwareItem, false);
  const [captureMode, setCaptureMode] = useStorageValue(captureModeItem, 'visible');
  const [editingPrompts, setEditingPrompts] = useState(false);
  const { toast, show: showToast } = useToast();
  const frames = useRef<Record<string, HTMLIFrameElement | null>>({});
  const site = getSite(selectedId);
  // The chats on screen, and where messages from the panel go.
  const visibleSites = split ? splitSites : [site];
  // Load no chat until your saved choices are read, so we don't load one you didn't pick.
  const choicesLoaded = siteLoaded && layoutLoaded;
  const opened = useOpenedSites(choicesLoaded ? visibleSites.map((s) => s.id) : []);
  const getFrame = (id: string) => frames.current[id] ?? null;
  const screen = useScreenShare();
  /** What screen-aware mode sends, with progress shown for full pages. */
  const captureForMessage = () =>
    screen.capture(captureMode, (done, total) =>
      showToast(`📸 Capturing the whole page… ${done}/${total}`),
    );

  const { busy, sendText, runPrompt, ask } = useSendToChat({
    targets: visibleSites,
    autoSend,
    screenAware,
    capture: captureForMessage,
    getFrame,
    showToast,
  });
  usePendingPrompt(sendText, rulesReady);

  const { snap, changeScreenAware } = useScreenToChat({
    site,
    sharing: screen.sharing,
    captureMode,
    capture: screen.capture,
    getFrame,
    setScreenAware,
    showToast,
  });
  useScreenRequests({
    enabled: screenAware,
    capture: captureForMessage,
    onCaptured: () => showToast(`📸 Your screen was added to the message.`),
  });

  const selectSplitSite = (id: string) => {
    if (!toggleSplitSite(id)) showToast('Split view needs at least two chats.');
  };

  /** From a split pane: show that chat on its own. */
  const focusSite = (id: string) => {
    setSelectedId(id);
    setLayout('single');
  };

  const share = async () => {
    const result = await screen.start();
    if (result === 'failed') {
      showToast(
        "Couldn't start sharing. On a Mac, allow Chrome under System Settings → Privacy & Security → Screen Recording.",
        'error',
      );
    }
    if (result !== 'started') return;
    showToast(
      screenAware
        ? 'Sharing. Each message you send now includes this screen.'
        : 'Sharing. Use 📸 Add now, or turn on Screen-aware to include it in every message.',
    );
  };

  const reload = (id: string) => setReloadKeys((keys) => ({ ...keys, [id]: (keys[id] ?? 0) + 1 }));

  return (
    <div className="app">
      <Header
        site={site}
        layout={layout}
        onReload={() => reload(site.id)}
        onToggleLayout={toggleLayout}
      />
      <SiteTabs
        sites={SITES}
        activeIds={visibleSites.map((s) => s.id)}
        multi={split}
        onSelect={split ? selectSplitSite : setSelectedId}
      />
      <QuickActions
        prompts={prompts}
        autoSend={autoSend}
        busy={busy}
        onRun={runPrompt}
        onAutoSendChange={setAutoSend}
        onEditPrompts={() => setEditingPrompts(true)}
      />
      <ScreenBar
        stream={screen.stream}
        screenAware={screenAware}
        captureMode={captureMode}
        onShare={share}
        onStop={screen.stop}
        onSnap={snap}
        onScreenAwareChange={changeScreenAware}
        onCaptureModeChange={setCaptureMode}
      />
      <SignInTip site={site} />
      <main className={`app__content${split ? ' app__content--split' : ''}`}>
        {rulesReady &&
          choicesLoaded &&
          SITES.filter((s) => opened.has(s.id)).map((s) => (
            <ChatFrame
              key={s.id}
              site={s}
              visible={visibleSites.includes(s)}
              reloadKey={reloadKeys[s.id] ?? 0}
              onReload={() => reload(s.id)}
              frameRef={(element) => {
                frames.current[s.id] = element;
              }}
              onFocus={split ? () => focusSite(s.id) : undefined}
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
      {split && <AskAllBar sites={splitSites} busy={busy} screenAware={screenAware} onAsk={ask} />}
    </div>
  );
}
