import { useState } from 'react';
import { LayoutDashboard, RotateCcw, Sofa } from 'lucide-react';
import clsx from 'clsx';
import FloorPlan from './components/FloorPlan';
import ControlsPanel from './components/ControlsPanel';
import ClearanceReadout from './components/ClearanceReadout';
import OptionsTable from './components/OptionsTable';
import { COUCH_DEFAULTS, RUG_DEFAULTS } from './data/apartment';
import type { CouchConfig, LayoutOffsets, RugConfig } from './lib/types';

type Tab = 'plan' | 'options';

const DEFAULT_COUCH: CouchConfig = {
  widthInches: COUCH_DEFAULTS.width,
  depthInches: COUCH_DEFAULTS.depth,
  chaise: 'none',
  chaiseDepthInches: COUCH_DEFAULTS.chaiseExtensionDepth,
  chaiseWidthInches: COUCH_DEFAULTS.chaiseWidth,
};

const DEFAULT_RUG: RugConfig = {
  widthInches: RUG_DEFAULTS.widthInches,
  lengthInches: RUG_DEFAULTS.lengthInches,
};

export default function App() {
  const [tab, setTab] = useState<Tab>('plan');
  const [couch, setCouch] = useState<CouchConfig>(DEFAULT_COUCH);
  const [rug, setRug] = useState<RugConfig>(DEFAULT_RUG);
  const [offsets, setOffsets] = useState<LayoutOffsets>({});
  const [showAnnotations, setShowAnnotations] = useState(true);

  function resetLayout() {
    setCouch(DEFAULT_COUCH);
    setRug(DEFAULT_RUG);
    setOffsets({});
  }

  return (
    <div className="min-h-full">
      <header className="border-b border-line bg-white">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <div className="text-xs uppercase tracking-wider text-muted">Carnegie Mews · Apt 12C</div>
            <h1 className="text-lg font-semibold">Layout & couch picker</h1>
          </div>
          <nav className="flex items-center gap-1 bg-gray-100 rounded-md p-1">
            <TabButton active={tab === 'plan'} onClick={() => setTab('plan')} icon={<LayoutDashboard size={14} />}>
              Floor plan
            </TabButton>
            <TabButton active={tab === 'options'} onClick={() => setTab('options')} icon={<Sofa size={14} />}>
              Couch options
            </TabButton>
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-6">
        {tab === 'plan' ? (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">
            <div className="rounded-lg border border-line bg-white p-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-muted">
                  Drag the couch, coffee table, dining table, or rug to reposition.
                </p>
                <button
                  type="button"
                  onClick={resetLayout}
                  className="flex items-center gap-1.5 text-xs px-2.5 py-1 rounded border border-line hover:border-gray-400 hover:bg-gray-50 transition"
                  title="Reset couch, rug, and all dragged positions"
                >
                  <RotateCcw size={12} />
                  Reset layout
                </button>
              </div>
              <FloorPlan
                couch={couch}
                rug={rug}
                offsets={offsets}
                setOffsets={setOffsets}
                showAnnotations={showAnnotations}
              />
            </div>
            <aside className="space-y-6">
              <div className="rounded-lg border border-line bg-white p-4">
                <ControlsPanel
                  couch={couch}
                  setCouch={setCouch}
                  rug={rug}
                  setRug={setRug}
                  showAnnotations={showAnnotations}
                  setShowAnnotations={setShowAnnotations}
                />
              </div>
              <div className="rounded-lg border border-line bg-white p-4">
                <ClearanceReadout couch={couch} offsets={offsets} />
              </div>
            </aside>
          </div>
        ) : (
          <OptionsTable
            onSeeInPlan={(next) => {
              setCouch({ ...couch, ...next });
              setTab('plan');
            }}
          />
        )}
      </main>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={clsx(
        'flex items-center gap-1.5 text-sm px-3 py-1.5 rounded transition',
        active ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink',
      )}
    >
      {icon}
      {children}
    </button>
  );
}
