import type { CouchConfig, RugConfig, ChaiseSide } from '../lib/types';

type Props = {
  couch: CouchConfig;
  setCouch: (c: CouchConfig) => void;
  rug: RugConfig;
  setRug: (r: RugConfig) => void;
  showAnnotations: boolean;
  setShowAnnotations: (b: boolean) => void;
};

export default function ControlsPanel({
  couch,
  setCouch,
  rug,
  setRug,
  showAnnotations,
  setShowAnnotations,
}: Props) {
  return (
    <div className="space-y-5">
      <Section title="Couch">
        <Slider
          label="Width"
          value={couch.widthInches}
          min={60}
          max={130}
          step={1}
          unit='"'
          onChange={(v) => setCouch({ ...couch, widthInches: v })}
        />
        <Slider
          label="Depth"
          value={couch.depthInches}
          min={32}
          max={50}
          step={1}
          unit='"'
          onChange={(v) => setCouch({ ...couch, depthInches: v })}
          hint="Deeper couches eat walking room"
        />
      </Section>

      <Section title="Chaise">
        <div className="grid grid-cols-2 gap-2">
          {(['none', 'left', 'right', 'reversible'] as ChaiseSide[]).map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setCouch({ ...couch, chaise: opt })}
              className={
                'text-xs px-2.5 py-1.5 rounded-md border transition ' +
                (couch.chaise === opt
                  ? 'bg-ink text-white border-ink'
                  : 'bg-white text-ink border-line hover:border-gray-400')
              }
            >
              {opt === 'none' ? 'None' : opt[0].toUpperCase() + opt.slice(1)}
            </button>
          ))}
        </div>
        <Slider
          label="Chaise depth (perpendicular to back)"
          value={couch.chaiseDepthInches}
          min={50}
          max={80}
          step={1}
          unit='"'
          disabled={couch.chaise === 'none'}
          onChange={(v) => setCouch({ ...couch, chaiseDepthInches: v })}
        />
        <Slider
          label="Chaise width"
          value={couch.chaiseWidthInches}
          min={28}
          max={44}
          step={1}
          unit='"'
          disabled={couch.chaise === 'none'}
          onChange={(v) => setCouch({ ...couch, chaiseWidthInches: v })}
        />
      </Section>

      <Section title="Rug">
        <Slider
          label="Width"
          value={rug.widthInches}
          min={48}
          max={120}
          step={6}
          unit='"'
          onChange={(v) => setRug({ ...rug, widthInches: v })}
          hint={`${(rug.widthInches / 12).toFixed(1)}'`}
        />
        <Slider
          label="Length"
          value={rug.lengthInches}
          min={36}
          max={108}
          step={6}
          unit='"'
          onChange={(v) => setRug({ ...rug, lengthInches: v })}
          hint={`${(rug.lengthInches / 12).toFixed(1)}'`}
        />
      </Section>

      <Section title="Display">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={showAnnotations}
            onChange={(e) => setShowAnnotations(e.target.checked)}
            className="rounded border-line"
          />
          Show measurement annotations
        </label>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted mb-3">{title}</h3>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
  hint,
  disabled,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  onChange: (v: number) => void;
  hint?: string;
  disabled?: boolean;
}) {
  return (
    <div className={disabled ? 'opacity-40 pointer-events-none' : ''}>
      <div className="flex justify-between items-baseline mb-1">
        <label className="text-sm text-ink">{label}</label>
        <span className="text-sm font-medium tabular-nums">
          {value}
          {unit ?? ''} {hint && <span className="text-muted text-xs ml-1">{hint}</span>}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}
