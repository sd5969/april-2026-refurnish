# Carnegie Mews — Layout & Couch Picker

Interactive Vite + React + TypeScript + Tailwind app for picking a sectional sofa for the Carnegie Mews studio.

## Run

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

## Structure

```
src/
  App.tsx                       # tab shell (Floor Plan / Couch Options)
  main.tsx                      # entry
  index.css                     # tailwind + slim sliders
  components/
    FloorPlan.tsx               # SVG floor plan, scaled in inches
    ControlsPanel.tsx           # couch / chaise / rug sliders + toggles
    ClearanceReadout.tsx        # live walk-path & gap readouts
    OptionsTable.tsx            # sortable / filterable couch table
  data/
    apartment.ts                # room geometry + fixed furniture
    couches.ts                  # placeholder Couch[] — paste full data here
  lib/
    types.ts                    # Couch, CouchConfig, RugConfig, Compatibility
    geometry.ts                 # rect helpers + clearance math
    compatibility.ts            # H / M / L scoring
```

## How to add the real couch data

Open `src/data/couches.ts` and replace the `COUCHES` array. Each entry must
match the `Couch` type in `src/lib/types.ts`.

## Notes

- All measurements are in inches. The SVG `viewBox` is in inches too, so any
  `r`/`w`/`h`/`x`/`y` you read in the source is the real apartment value.
- The trapezoid taper (5" inset on the bottom-left corner) is rendered to
  scale; the true measurement is shown in the on-canvas annotation.
- The compatibility score uses a fixed slot definition (TV-aligned 110–224"
  along the bottom wall = 114" usable). Tune in `src/lib/compatibility.ts`.
