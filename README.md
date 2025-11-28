# Calendar Layout Playground

This project renders a single-day calendar similar to desktop productivity tools. A compact layout engine distributes events into columns so that overlapping appointments remain readable while the UI stays close to the visual specs from the original coding challenge.

## Highlights

- **Deterministic layout engine** (`src/components/layout.ts`) that turns a list of `RawEvent` objects into positioned blocks.
- **Configurable viewport** (`src/components/Calendar.tsx`) that lets you experiment with hours, gaps, and overall width.
- **Simple integration hook** (`src/hooks/useLayOutDay.ts`) exposing a `window.layOutDay` helper so you can drive the calendar from any script or console input.

## Getting Started

```bash
npm install
npm run dev
```

Open the printed localhost URL and you will see the calendar populated with the default sample events. Edit `src/App.tsx` to change the default data or to connect the calendar to your own data source.

## Event API

- `RawEvent`: `{ start: number; end: number; }` where the numbers represent minutes from the beginning of the rendered day (09:00 equals `0`, 09:30 equals `30`, etc.).
- `window.layOutDay(events: RawEvent[])`: provided by `useLayOutDay`. Call it from the browser console to hot-swap the current events without reloading the page.

The layout engine clamps incoming values to the configured day bounds, so out-of-range events will be trimmed rather than causing runtime errors.

## Layout Algorithm Overview

1. Incoming events receive stable IDs for deterministic ordering.
2. The engine groups overlapping events, detects column occupancy, and assigns each event to the earliest available column.
3. The resulting blocks have `top`, `height`, `left`, and `width` values that the UI consumes directly as inline styles.

See the inline documentation in `src/components/layout.ts` for the detailed steps.
