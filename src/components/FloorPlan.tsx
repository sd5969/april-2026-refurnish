import { useMemo, useRef, useState } from 'react';
import {
  ROOM,
  FOYER,
  KITCHEN_ENTRY,
  HALLWAY_ENTRY,
  TOP_WALL_ITEMS,
  RIGHT_WALL_ITEMS,
  DINING_TABLE,
  CLOSET,
} from '../data/apartment';
import {
  couchRect,
  chaiseRect,
  sideTableLeftRect,
  chairRightRect,
  coffeeTableRect,
  diningTableCircle,
  rugRect,
} from '../lib/geometry';
import type { CouchConfig, LayoutOffsets, RugConfig } from '../lib/types';

type Props = {
  couch: CouchConfig;
  rug: RugConfig;
  offsets: LayoutOffsets;
  setOffsets: (next: LayoutOffsets | ((prev: LayoutOffsets) => LayoutOffsets)) => void;
  showAnnotations: boolean;
};

const COLOR = {
  wall: '#111827',
  fixed: '#9ca3af', // neutral gray
  storage: '#a78bfa', // purple
  storageStroke: '#7c3aed',
  couch: '#3b82f6', // blue
  couchStroke: '#1d4ed8',
  coffee: '#fb7185', // coral
  coffeeStroke: '#e11d48',
  dining: '#f59e0b', // amber
  diningStroke: '#b45309',
  carpet: '#10b981',
  opening: '#fde68a',
};

type Tip = { x: number; y: number; label: string; sub: string };

