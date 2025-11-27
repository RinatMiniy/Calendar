import { useEffect, useMemo, useState } from 'react'
import './App.css'

const DAY_DURATION_MINUTES = 12 * 60
const START_HOUR = 9
const CALENDAR_WIDTH = 600

type CalendarEventInput = {
  start: number
  end: number
  title?: string
  location?: string
  id?: string | number
}

type NormalizedEvent = {
  start: number
  end: number
  title: string
  location?: string
  uid: string
  order: number
}

type PositionedEvent = NormalizedEvent & {
  top: number
  height: number
  width: number
  left: number
}

const DEFAULT_EVENTS: CalendarEventInput[] = [
  { start: 30, end: 150, title: 'Product Sync', location: 'Conf A' },
  { start: 540, end: 600, title: 'UX Review', location: 'Room 2' },
  { start: 560, end: 620, title: '1:1 Check-in', location: 'Cafe' },
  { start: 610, end: 670, title: 'Architecture Walkthrough', location: 'Auditorium' },
]

const HOUR_SLOTS = Array.from({ length: DAY_DURATION_MINUTES / 60 }, (_, index) => START_HOUR + index)
const END_HOUR = START_HOUR + HOUR_SLOTS.length

function App() {
  const [events, setEvents] = useState<NormalizedEvent[]>(() => normalizeEvents(DEFAULT_EVENTS))

  useEffect(() => {
    const handler = (incoming: CalendarEventInput[]) => {
      setEvents(normalizeEvents(incoming))
    }

    window.layOutDay = handler
    return () => {
      delete window.layOutDay
    }
  }, [])

  const laidOutEvents = useMemo(() => layOutEvents(events), [events])

  return (
    <main className="app-shell">
      <section className="intro">
        <h1>Daily Calendar</h1>
        <p>
          Rendered between 9:00 AM and 9:00 PM with a deterministic layout. Use <code>window.layOutDay</code> to
          inject new events from the console.
        </p>
      </section>

      <section className="calendar-shell">
        <div className="time-column" data-end-label={formatHourLabel(END_HOUR)}>
          {HOUR_SLOTS.map((hour) => (
            <div key={hour} className="time-slot">
              <span>{formatHourLabel(hour)}</span>
            </div>
          ))}
        </div>

        <div className="calendar-day" role="list">
          {Array.from({ length: HOUR_SLOTS.length + 1 }, (_, index) => (
            <div
              key={`divider-${index}`}
              className="hour-divider"
              style={{ top: index * 60 }}
            />
          ))}

          {laidOutEvents.length === 0 && (
            <div className="empty-state">
              <p>No events scheduled</p>
            </div>
          )}

          {laidOutEvents.map((event) => (
            <article
              key={event.uid}
              className="event-card"
              style={{
                top: event.top,
                height: event.height,
                left: event.left,
                width: event.width,
              }}
            >
              <h3>{event.title}</h3>
              <p className="event-time">{formatMinutesRange(event.start, event.end)}</p>
              {event.location ? <p className="event-location">{event.location}</p> : null}
            </article>
          ))}
        </div>
      </section>
    </main>
  )
}

function normalizeEvents(events: CalendarEventInput[] | null | undefined): NormalizedEvent[] {
  if (!Array.isArray(events)) {
    return []
  }

  return events
    .map<NormalizedEvent | null>((event, index) => {
      if (typeof event?.start !== 'number' || typeof event?.end !== 'number') {
        return null
      }

      const start = clampMinutes(event.start)
      const end = clampMinutes(event.end)

      if (end <= start) {
        return null
      }

      return {
        start,
        end,
        title: event.title?.trim() || `Event ${index + 1}`,
        location: event.location?.trim(),
        uid: `${event.id ?? `event-${index}`}`,
        order: index,
      }
    })
    .filter((event): event is NormalizedEvent => Boolean(event))
}

function layOutEvents(events: NormalizedEvent[]): PositionedEvent[] {
  if (events.length === 0) {
    return []
  }

  const adjacency = buildAdjacency(events)
  const visited = new Array(events.length).fill(false)
  const positioned: PositionedEvent[] = []

  for (let index = 0; index < events.length; index += 1) {
    if (visited[index]) continue

    const componentIndices = collectComponent(index, adjacency, visited)
    const groupEvents = componentIndices.map((eventIndex) => events[eventIndex])
    const laidOutGroup = positionGroup(groupEvents)
    positioned.push(...laidOutGroup)
  }

  return positioned.sort((a, b) => a.start - b.start || a.order - b.order)
}

function buildAdjacency(events: NormalizedEvent[]) {
  const adjacency: number[][] = events.map(() => [])

  for (let i = 0; i < events.length; i += 1) {
    for (let j = i + 1; j < events.length; j += 1) {
      if (eventsOverlap(events[i], events[j])) {
        adjacency[i].push(j)
        adjacency[j].push(i)
      }
    }
  }

  return adjacency
}

function collectComponent(startIndex: number, adjacency: number[][], visited: boolean[]) {
  const stack = [startIndex]
  const component: number[] = []
  visited[startIndex] = true

  while (stack.length > 0) {
    const node = stack.pop()
    if (node === undefined) break
    component.push(node)

    adjacency[node].forEach((neighbor) => {
      if (!visited[neighbor]) {
        visited[neighbor] = true
        stack.push(neighbor)
      }
    })
  }

  return component
}

function positionGroup(groupEvents: NormalizedEvent[]): PositionedEvent[] {
  const sorted = [...groupEvents].sort((a, b) => a.start - b.start || a.end - b.end)
  const columnEndTimes: number[] = []
  const assignment = new Map<string, number>()

  sorted.forEach((event) => {
    let columnIndex = -1

    for (let index = 0; index < columnEndTimes.length; index += 1) {
      if (event.start >= columnEndTimes[index]) {
        columnIndex = index
        break
      }
    }

    if (columnIndex === -1) {
      columnEndTimes.push(event.end)
      columnIndex = columnEndTimes.length - 1
    } else {
      columnEndTimes[columnIndex] = event.end
    }

    assignment.set(event.uid, columnIndex)
  })

  const totalColumns = Math.max(columnEndTimes.length, 1)
  const columnWidth = CALENDAR_WIDTH / totalColumns

  return sorted.map((event) => {
    const columnIndex = assignment.get(event.uid) ?? 0

    return {
      ...event,
      left: columnIndex * columnWidth,
      width: columnWidth,
      top: event.start,
      height: event.end - event.start,
    }
  })
}

function eventsOverlap(a: NormalizedEvent, b: NormalizedEvent) {
  return a.start < b.end && b.start < a.end
}

function clampMinutes(value: number) {
  return Math.min(Math.max(value, 0), DAY_DURATION_MINUTES)
}

function formatMinutesRange(start: number, end: number) {
  return `${formatMinutes(start)} - ${formatMinutes(end)}`
}

function formatMinutes(minutesSinceStart: number) {
  const totalMinutes = START_HOUR * 60 + minutesSinceStart
  const hours24 = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  const suffix = hours24 >= 12 ? 'PM' : 'AM'
  const hours12 = ((hours24 + 11) % 12) + 1

  return `${hours12}:${minutes.toString().padStart(2, '0')} ${suffix}`
}

function formatHourLabel(hour24: number) {
  const suffix = hour24 >= 12 ? 'PM' : 'AM'
  const hour = ((hour24 + 11) % 12) + 1
  return `${hour} ${suffix}`
}

declare global {
  interface Window {
    layOutDay?: (events: CalendarEventInput[]) => void
  }
}

export default App
