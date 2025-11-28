/**
 * Minimal representation of an event measured in minutes from the day start.
 */
export type RawEvent = {
  start: number;
  end: number;
};

/**
 * Positioned event that the calendar UI can render directly.
 */
export type LaidOutEvent = {
  id: number;
  top: number;
  height: number;
  left: number;
  width: number;
};

type InternalEvent = RawEvent & {
  id: number;
  columnIndex?: number;
  top?: number;
  height?: number;
  left?: number;
  width?: number;
};

export type LayoutConfig = {
  eventAreaWidth: number;
  horizontalGap: number;
};

const DEFAULT_CONFIG: LayoutConfig = {
  eventAreaWidth: 600,
  horizontalGap: 10
};

const DAY_MINUTES = 12 * 60;

/**
 * Keeps computed positions inside the visible day bounds.
 */
const clampToDay = (value: number) =>
  Math.max(0, Math.min(value, DAY_MINUTES));

/**
 * Splits events into collision groups where every member overlaps with
 * at least one other event in the same group.
 */
function buildCollisionGroups(events: InternalEvent[]): InternalEvent[][] {
  const sorted = [...events].sort((a, b) => {
    if (a.start === b.start) return a.end - b.end;
    return a.start - b.start;
  });

  const groups: InternalEvent[][] = [];
  let currentGroup: InternalEvent[] = [];
  let currentMaxEnd = -Infinity;

  for (const event of sorted) {
    if (currentGroup.length === 0 || event.start < currentMaxEnd) {
      currentGroup.push(event);
      currentMaxEnd = Math.max(currentMaxEnd, event.end);
    } else {
      groups.push(currentGroup);
      currentGroup = [event];
      currentMaxEnd = event.end;
    }
  }

  if (currentGroup.length > 0) {
    groups.push(currentGroup);
  }

  return groups;
}

/**
 * Greedily fills columns so that no two overlapping events share a column,
 * returning the total column count required for the group.
 */
function assignColumnsInGroup(group: InternalEvent[]): number {
  const columns: InternalEvent[][] = [];

  for (const event of group) {
    let placed = false;

    for (let i = 0; i < columns.length; i++) {
      const column = columns[i];
      const last = column[column.length - 1];

      if (last.end <= event.start) {
        column.push(event);
        event.columnIndex = i;
        placed = true;
        break;
      }
    }

    if (!placed) {
      columns.push([event]);
      event.columnIndex = columns.length - 1;
    }
  }

  return columns.length;
}

/**
 * Converts raw events into positioned blocks using the collision grouping and
 * column assignment helpers above.
 */
export function computeLayout(
  rawEvents: RawEvent[],
  config: Partial<LayoutConfig> = {}
): LaidOutEvent[] {
  const { eventAreaWidth, horizontalGap } = { ...DEFAULT_CONFIG, ...config };

  const eventsWithId: InternalEvent[] = rawEvents.map((e, index) => ({
    ...e,
    id: index
  }));

  const groups = buildCollisionGroups(eventsWithId);

  for (const group of groups) {
    const columnCount = assignColumnsInGroup(group);
    const gapsTotal = (columnCount - 1) * horizontalGap;
    const columnWidth = Math.floor((eventAreaWidth - gapsTotal) / columnCount);

    for (const event of group) {
      const columnIndex = event.columnIndex ?? 0;

      const clampedStart = clampToDay(event.start);
      const clampedEnd = clampToDay(event.end);

      event.width = columnWidth;
      event.left = columnIndex * (columnWidth + horizontalGap);
      event.top = clampedStart;
      event.height = Math.max(0, clampedEnd - clampedStart);
    }
  }

  return eventsWithId
    .slice()
    .sort((a, b) => a.id - b.id)
    .map((e) => ({
      id: e.id,
      top: e.top ?? 0,
      height: e.height ?? 0,
      left: e.left ?? 0,
      width: e.width ?? 0
    }));
}
