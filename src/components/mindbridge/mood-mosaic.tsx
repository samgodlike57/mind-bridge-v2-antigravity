import { useMemo, useState } from "react";
import { CalendarDays } from "lucide-react";

import type { GuestCheckIn } from "@/lib/guest-data";

const MOOD_LEVEL_LABELS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: "Heavy",
  2: "Low",
  3: "Steady",
  4: "Good",
  5: "Bright",
};

interface MosaicDayCell {
  dateKey: string;
  dayNumber: number;
  label: string;
  isToday: boolean;
  latestEntry: GuestCheckIn | null;
  entryCount: number;
  averageMood: number | null;
  roundedMood: 1 | 2 | 3 | 4 | 5 | null;
}

function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function MoodMosaic({ checkIns }: { checkIns: GuestCheckIn[] }) {
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);

  const { days, activeDaysCount } = useMemo(() => {
    const grouped = new Map<string, GuestCheckIn[]>();

    for (const entry of checkIns) {
      const parsed = new Date(entry.createdAt);
      if (Number.isNaN(parsed.getTime())) continue;
      const key = toLocalDateKey(parsed);
      const bucket = grouped.get(key);
      if (bucket) {
        bucket.push(entry);
      } else {
        grouped.set(key, [entry]);
      }
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayKey = toLocalDateKey(today);

    const cells: MosaicDayCell[] = [];
    let countWithEntries = 0;

    for (let offset = 27; offset >= 0; offset -= 1) {
      const cursor = new Date(today);
      cursor.setDate(today.getDate() - offset);
      const key = toLocalDateKey(cursor);
      const entries = grouped.get(key) ?? [];

      let latestEntry: GuestCheckIn | null = null;
      let averageMood: number | null = null;
      let roundedMood: 1 | 2 | 3 | 4 | 5 | null = null;

      if (entries.length > 0) {
        countWithEntries += 1;
        let sum = 0;
        let latestTime = -Infinity;
        for (const item of entries) {
          sum += item.mood;
          const time = new Date(item.createdAt).getTime();
          if (time >= latestTime) {
            latestTime = time;
            latestEntry = item;
          }
        }
        averageMood = sum / entries.length;
        const clamped = Math.min(5, Math.max(1, Math.round(averageMood))) as 1 | 2 | 3 | 4 | 5;
        roundedMood = clamped;
      }

      const label = cursor.toLocaleDateString("en-IN", {
        weekday: "short",
        month: "short",
        day: "numeric",
      });

      cells.push({
        dateKey: key,
        dayNumber: cursor.getDate(),
        label,
        isToday: key === todayKey,
        latestEntry,
        entryCount: entries.length,
        averageMood,
        roundedMood,
      });
    }

    return { days: cells, activeDaysCount: countWithEntries };
  }, [checkIns]);

  const selectedDay = useMemo(
    () => days.find((day) => day.dateKey === selectedDateKey) ?? null,
    [days, selectedDateKey],
  );

  return (
    <div className="mood-mosaic-card glass-inset">
      <div className="mood-mosaic-head">
        <div className="mood-mosaic-title-row">
          <CalendarDays size={15} />
          <span>28-day mood mosaic</span>
        </div>
        <span className="mood-mosaic-count">{activeDaysCount} / 28 days checked in</span>
      </div>

      <div className="mood-mosaic-grid" role="group" aria-label="Last 28 days mood calendar">
        {days.map((day) => {
          const moodClass = day.roundedMood ? `mood-${day.roundedMood}` : "mood-empty";
          const isSelected = day.dateKey === selectedDateKey;
          const moodText = day.roundedMood
            ? `${MOOD_LEVEL_LABELS[day.roundedMood]} (${day.roundedMood}/5)`
            : "No entry logged";

          return (
            <button
              key={day.dateKey}
              type="button"
              onClick={() =>
                setSelectedDateKey((prev) => (prev === day.dateKey ? null : day.dateKey))
              }
              className={`mood-mosaic-cell ${moodClass}${day.isToday ? " is-today" : ""}${isSelected ? " selected" : ""}`}
              aria-label={`${day.label}: ${moodText}`}
              aria-pressed={isSelected}
              title={`${day.label} — ${moodText}`}
            >
              <span>{day.isToday ? "Today" : day.dayNumber}</span>
            </button>
          );
        })}
      </div>

      <div className="mood-mosaic-foot">
        <div className="mood-mosaic-legend" aria-hidden="true">
          <span>Heavy</span>
          <i className="mood-swatch mood-1" />
          <i className="mood-swatch mood-2" />
          <i className="mood-swatch mood-3" />
          <i className="mood-swatch mood-4" />
          <i className="mood-swatch mood-5" />
          <span>Bright</span>
        </div>

        <p className="mood-mosaic-detail">
          {selectedDay ? (
            selectedDay.latestEntry ? (
              <>
                <strong>{selectedDay.label}:</strong>{" "}
                {selectedDay.roundedMood ? MOOD_LEVEL_LABELS[selectedDay.roundedMood] : "Logged"} (
                {selectedDay.averageMood?.toFixed(1)}/5
                {selectedDay.entryCount > 1 ? `, ${selectedDay.entryCount} check-ins` : ""})
                {selectedDay.latestEntry.sleepHours !== null
                  ? ` · ${selectedDay.latestEntry.sleepHours}h sleep`
                  : ""}
                {selectedDay.latestEntry.note ? ` — "${selectedDay.latestEntry.note}"` : ""}
              </>
            ) : (
              <>
                <strong>{selectedDay.label}:</strong> Quiet day — no check-in saved.
              </>
            )
          ) : (
            "Tap any day tile to see mood, sleep, and note details."
          )}
        </p>
      </div>
    </div>
  );
}
