import { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpDown, ExternalLink, Star, Trash2 } from 'lucide-react';
import clsx from 'clsx';
import { COUCHES } from '../data/couches';
import type { Couch, CouchConfig } from '../lib/types';
import { compatibilityClasses, compatibilityLabel, scoreCompatibility } from '../lib/compatibility';
import { PRIORITY_RANK, usePreferences, type Priority } from '../lib/preferences';
type SortKey = 'name' | 'collection' | 'widthInches' | 'depthInches' | 'priceUsd' | 'priority';
type SortDir = 'asc' | 'desc';

type Props = {
  onSeeInPlan: (next: Partial<CouchConfig>) => void;
};

const ALL_COLLECTIONS: Couch['collection'][] = [
  'Axis',
  'Axis Classic',
  'Barrett II',
  'Lounge',
  'Lounge Classic',
];

function effectivePrice(c: Couch, firstPurchase10: boolean): number {
  if (c.isOnSale && c.salePriceUsd !== undefined) return c.salePriceUsd;
  if (firstPurchase10) return Math.round(c.priceUsd * 0.9 * 100) / 100;
  return c.priceUsd;
}

export default function OptionsTable({ onSeeInPlan }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>('widthInches');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const [collections, setCollections] = useState<Set<Couch['collection']>>(new Set(ALL_COLLECTIONS));
  const [maxWidth, setMaxWidth] = useState(140);
  const [maxDepth, setMaxDepth] = useState(120);
  const [storageOnly, setStorageOnly] = useState(false);
  const [sleeperOnly, setSleeperOnly] = useState(false);
  const [saleOnly, setSaleOnly] = useState(false);
  const [excludeL, setExcludeL] = useState(false);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [firstPurchase10, setFirstPurchase10] = useState(true);

  const { prefs, getPref, toggleFavorite, setPriority, clearAll, favoriteCount } =
    usePreferences();

  const rows = useMemo(() => {
    const filtered = COUCHES.filter((c) => {
      if (!collections.has(c.collection)) return false;
      if (c.widthInches > maxWidth) return false;
      if (c.depthInches > maxDepth) return false;
      if (storageOnly && !c.hasStorage) return false;
      if (sleeperOnly && !c.hasSleeper) return false;
      if (saleOnly && !c.isOnSale) return false;
      if (excludeL && c.isLShape) return false;
      if (favoritesOnly && !prefs.couches[c.id]?.favorite) return false;
      return true;
    });
    const sorted = [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'priceUsd') {
        cmp = effectivePrice(a, firstPurchase10) - effectivePrice(b, firstPurchase10);
      } else if (sortKey === 'priority') {
        const ar = prefs.couches[a.id]?.priority
          ? PRIORITY_RANK[prefs.couches[a.id]!.priority!]
          : 99;
        const br = prefs.couches[b.id]?.priority
          ? PRIORITY_RANK[prefs.couches[b.id]!.priority!]
          : 99;
        cmp = ar - br;
      } else {
        const av = a[sortKey];
        const bv = b[sortKey];
        cmp =
          typeof av === 'number' && typeof bv === 'number'
            ? av - bv
            : String(av).localeCompare(String(bv));
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return sorted;
  }, [
    sortKey,
    sortDir,
    collections,
    maxWidth,
    maxDepth,
    storageOnly,
    sleeperOnly,
    saleOnly,
    excludeL,
    favoritesOnly,
    firstPurchase10,
    prefs,
  ]);

  function toggleSort(k: SortKey) {
    if (k === sortKey) setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    else {
      setSortKey(k);
      setSortDir('asc');
    }
  }

  function toggleCollection(c: Couch['collection']) {
    const next = new Set(collections);
    if (next.has(c)) next.delete(c);
    else next.add(c);
    setCollections(next);
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-line bg-white p-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted mb-3">Filters</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <div className="text-xs text-muted mb-1.5">Collection</div>
            <div className="flex flex-wrap gap-1.5">
              {ALL_COLLECTIONS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => toggleCollection(c)}
                  className={clsx(
                    'text-xs px-2 py-1 rounded-md border transition',
                    collections.has(c)
                      ? 'bg-ink text-white border-ink'
                      : 'bg-white text-muted border-line hover:border-gray-400',
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs text-muted mb-1.5">
              Max width <span className="tabular-nums text-ink font-medium">{maxWidth}"</span>
            </div>
            <input
              type="range"
              min={60}
              max={140}
              value={maxWidth}
              onChange={(e) => setMaxWidth(Number(e.target.value))}
            />
            <div className="text-xs text-muted mt-3 mb-1.5">
              Max footprint depth <span className="tabular-nums text-ink font-medium">{maxDepth}"</span>
            </div>
            <input
              type="range"
              min={32}
              max={120}
              value={maxDepth}
              onChange={(e) => setMaxDepth(Number(e.target.value))}
            />
          </div>

          <div className="flex flex-col gap-1.5 text-sm">
            <Toggle label="Has storage" value={storageOnly} onChange={setStorageOnly} />
            <Toggle label="Has sleeper" value={sleeperOnly} onChange={setSleeperOnly} />
            <Toggle label="On sale only" value={saleOnly} onChange={setSaleOnly} />
            <Toggle label="Exclude L-shapes" value={excludeL} onChange={setExcludeL} />
            <Toggle
              label={`Favorites only${favoriteCount ? ` (${favoriteCount})` : ''}`}
              value={favoritesOnly}
              onChange={setFavoritesOnly}
            />
            <Toggle
              label="Apply 10% first-purchase discount (full-price items)"
              value={firstPurchase10}
              onChange={setFirstPurchase10}
            />
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between text-xs text-muted">
          <span>
            {favoriteCount} favorited · preferences saved to this browser.
          </span>
          {favoriteCount > 0 && (
            <button
              type="button"
              onClick={() => {
                if (confirm('Clear all favorites and priorities?')) clearAll();
              }}
              className="flex items-center gap-1 hover:text-ink"
            >
              <Trash2 size={11} /> Clear all
            </button>
          )}
        </div>
      </div>

      <div className="rounded-lg border border-line bg-white overflow-hidden">
        <div className="overflow-auto max-h-[70vh]">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-gray-50 z-10 border-b border-line">
              <tr className="text-left text-xs text-muted">
                <th className="px-2 py-2 w-[34px]"></th>
                <th className="px-3 py-2 w-[210px]">Image</th>
                <Th label="Name" k="name" sortKey={sortKey} sortDir={sortDir} onClick={toggleSort} />
                <Th label="Collection" k="collection" sortKey={sortKey} sortDir={sortDir} onClick={toggleSort} />
                <Th label="W" k="widthInches" sortKey={sortKey} sortDir={sortDir} onClick={toggleSort} align="right" />
                <Th label="Footprint D" k="depthInches" sortKey={sortKey} sortDir={sortDir} onClick={toggleSort} align="right" />
                <th className="px-3 py-2 text-right">H / Chaise</th>
                <Th label="Price you pay" k="priceUsd" sortKey={sortKey} sortDir={sortDir} onClick={toggleSort} align="right" />
                <th className="px-3 py-2">Tags</th>
                <th className="px-3 py-2">Compatibility</th>
                <Th label="Priority" k="priority" sortKey={sortKey} sortDir={sortDir} onClick={toggleSort} />
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td className="px-3 py-8 text-center text-muted" colSpan={12}>
                    No couches match the current filters.
                  </td>
                </tr>
              ) : (
                rows.map((c) => {
                  const compat = scoreCompatibility(c);
                  const pref = getPref(c.id);
                  return (
                    <tr key={c.id} className="border-t border-line hover:bg-gray-50">
                      <td className="px-2 py-2 text-center">
                        <button
                          type="button"
                          onClick={() => toggleFavorite(c.id)}
                          className="p-1 rounded hover:bg-gray-100"
                          title={pref.favorite ? 'Unfavorite' : 'Favorite'}
                          aria-label={pref.favorite ? 'Unfavorite' : 'Favorite'}
                        >
                          <Star
                            size={16}
                            className={
                              pref.favorite
                                ? 'fill-amber-400 stroke-amber-500'
                                : 'stroke-gray-400'
                            }
                          />
                        </button>
                      </td>
                      <td className="px-3 py-2">
                        <ImageCell url={c.imageUrl} alt={c.name} productUrl={c.productUrl} />
                      </td>
                      <td className="px-3 py-2 font-medium text-ink">{c.name}</td>
                      <td className="px-3 py-2 text-muted">{c.collection}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{c.widthInches}"</td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {c.depthInches}"
                        {c.sofaDepthInches !== undefined && (
                          <div className="text-[10px] text-muted">sofa {c.sofaDepthInches}"</div>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {c.heightInches}"H
                        {c.chaiseDepthInches !== undefined && (
                          <span className="text-muted"> / chaise {c.chaiseDepthInches}"</span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {(() => {
                          const list = c.priceUsd;
                          const onSale = c.isOnSale && c.salePriceUsd !== undefined;
                          // Sale items: use sale price (10% intro discount does NOT stack on sale items).
                          // Full-price items: apply 10% if checkbox on.
                          const youPay = onSale
                            ? c.salePriceUsd!
                            : firstPurchase10
                              ? Math.round(list * 0.9 * 100) / 100
                              : list;
                          const showStrike = onSale || (firstPurchase10 && !onSale);
                          return (
                            <div className="leading-tight">
                              {showStrike && (
                                <div className="text-[11px] text-muted line-through">
                                  ${Math.round(list).toLocaleString()}
                                </div>
                              )}
                              <div className="font-semibold text-ink">
                                ${Math.round(youPay).toLocaleString()}
                              </div>
                              {onSale && (
                                <div className="text-[10px] text-orange-600">sale</div>
                              )}
                              {!onSale && firstPurchase10 && (
                                <div className="text-[10px] text-emerald-700">−10%</div>
                              )}
                            </div>
                          );
                        })()}
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex flex-wrap gap-1">
                          {c.hasStorage && <Badge>Storage</Badge>}
                          {c.hasSleeper && <Badge>Sleeper</Badge>}
                          {c.isOnSale && <Badge tone="orange">Sale</Badge>}
                          {c.isLShape && <Badge tone="gray">L</Badge>}
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        <CompatibilityCell rating={compat.rating} reasons={compat.reasons} />
                      </td>
                      <td className="px-3 py-2">
                        <PrioritySelect
                          value={pref.priority ?? null}
                          onChange={(p) => setPriority(c.id, p)}
                        />
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-2 justify-end">
                          <button
                            type="button"
                            className="text-xs px-2 py-1 rounded border border-line hover:border-gray-400"
                            onClick={() => {
                              // Translate the data row into a floor-plan config.
                              // - True L-shapes have no explicit chaise but a deep
                              //   second leg (depthInches). Render them as a right
                              //   chaise that extends to that depth.
                              // - Reversible chaises default to the right side.
                              const isLAsChaise = c.isLShape && c.chaiseDepthInches === undefined;
                              const chaise: CouchConfig['chaise'] =
                                isLAsChaise || c.chaiseOrientation === 'reversible'
                                  ? 'right'
                                  : c.chaiseOrientation === undefined
                                    ? 'none'
                                    : (c.chaiseOrientation as CouchConfig['chaise']);
                              const chaiseDepthInches = isLAsChaise
                                ? c.depthInches
                                : (c.chaiseDepthInches ?? 65);
                              onSeeInPlan({
                                widthInches: c.widthInches,
                                depthInches: c.sofaDepthInches ?? 38,
                                chaise,
                                chaiseDepthInches,
                              });
                            }}
                          >
                            See in floor plan
                          </button>
                          <a
                            href={c.productUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-muted hover:text-ink"
                            title="Open product page"
                          >
                            <ExternalLink size={14} />
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function Th({
  label,
  k,
  sortKey,
  sortDir,
  onClick,
  align = 'left',
}: {
  label: string;
  k: SortKey;
  sortKey: SortKey;
  sortDir: SortDir;
  onClick: (k: SortKey) => void;
  align?: 'left' | 'right';
}) {
  const active = k === sortKey;
  return (
    <th
      className={clsx('px-3 py-2 select-none cursor-pointer', align === 'right' ? 'text-right' : 'text-left')}
      onClick={() => onClick(k)}
    >
      <span className={clsx('inline-flex items-center gap-1', active && 'text-ink font-semibold')}>
        {label}
        <ArrowUpDown size={11} className={clsx(active ? 'opacity-100' : 'opacity-40')} />
        {active && <span className="text-[10px] text-muted">{sortDir}</span>}
      </span>
    </th>
  );
}

function Badge({
  children,
  tone = 'gray',
}: {
  children: React.ReactNode;
  tone?: 'gray' | 'orange';
}) {
  return (
    <span
      className={clsx(
        'text-[10px] font-medium px-1.5 py-0.5 rounded-md',
        tone === 'orange'
          ? 'bg-orange-50 text-orange-700 ring-1 ring-orange-200'
          : 'bg-gray-100 text-gray-700 ring-1 ring-gray-200',
      )}
    >
      {children}
    </span>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2">
      <input
        type="checkbox"
        checked={value}
        onChange={(e) => onChange(e.target.checked)}
        className="rounded border-line"
      />
      {label}
    </label>
  );
}

const PRIORITY_OPTIONS: { value: Priority; label: string; cls: string }[] = [
  { value: 'high', label: 'High', cls: 'bg-orange-600 text-white border-orange-700 shadow-sm font-semibold' },
  { value: 'medium', label: 'Med', cls: 'bg-sky-600 text-white border-sky-700 shadow-sm font-semibold' },
  { value: 'low', label: 'Low', cls: 'bg-slate-600 text-white border-slate-700 shadow-sm font-semibold' },
];

function PrioritySelect({
  value,
  onChange,
}: {
  value: Priority | null;
  onChange: (p: Priority | null) => void;
}) {
  return (
    <div className="flex items-center gap-1">
      {PRIORITY_OPTIONS.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(active ? null : opt.value)}
            className={clsx(
              'text-[10px] px-1.5 py-0.5 rounded border transition',
              active
                ? opt.cls
                : 'bg-white text-muted border-line hover:border-gray-400',
            )}
            title={active ? `Clear ${opt.label.toLowerCase()} priority` : `Set ${opt.label.toLowerCase()} priority`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

// Renders the compatibility chip with a portal-based hover popover that lists
// the reasons behind the rating, so the user can see WHY a couch is less
// compatible without resorting to slow native tooltips.
function CompatibilityCell({
  rating,
  reasons,
}: {
  rating: 'H' | 'M' | 'L';
  reasons: string[];
}) {
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const ref = useRef<HTMLSpanElement>(null);

  return (
    <>
      <span
        ref={ref}
        className={clsx(
          'inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-md cursor-help',
          compatibilityClasses(rating),
        )}
        onMouseEnter={() => {
          const r = ref.current?.getBoundingClientRect();
          if (!r) return;
          const popW = 320;
          const popH = Math.min(40 + reasons.length * 22, 260);
          const margin = 10;
          let left = r.right + margin;
          if (left + popW > window.innerWidth - 8) {
            left = Math.max(8, r.left - margin - popW);
          }
          let top = r.top + r.height / 2 - popH / 2;
          top = Math.max(8, Math.min(top, window.innerHeight - popH - 8));
          setPos({ left, top });
        }}
        onMouseLeave={() => setPos(null)}
      >
        {compatibilityLabel(rating)}
        <span className="text-[10px] opacity-60">why?</span>
      </span>
      {pos &&
        createPortal(
          <div
            className="pointer-events-none fixed z-50 w-80 rounded-md bg-white ring-1 ring-line shadow-2xl p-3"
            style={{ left: pos.left, top: pos.top }}
          >
            <div className="text-[10px] uppercase tracking-wider text-muted mb-1.5">
              Compatibility · {compatibilityLabel(rating)}
            </div>
            <ul className="space-y-1 text-xs text-ink">
              {reasons.map((r, i) => (
                <li key={i} className="flex gap-1.5">
                  <span className="text-muted">•</span>
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </div>,
          document.body,
        )}
    </>
  );
}

// Renders a product thumbnail. Local images live under /public/couch-images/.
// For external Scene7 URLs we fall back to a clean gray placeholder if the
// asset returns the CB "Not Available" graphic (detected by tiny natural size).
function ImageCell({ url, alt, productUrl }: { url: string; alt: string; productUrl: string }) {
  const [hidden, setHidden] = useState(!url);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const isLocal = url.startsWith('/');
  const src = !url
    ? ''
    : isLocal || url.includes('?')
      ? url
      : `${url}?wid=320&fmt=jpeg&qlt=85`;

  if (hidden) {
    return (
      <a
        href={productUrl}
        target="_blank"
        rel="noreferrer"
        className="flex h-20 w-48 items-center justify-center rounded bg-gray-100 text-[10px] uppercase tracking-wide text-muted hover:bg-gray-200 transition"
        title="View on Crate & Barrel"
      >
        no image
      </a>
    );
  }

  return (
    <div
      ref={ref}
      className="relative h-20 w-48"
      onMouseEnter={() => {
        const r = ref.current?.getBoundingClientRect();
        if (r) {
          // Position the zoom popover to the right of the thumbnail by default;
          // flip to the left if it would overflow the viewport.
          const popW = 720; // 45rem
          const popH = 720; // 45rem
          const margin = 12;
          let left = r.right + margin;
          if (left + popW > window.innerWidth - 8) {
            left = Math.max(8, r.left - margin - popW);
          }
          let top = r.top + r.height / 2 - popH / 2;
          top = Math.max(8, Math.min(top, window.innerHeight - popH - 8));
          setPos({ left, top });
        }
      }}
      onMouseLeave={() => setPos(null)}
    >
      <img
        src={src}
        alt={alt}
        loading="lazy"
        className="h-20 w-48 object-cover rounded bg-gray-50"
        onLoad={(e) => {
          if (isLocal) return;
          const img = e.currentTarget;
          const w = img.naturalWidth;
          if (w < 158) setHidden(true);
        }}
        onError={() => setHidden(true)}
      />
      {pos &&
        createPortal(
          <div
            className="pointer-events-none fixed z-50"
            style={{ left: pos.left, top: pos.top }}
          >
            <img
              src={src}
              alt=""
              className="h-[45rem] w-[45rem] max-w-none object-contain rounded-md bg-white ring-1 ring-line shadow-2xl"
            />
          </div>,
          document.body,
        )}
    </div>
  );
}
