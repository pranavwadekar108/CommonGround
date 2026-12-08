import React, { useMemo, useState } from 'react';
import type { HeatmapDay } from '../../lib/analytics';

interface CommunityHeatmapProps {
  days: HeatmapDay[];
}

const LEVEL_CLASSES: Record<HeatmapDay['level'], string> = {
  0: 'bg-[#F1F5F9] dark:bg-[#172337] border-[#E2E8F0]/70 dark:border-[#263449]/70',
  1: 'bg-[#DBEAFE] dark:bg-[#1E3A8A]/60 border-[#BFDBFE] dark:border-[#1D4ED8]/50',
  2: 'bg-[#93C5FD] dark:bg-[#1D4ED8] border-[#60A5FA] dark:border-[#2563EB]',
  3: 'bg-[#3B82F6] dark:bg-[#2563EB] border-[#2563EB] dark:border-[#3B82F6]',
  4: 'bg-[#1D4ED8] dark:bg-[#60A5FA] border-[#1E40AF] dark:border-[#93C5FD]',
};

export const CommunityHeatmap: React.FC<CommunityHeatmapProps> = ({ days }) => {
  const [hovered, setHovered] = useState<HeatmapDay | null>(null);

  const weeks = useMemo(() => {
    const cols: HeatmapDay[][] = [];
    for (let i = 0; i < days.length; i += 7) {
      cols.push(days.slice(i, i + 7));
    }
    return cols;
  }, [days]);

  const totalEvents = useMemo(
    () => days.reduce((acc, d) => acc + d.count, 0),
    [days]
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-[#64748B] dark:text-[#94A3B8] tabular-nums">
          <strong className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{totalEvents}</strong>{' '}
          recorded actions across the last {weeks.length} weeks
        </span>
        <div className="flex items-center gap-1.5 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
          <span>Less</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span
              key={lvl}
              className={`w-3 h-3 rounded-[3px] border ${LEVEL_CLASSES[lvl]}`}
              aria-hidden="true"
            />
          ))}
          <span>More</span>
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="inline-flex gap-1.5 min-w-max">
          {weeks.map((week, wi) => (
            <div key={wi} className="flex flex-col gap-1.5">
              {week.map((day) => (
                <button
                  key={day.date}
                  type="button"
                  onMouseEnter={() => setHovered(day)}
                  onFocus={() => setHovered(day)}
                  aria-label={`${day.date}: ${day.count} operational events`}
                  className={`w-3.5 h-3.5 rounded-[3px] border transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-[#2563EB] cursor-pointer ${LEVEL_CLASSES[day.level]}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="min-h-[20px] text-xs text-[#64748B] dark:text-[#94A3B8]">
        {hovered ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
            <span className="font-mono font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              {hovered.date}
            </span>
            <span>
              {hovered.count} {hovered.count === 1 ? 'event' : 'events'}
            </span>
            <span className="text-[11px]">
              ({hovered.breakdown.issues} issues · {hovered.breakdown.tasks} tasks ·{' '}
              {hovered.breakdown.comments} comments · {hovered.breakdown.announcements}{' '}
              notices · {hovered.breakdown.initiatives} joins)
            </span>
          </div>
        ) : (
          <span>Hover or focus any day cell to inspect activity breakdown.</span>
        )}
      </div>
    </div>
  );
};
