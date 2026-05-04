import {
  clearanceCouchToCoffee,
  clearanceCoffeeToTV,
  clearanceCouchToDining,
  clearanceCouchToFoyer,
} from '../lib/geometry';
import type { CouchConfig, LayoutOffsets } from '../lib/types';
import clsx from 'clsx';

type Tier = 'ok' | 'warn' | 'bad';

function tierClasses(t: Tier) {
  return t === 'ok'
    ? 'text-emerald-700 bg-emerald-50 ring-emerald-200'
    : t === 'warn'
      ? 'text-amber-700 bg-amber-50 ring-amber-200'
      : 'text-rose-700 bg-rose-50 ring-rose-200';
}

export default function ClearanceReadout({
  couch,
  offsets = {},
}: {
  couch: CouchConfig;
  offsets?: LayoutOffsets;
}) {
  const couchToCoffee = clearanceCouchToCoffee(couch, offsets);
  const coffeeToTV = clearanceCoffeeToTV(offsets);
  const couchToDining = clearanceCouchToDining(couch, offsets);
  const couchToFoyer = clearanceCouchToFoyer(couch, offsets);

  const items: { label: string; value: number; tier: Tier; rule: string }[] = [
    {
      label: 'Couch ↔ coffee table',
      value: couchToCoffee,
      tier: couchToCoffee < 18 ? 'bad' : couchToCoffee < 24 ? 'warn' : 'ok',
      rule: 'Walking path; flag if <18"',
    },
    {
      label: 'Coffee table ↔ TV stand',
      value: coffeeToTV,
      tier: coffeeToTV < 24 ? 'bad' : coffeeToTV < 30 ? 'warn' : 'ok',
      rule: 'Walking path; flag if <24"',
    },
    {
      label: 'Couch left ↔ dining table',
      value: couchToDining,
      tier: couchToDining <= 0 ? 'bad' : couchToDining < 12 ? 'warn' : 'ok',
      rule: 'Yellow <12", red ≤0"',
    },
    {
      label: 'Couch right ↔ foyer entry',
      value: couchToFoyer,
      tier: couchToFoyer < 0 ? 'bad' : couchToFoyer < 18 ? 'warn' : 'ok',
      rule: 'Yellow <18"',
    },
  ];

  return (
    <div>
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted mb-3">
        Clearances
      </h3>
      <div className="space-y-2">
        {items.map((it) => (
          <div
            key={it.label}
            className={clsx(
              'flex items-center justify-between rounded-md ring-1 px-3 py-2 text-sm',
              tierClasses(it.tier),
            )}
            title={it.rule}
          >
            <span>{it.label}</span>
            <span className="font-semibold tabular-nums">{it.value}"</span>
          </div>
        ))}
      </div>
    </div>
  );
}
