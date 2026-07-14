import { useCallback, useEffect, useState } from 'react';
import { MATERIAL_BY_ID } from '../../shared/catalog';
import type {
  GatherHaul,
  GiftContents,
  OpenedGift,
  SendResponse,
  StateResponse,
} from '../../shared/types';
import { ApiClientError, client } from './api';
import { MaterialMark } from './components/MaterialMark';
import { CraftScreen } from './screens/CraftScreen';
import { GatherScreen } from './screens/GatherScreen';
import { HomeScreen } from './screens/HomeScreen';
import { SendOffScreen } from './screens/SendOffScreen';
import { ShelfScreen } from './screens/ShelfScreen';
import { UnwrapScreen } from './screens/UnwrapScreen';
import { WallScreen } from './screens/WallScreen';

type Boot = 'loading' | 'signin' | 'error' | 'ready';
type Tab = 'doormat' | 'wall' | 'shelf';
type Flow =
  | { kind: 'idle' }
  | { kind: 'gather'; replyToGiftId?: string; replyToName?: string }
  | { kind: 'craft'; replyToGiftId?: string; replyToName?: string }
  | { kind: 'sendoff'; result: SendResponse; contents: GiftContents };

export function App() {
  const [boot, setBoot] = useState<Boot>('loading');
  const [state, setState] = useState<StateResponse | null>(null);
  const [tab, setTab] = useState<Tab>('doormat');
  const [flow, setFlow] = useState<Flow>({ kind: 'idle' });
  const [toast, setToast] = useState<string | null>(null);

  const say = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 3500);
  }, []);

  const refresh = useCallback(async (): Promise<StateResponse | null> => {
    try {
      const next = await client.state();
      setState(next);
      setBoot('ready');
      return next;
    } catch (error) {
      if (error instanceof ApiClientError && error.code === 'unauthenticated') {
        setBoot('signin');
      } else {
        setBoot((prev) => (prev === 'ready' ? prev : 'error'));
        if (error instanceof Error) console.error('state failed:', error.message);
      }
      return null;
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const onOpened = useCallback((gift: OpenedGift) => {
    setState((prev) =>
      prev
        ? {
            ...prev,
            doormat: { ...prev.doormat, opened: true, gift },
            bonusParcelWaiting: false,
          }
        : prev
    );
  }, []);

  const startCraftFlow = useCallback(
    (replyTo?: { giftId: string; name: string }) => {
      if (!state) return;
      const replyProps = replyTo
        ? { replyToGiftId: replyTo.giftId, replyToName: replyTo.name }
        : {};
      setFlow(
        state.gathered
          ? { kind: 'craft', ...replyProps }
          : { kind: 'gather', ...replyProps }
      );
    },
    [state]
  );

  const onGathered = useCallback((haul: GatherHaul) => {
    setState((prev) => (prev ? { ...prev, gathered: haul, hasPlayedGatherBefore: true } : prev));
    setFlow((prev) =>
      prev.kind === 'gather'
        ? {
            kind: 'craft',
            ...(prev.replyToGiftId
              ? { replyToGiftId: prev.replyToGiftId, replyToName: prev.replyToName }
              : {}),
          }
        : prev
    );
  }, []);

  const onSent = useCallback((result: SendResponse, contents: GiftContents) => {
    setFlow({ kind: 'sendoff', result, contents });
  }, []);

  const onSendOffDone = useCallback(async () => {
    setFlow({ kind: 'idle' });
    setTab('doormat');
    await refresh();
  }, [refresh]);

  // ------- boot states -------------------------------------------------------

  if (boot === 'loading') {
    return (
      <div className="center-stage">
        <div className="spinner" />
        <p className="t-soft">Checking the doormat…</p>
      </div>
    );
  }

  if (boot === 'signin') {
    return (
      <div className="center-stage">
        <span style={{ fontSize: 44 }}>🎁</span>
        <h1 className="h-display h-lg">A parcel is waiting for you</h1>
        <p className="t-soft">Log in to Reddit to open it — opening is the whole fun.</p>
      </div>
    );
  }

  if (boot === 'error' || !state) {
    return (
      <div className="center-stage">
        <span style={{ fontSize: 44 }}>📮</span>
        <h1 className="h-display h-lg">The mail truck hit a pothole</h1>
        <p className="t-soft">Couldn’t reach the Post Office. Give it another go?</p>
        <button type="button" className="btn btn-primary" onClick={() => void refresh()}>
          Retry
        </button>
      </div>
    );
  }

  // ------- full-screen flow moments ------------------------------------------

  if (flow.kind === 'gather') {
    return (
      <GatherScreen
        materialIds={state.today.materialIds}
        canSkip={state.hasPlayedGatherBefore}
        festival={state.street.festivalToday}
        onDone={onGathered}
        onError={say}
      />
    );
  }

  if (flow.kind === 'craft') {
    return (
      <CraftScreen
        state={state}
        replyToGiftId={flow.replyToGiftId}
        replyToName={flow.replyToName}
        onSent={onSent}
        onBack={() => setFlow({ kind: 'idle' })}
        onError={say}
      />
    );
  }

  if (flow.kind === 'sendoff') {
    return (
      <SendOffScreen
        result={flow.result}
        contents={flow.contents}
        notifOptIn={state.profile.notifOptIn}
        onDone={() => void onSendOffDone()}
      />
    );
  }

  // ------- tabbed app ---------------------------------------------------------

  const showUnwrap = tab === 'doormat' && !state.doormat.opened;

  return (
    <div className="app">
      <header className="app-header">
        <div className="brand">
          Par<em>cel</em>
        </div>
        <span
          className="day-chip"
          aria-label={`Day ${state.today.dayNumber}: ${state.today.materialIds
            .map((id) => MATERIAL_BY_ID.get(id)?.name ?? id)
            .join(', ')}`}
        >
          Day {state.today.dayNumber}
          <span className="day-materials" aria-hidden="true">
            {state.today.materialIds.map((id) => (
              <MaterialMark key={id} id={id} size={11} />
            ))}
          </span>
        </span>
        {state.profile.streak > 0 && (
          <span className="streak-flame" title={`${state.profile.streak}-day sending streak`}>
            🔥 {state.profile.streak}
          </span>
        )}
      </header>

      <main className="app-main">
        {toast && (
          <div className="unlock-toast" role="status" style={{ marginBottom: 10 }}>
            {toast}
          </div>
        )}
        {tab === 'doormat' &&
          (showUnwrap ? (
            <UnwrapScreen
              parcel={state.doormat.parcel}
              bonus={state.bonusParcelWaiting}
              festival={state.street.festivalToday}
              recap={state.recap}
              onOpened={onOpened}
              onError={say}
            />
          ) : (
            <HomeScreen
              state={state}
              onCraft={startCraftFlow}
              onReported={() => void refresh()}
              onSeeShelf={() => setTab('shelf')}
              onError={say}
            />
          ))}
        {tab === 'wall' && <WallScreen onError={say} />}
        {tab === 'shelf' && <ShelfScreen onError={say} />}
      </main>

      <nav className="app-tabs" aria-label="sections">
        <button
          type="button"
          className={`tab-btn${tab === 'doormat' ? ' is-active' : ''}`}
          onClick={() => setTab('doormat')}
        >
          <span className="tab-ico">🚪</span>Doormat
        </button>
        <button
          type="button"
          className={`tab-btn${tab === 'wall' ? ' is-active' : ''}`}
          onClick={() => setTab('wall')}
        >
          <span className="tab-ico">💌</span>Wall
        </button>
        <button
          type="button"
          className={`tab-btn${tab === 'shelf' ? ' is-active' : ''}`}
          onClick={() => setTab('shelf')}
        >
          <span className="tab-ico">🗄️</span>Shelf
        </button>
      </nav>
    </div>
  );
}
