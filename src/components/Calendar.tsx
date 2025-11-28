// Displays a desktop-style day calendar with a time gutter and a stacked event pane.
import React from 'react';
import { computeLayout, type RawEvent, type LaidOutEvent } from './layout';

const DAY_START_HOUR = 9;
const DAY_END_HOUR = 21;
const MINUTES_PER_HOUR = 60;

const EVENT_CONTAINER_WIDTH = 620;
const EVENT_CONTAINER_HEIGHT =
  (DAY_END_HOUR - DAY_START_HOUR) * MINUTES_PER_HOUR;

const TIME_GUTTER_WIDTH = 60;
const EVENT_AREA_WIDTH = EVENT_CONTAINER_WIDTH;

type CalendarAppProps = {
  events: RawEvent[];
};

/**
 * Renders the single-day viewport with a time gutter on the left and the
 * laid-out events on the right.
 */
export const CalendarApp: React.FC<CalendarAppProps> = ({ events }) => {
  const laidOutEvents: LaidOutEvent[] = React.useMemo(
    () =>
      computeLayout(events, {
        eventAreaWidth: EVENT_AREA_WIDTH,
        horizontalGap: 10
      }),
    [events]
  );

  return (
    <div className="py-4 bg-[#f1f1f1] border border-[#dedede] shadow-sm px-[10px]">
      <div className="relative flex">
        <div className="relative" style={{ width: TIME_GUTTER_WIDTH }}>
          <TimeColumn />
        </div>

        <div
          className="relative bg-[#f3f3f3]"
          style={{
            width: EVENT_CONTAINER_WIDTH,
            height: EVENT_CONTAINER_HEIGHT
          }}
        >
          {laidOutEvents.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      </div>
    </div>
  );
};

type HourMark = {
  hour: number;
  top: number;
  halfTop: number;
  isLast: boolean;
};

/**
 * Precomputes the absolute offsets for every hour so the gutter can be rendered
 * by iterating once instead of recalculating on every render pass.
 */
const HOUR_MARKS: HourMark[] = Array.from(
  { length: DAY_END_HOUR - DAY_START_HOUR + 1 },
  (_, index) => {
    const hour = DAY_START_HOUR + index;
    const top = (hour - DAY_START_HOUR) * MINUTES_PER_HOUR;

    return {
      hour,
      top,
      halfTop: top + MINUTES_PER_HOUR / 2,
      isLast: hour === DAY_END_HOUR
    };
  }
);

/**
 * Renders the static time gutter; absolute positioning keeps labels aligned with
 * the minute grid regardless of the surrounding layout.
 */
const TimeColumn: React.FC = () => {
  return (
    <>
      {HOUR_MARKS.map(({ hour, top, halfTop, isLast }) => (
        <React.Fragment key={hour}>
          <div
            className="absolute text-xs text-slate-700 font-semibold"
            style={{ top: top - 7, left: 0 }}
          >
            {formatHour(hour)}
          </div>

          {!isLast && (
            <div
              className="absolute text-[11px] text-slate-400"
              style={{ top: halfTop - 7, left: 18 }}
            >
              {formatHalf(hour)}
            </div>
          )}
        </React.Fragment>
      ))}
    </>
  );
};

type EventCardProps = {
  event: LaidOutEvent;
};

/**
 * Simple visual representation of an event; the layout engine drives its
 * positioning via inline styles so the component can stay display-only.
 */
const EventCard: React.FC<EventCardProps> = ({ event }) => {
  const { top, left, height, width } = event;

  const style: React.CSSProperties = {
    top,
    left,
    height,
    width
  };

  return (
    <div
      className="absolute bg-white border border-[#d6d6d6] border-l-[4px] border-l-[#3b67b0] shadow-[0_1px_0_rgba(0,0,0,0.12)] rounded-[2px] px-[8px] py-[4px] overflow-hidden text-[11px] flex flex-col justify-center"
      style={style}
    >
      <div className="font-semibold text-[11px] text-[#2b4f86] mb-[2px]">
        Sample Item
      </div>
      <div className="text-[11px] text-[#777777] leading-snug">
        Sample Location
      </div>
    </div>
  );
};

/**
 * Converts 24h values to their 12h representation alongside a suffix.
 */
function to12Hour(hour24: number) {
  const suffix = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = ((hour24 + 11) % 12) + 1;
  return { hour12, suffix };
}

/**
 * Formats an hour slot label like "9:00 AM".
 */
function formatHour(hour24: number): string {
  const { hour12, suffix } = to12Hour(hour24);
  return `${hour12}:00 ${suffix}`;
}

/**
 * Formats the half-hour label displayed between two full hour marks.
 */
function formatHalf(hour24: number): string {
  const { hour12 } = to12Hour(hour24 + 1);
  return `${hour12}:30`;
}