export default function FloorPlan({ couch, rug, offsets, setOffsets, showAnnotations }: Props) {
  const [tip, setTip] = useState<Tip | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<{
    target: 'couch' | 'coffee' | 'dining' | 'rug';
    startSvg: { x: number; y: number };
    startOffset: { x: number; y: number };
  } | null>(null);

  // Build the room polygon (interior, in inches).
  // Includes the top-left 24x24 cutout, the slight trapezoid taper on the
  // left wall (bottom-left inset 5"), and the foyer jut on the right wall.
  const roomPath = useMemo(() => {
    const W = ROOM.topWallWidth;
    const D = ROOM.depth;
    const C = ROOM.cutout;
    const inset = ROOM.bottomLeftInset;
    const foyerTop = D - FOYER.height;
    // Path: start at top-of-cutout, around clockwise.
    return [
      `M ${C.width} 0`,
      `L ${W} 0`,
      `L ${W} ${foyerTop}`,
      `L ${W + FOYER.depth} ${foyerTop}`,
      `L ${W + FOYER.depth} ${D}`,
      `L ${inset} ${D}`,
      // up the slanted left wall to bottom of cutout
      `L ${(inset * (D - C.height)) / D} ${C.height}`,
      `L ${C.width} ${C.height}`,
      'Z',
    ].join(' ');
  }, []);

  const couchR = couchRect(couch, offsets);
  const chaiseR = chaiseRect(couch, offsets);
  const stLeft = sideTableLeftRect(couch, offsets);
  const chairR = chairRightRect(couch, offsets);
  const coffeeR = coffeeTableRect(offsets);
  const dining = diningTableCircle(offsets);
  const rugR = rugRect(rug, offsets);

  // ViewBox padding for labels
  const padL = 16;
  const padR = 16;
  const padT = 22;
  const padB = 22;
  const viewW = ROOM.topWallWidth + FOYER.depth + padL + padR;
  const viewH = ROOM.depth + CLOSET.depth + padT + padB;

  function showTip(label: string, sub: string) {
    return (e: React.MouseEvent<SVGElement>) => {
      const svg = (e.currentTarget.ownerSVGElement ?? e.currentTarget) as SVGSVGElement;
      const pt = svg.createSVGPoint();
      pt.x = e.clientX;
      pt.y = e.clientY;
      const ctm = svg.getScreenCTM();
      if (!ctm) return;
      const p = pt.matrixTransform(ctm.inverse());
      setTip({ x: p.x, y: p.y - 8, label, sub });
    };
  }
  function clearTip() {
    setTip(null);
  }

  // ---- Drag plumbing -----------------------------------------------------
  function svgPoint(e: { clientX: number; clientY: number }): { x: number; y: number } | null {
    const svg = svgRef.current;
    if (!svg) return null;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return null;
    const p = pt.matrixTransform(ctm.inverse());
    return { x: p.x, y: p.y };
  }

  function startDrag(target: 'couch' | 'coffee' | 'dining' | 'rug') {
    return (e: React.MouseEvent<SVGElement>) => {
      e.preventDefault();
      const start = svgPoint(e);
      if (!start) return;
      const startOffset =
        target === 'couch'
          ? { x: offsets.couchX ?? 0, y: 0 }
          : target === 'coffee'
            ? offsets.coffee ?? { x: 0, y: 0 }
            : target === 'dining'
              ? offsets.dining ?? { x: 0, y: 0 }
              : offsets.rug ?? { x: 0, y: 0 };
      dragRef.current = { target, startSvg: start, startOffset };
      setTip(null);

      const onMove = (ev: MouseEvent) => {
        const cur = svgPoint(ev);
        const d = dragRef.current;
        if (!cur || !d) return;
        const dx = cur.x - d.startSvg.x;
        const dy = cur.y - d.startSvg.y;
        const newX = d.startOffset.x + dx;
        const newY = d.startOffset.y + dy;
        if (d.target === 'couch') {
          // Couch slides only along bottom wall (X). Clamp so couch stays in
          // the room (left ≥ inset, right ≤ topWallWidth).
          const couchW = couch.widthInches;
          const tvCenter = TOP_WALL_ITEMS.find((i) => i.id === 'tv')!.startX
            + (TOP_WALL_ITEMS.find((i) => i.id === 'tv')!.endX
              - TOP_WALL_ITEMS.find((i) => i.id === 'tv')!.startX) / 2;
          const minX = ROOM.bottomLeftInset - (tvCenter - couchW / 2);
          const maxX = ROOM.topWallWidth - (tvCenter + couchW / 2);
          const clamped = Math.max(minX, Math.min(maxX, newX));
          setOffsets((prev) => ({ ...prev, couchX: clamped }));
        } else if (d.target === 'coffee') {
          setOffsets((prev) => ({ ...prev, coffee: { x: newX, y: newY } }));
        } else if (d.target === 'dining') {
          setOffsets((prev) => ({ ...prev, dining: { x: newX, y: newY } }));
        } else if (d.target === 'rug') {
          setOffsets((prev) => ({ ...prev, rug: { x: newX, y: newY } }));
        }
      };
      const onUp = () => {
        dragRef.current = null;
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    };
  }
  // ------------------------------------------------------------------------

  return (
    <div className="relative w-full">
      <svg
        ref={svgRef}
        viewBox={`${-padL} ${-padT} ${viewW} ${viewH}`}
        className="w-full h-auto block select-none"
        style={{ maxHeight: '70vh' }}
        role="img"
        aria-label="Studio apartment floor plan"
      >
        {/* light grid (every 12") */}
        {showAnnotations &&
          gridLines(ROOM.topWallWidth + FOYER.depth, ROOM.depth, 12).map((l, i) => (
            <line
              key={`g${i}`}
              x1={l.x1}
              y1={l.y1}
              x2={l.x2}
              y2={l.y2}
              stroke="#f3f4f6"
              strokeWidth={0.4}
            />
          ))}

        {/* Room interior (white floor) */}
        <path d={roomPath} fill="#ffffff" stroke={COLOR.wall} strokeWidth={1.2} />

        {/* Wall openings (drawn as light gold lines on the wall) */}
        {/* Hallway entry on top wall (right end) */}
        <line
          x1={ROOM.topWallWidth - HALLWAY_ENTRY.width}
          y1={0}
          x2={ROOM.topWallWidth}
          y2={0}
          stroke={COLOR.opening}
          strokeWidth={2.4}
          onMouseEnter={showTip('Hallway entry', `${HALLWAY_ENTRY.width}" wide`)}
          onMouseLeave={clearTip}
        />
        {/* Kitchen entry on right wall */}
        <line
          x1={ROOM.topWallWidth}
          y1={KITCHEN_ENTRY.topY}
          x2={ROOM.topWallWidth}
          y2={KITCHEN_ENTRY.topY + KITCHEN_ENTRY.height}
          stroke={COLOR.opening}
          strokeWidth={2.4}
          onMouseEnter={showTip('Kitchen entry', `${KITCHEN_ENTRY.height}" tall`)}
          onMouseLeave={clearTip}
        />

        {/* Cutout label (it's exterior, not part of the room) */}
        <rect
          x={0}
          y={0}
          width={ROOM.cutout.width}
          height={ROOM.cutout.height}
          fill="#f9fafb"
          stroke={COLOR.fixed}
          strokeDasharray="2 2"
          strokeWidth={0.6}
          onMouseEnter={showTip('Wall cutout', `${ROOM.cutout.width}" × ${ROOM.cutout.height}"`)}
          onMouseLeave={clearTip}
        />

        {/* Foyer area (label) */}
        <rect
          x={ROOM.topWallWidth}
          y={ROOM.depth - FOYER.height}
          width={FOYER.depth}
          height={FOYER.height}
          fill="#f3f4f6"
          stroke={COLOR.fixed}
          strokeWidth={0.6}
          onMouseEnter={showTip('Foyer', `${FOYER.depth}" × ${FOYER.height}"`)}
          onMouseLeave={clearTip}
        />
        <text
          x={ROOM.topWallWidth + FOYER.depth / 2}
          y={ROOM.depth - FOYER.height / 2}
          textAnchor="middle"
          fontSize={4.5}
          fill="#6b7280"
        >
          Foyer
        </text>

        {/* Top wall items */}
        {TOP_WALL_ITEMS.filter((i) => i.kind !== 'opening' && i.kind !== 'wall').map((it) => {
          const w = it.endX - it.startX;
          return (
            <g key={it.id}>
              <rect
                x={it.startX}
                y={0}
                width={w}
                height={it.depth}
                fill={COLOR.storage}
                fillOpacity={0.55}
                stroke={COLOR.storageStroke}
                strokeWidth={0.5}
                onMouseEnter={showTip(it.label, `${w}" × ${it.depth}"`)}
                onMouseLeave={clearTip}
              />
              <text
                x={it.startX + w / 2}
                y={it.depth / 2 + 1.5}
                textAnchor="middle"
                fontSize={3.6}
                fill="#312e81"
              >
                {it.label}
              </text>
            </g>
          );
        })}

        {/* Right-wall items (trash, bookcase) */}
        {RIGHT_WALL_ITEMS.map((it) => (
          <g key={it.id}>
            <rect
              x={ROOM.topWallWidth - it.width}
              y={it.topY}
              width={it.width}
              height={it.depth}
              fill={COLOR.storage}
              fillOpacity={0.55}
              stroke={COLOR.storageStroke}
              strokeWidth={0.5}
              onMouseEnter={showTip(it.label, `${it.width}" × ${it.depth}"`)}
              onMouseLeave={clearTip}
            />
          </g>
        ))}

        {/* Closet alcove — sits SOUTH of the bottom wall (like the foyer is
            east of the right wall). The doors are along the bottom wall and
            swing into the room, so the in-room door-swing zone is also drawn
            (hatched red) as the no-couch area. */}
        <g>
          {/* Closet alcove (outside the room) */}
          <rect
            x={CLOSET.startX}
            y={ROOM.depth}
            width={CLOSET.width}
            height={CLOSET.depth}
            fill="#f3f4f6"
            stroke={COLOR.fixed}
            strokeWidth={0.6}
            onMouseEnter={showTip('Closet', `${CLOSET.width}" wide × ${CLOSET.depth}" deep alcove south of bottom wall`)}
            onMouseLeave={clearTip}
          />
          <text
            x={CLOSET.startX + CLOSET.width / 2}
            y={ROOM.depth + CLOSET.depth / 2 + 1.5}
            textAnchor="middle"
            fontSize={4.5}
            fill="#6b7280"
          >
            Closet
          </text>
          {/* Closet door opening on the bottom wall */}
          <line
            x1={CLOSET.startX}
            y1={ROOM.depth}
            x2={CLOSET.endX}
            y2={ROOM.depth}
            stroke={COLOR.opening}
            strokeWidth={2.4}
            onMouseEnter={showTip('Closet doors', `${CLOSET.width}" opening on bottom wall`)}
            onMouseLeave={clearTip}
          />
          {/* In-room door-swing keep-clear zone — TWO doors, each ~half the
              opening, hinged at the OUTER edges, swinging out into the room
              along quarter-circle arcs of radius = door width. */}
          {(() => {
            const doorWidth = CLOSET.width / 2; // ~24" per door
            const r = doorWidth; // swing radius
            const yWall = ROOM.depth;
            const leftHingeX = CLOSET.startX;
            const rightHingeX = CLOSET.endX;
            // Path = wedge from hinge: along wall to free corner, arc back to hinge.
            // Left door: hinged at left edge, sweeps from (left+r, yWall) up to (left, yWall-r).
            const leftPath = `M ${leftHingeX} ${yWall} L ${leftHingeX + r} ${yWall} A ${r} ${r} 0 0 0 ${leftHingeX} ${yWall - r} Z`;
            // Right door: hinged at right edge, sweeps from (right-r, yWall) up to (right, yWall-r).
            const rightPath = `M ${rightHingeX} ${yWall} L ${rightHingeX - r} ${yWall} A ${r} ${r} 0 0 1 ${rightHingeX} ${yWall - r} Z`;
            return (
              <>
                <path
                  d={leftPath}
                  fill="#fee2e2"
                  fillOpacity={0.4}
                  stroke="#ef4444"
                  strokeDasharray="2 2"
                  strokeWidth={0.5}
                  onMouseEnter={showTip('Closet door (left)', `~${doorWidth}" door swings out from left hinge`)}
                  onMouseLeave={clearTip}
                />
                <path
                  d={rightPath}
                  fill="#fee2e2"
                  fillOpacity={0.4}
                  stroke="#ef4444"
                  strokeDasharray="2 2"
                  strokeWidth={0.5}
                  onMouseEnter={showTip('Closet door (right)', `~${doorWidth}" door swings out from right hinge`)}
                  onMouseLeave={clearTip}
                />
              </>
            );
          })()}
        </g>

        {/* Rug (dashed outline) */}
        <rect
          x={rugR.x}
          y={rugR.y}
          width={rugR.w}
          height={rugR.h}
          fill="none"
          stroke={COLOR.carpet}
          strokeWidth={0.8}
          strokeDasharray="3 2"
          style={{ cursor: 'grab' }}
          onMouseDown={startDrag('rug')}
          onMouseEnter={showTip('Rug (drag)', `${rugR.w}" × ${rugR.h}" (${(rugR.w / 12).toFixed(1)}' × ${(rugR.h / 12).toFixed(1)}')`)}
          onMouseLeave={clearTip}
        />

        {/* Dining table */}
        <circle
          cx={dining.cx}
          cy={dining.cy}
          r={dining.r}
          fill={COLOR.dining}
          fillOpacity={0.55}
          stroke={COLOR.diningStroke}
          strokeWidth={0.6}
          style={{ cursor: 'grab' }}
          onMouseDown={startDrag('dining')}
          onMouseEnter={showTip('Dining table (drag)', `${DINING_TABLE.diameter}" diameter`)}
          onMouseLeave={clearTip}
        />
        <text
          x={dining.cx}
          y={dining.cy + 1.5}
          textAnchor="middle"
          fontSize={3.6}
          fill="#7c2d12"
        >
          Dining
        </text>

        {/* Coffee table */}
        <rect
          x={coffeeR.x}
          y={coffeeR.y}
          width={coffeeR.w}
          height={coffeeR.h}
          fill={COLOR.coffee}
          fillOpacity={0.6}
          stroke={COLOR.coffeeStroke}
          strokeWidth={0.6}
          style={{ cursor: 'grab' }}
          onMouseDown={startDrag('coffee')}
          onMouseEnter={showTip('Coffee table (drag)', `${coffeeR.w}" × ${coffeeR.h}"`)}
          onMouseLeave={clearTip}
        />
        <text
          x={coffeeR.x + coffeeR.w / 2}
          y={coffeeR.y + coffeeR.h / 2 + 1.5}
          textAnchor="middle"
          fontSize={3.6}
          fill="#9f1239"
        >
          Coffee
        </text>

        {/* Side table left of couch */}
        <rect
          x={stLeft.x}
          y={stLeft.y}
          width={stLeft.w}
          height={stLeft.h}
          fill={COLOR.storage}
          fillOpacity={0.45}
          stroke={COLOR.storageStroke}
          strokeWidth={0.4}
          onMouseEnter={showTip('Side table', `${stLeft.w}" × ${stLeft.h}"`)}
          onMouseLeave={clearTip}
        />

        {/* Chair right of couch */}
        <rect
          x={chairR.x}
          y={chairR.y}
          width={chairR.w}
          height={chairR.h}
          fill={COLOR.storage}
          fillOpacity={0.45}
          stroke={COLOR.storageStroke}
          strokeWidth={0.4}
          onMouseEnter={showTip('Chair', `${chairR.w}" × ${chairR.h}"`)}
          onMouseLeave={clearTip}
        />

        {/* Chaise extension (drawn before couch so couch overlaps) */}
        {chaiseR && (
          <rect
            x={chaiseR.x}
            y={chaiseR.y}
            width={chaiseR.w}
            height={chaiseR.h}
            fill={COLOR.couch}
            fillOpacity={0.55}
            stroke={COLOR.couchStroke}
            strokeWidth={0.6}
            style={{ cursor: 'ew-resize' }}
            onMouseDown={startDrag('couch')}
            onMouseEnter={showTip(
              'Chaise (drag couch)',
              `${chaiseR.w}" × ${chaiseR.h}" projection (${couch.chaiseDepthInches}" total depth)`,
            )}
            onMouseLeave={clearTip}
          />
        )}

        {/* Couch */}
        <rect
          x={couchR.x}
          y={couchR.y}
          width={couchR.w}
          height={couchR.h}
          fill={COLOR.couch}
          fillOpacity={0.7}
          stroke={COLOR.couchStroke}
          strokeWidth={0.8}
          style={{ cursor: 'ew-resize' }}
          onMouseDown={startDrag('couch')}
          onMouseEnter={showTip('Couch (drag along wall)', `${couchR.w}" × ${couchR.h}"`)}
          onMouseLeave={clearTip}
        />
        <text
          x={couchR.x + couchR.w / 2}
          y={couchR.y + couchR.h / 2 + 1.5}
          textAnchor="middle"
          fontSize={4}
          fill="#1e3a8a"
          fontWeight={600}
        >
          Couch {couch.widthInches}"
        </text>

        {/* Annotations */}
        {showAnnotations && (
          <g fill="#374151" fontSize={3.8}>
            {/* top wall total */}
            <text x={ROOM.topWallWidth / 2} y={-6} textAnchor="middle">
              Top wall — {ROOM.topWallWidth}"
            </text>
            {/* bottom wall total */}
            <text
              x={ROOM.bottomLeftInset + (ROOM.topWallWidth - ROOM.bottomLeftInset) / 2}
              y={ROOM.depth + 8}
              textAnchor="middle"
            >
              Bottom wall — {ROOM.bottomWallWidth}" (5" trapezoid taper)
            </text>
            {/* depth */}
            <text
              x={ROOM.topWallWidth + FOYER.depth + 4}
              y={ROOM.depth / 2}
              fontSize={3.6}
              transform={`rotate(90 ${ROOM.topWallWidth + FOYER.depth + 4} ${ROOM.depth / 2})`}
              textAnchor="middle"
            >
              Depth — {ROOM.depth}" (11.5')
            </text>
          </g>
        )}

        {/* Tooltip */}
        {tip && (
          <g>
            <rect
              x={tip.x + 4}
              y={tip.y - 12}
              width={Math.max(tip.label.length, tip.sub.length) * 1.9 + 6}
              height={11}
              rx={1.5}
              fill="#111827"
            />
            <text x={tip.x + 7} y={tip.y - 7.5} fontSize={3.4} fill="#fff" fontWeight={600}>
              {tip.label}
            </text>
            <text x={tip.x + 7} y={tip.y - 3} fontSize={3} fill="#d1d5db">
              {tip.sub}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

function gridLines(w: number, h: number, step: number) {
  const lines: { x1: number; y1: number; x2: number; y2: number }[] = [];
  for (let x = 0; x <= w; x += step) lines.push({ x1: x, y1: 0, x2: x, y2: h });
  for (let y = 0; y <= h; y += step) lines.push({ x1: 0, y1: y, x2: w, y2: y });
  return lines;
}
