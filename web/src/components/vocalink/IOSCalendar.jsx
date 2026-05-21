/**
 * iOS-style month calendar — matches Apple Calendar app.
 * - SF-style typography
 * - systemBlue accent (no red)
 * - Today shows blue numeral; selected day is a filled blue circle
 * - Days with shifts show a small blue dot under the number
 */
import { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function startOfMonth(d) {return new Date(d.getFullYear(), d.getMonth(), 1);}
function daysInMonth(d) {return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();}
function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export default function IOSCalendar({ selectedDate, onSelect, daysWithShifts = new Set(), daysWithCompletedShifts = new Set() }) {
  const today = new Date();
  const monthStart = startOfMonth(selectedDate);
  const totalDays = daysInMonth(selectedDate);
  const leading = monthStart.getDay();

  const grid = useMemo(() => {
    const cells = [];
    for (let i = 0; i < leading; i++) cells.push(null);
    for (let d = 1; d <= totalDays; d++) {
      cells.push(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), d));
    }
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [selectedDate, leading, totalDays]);

  const monthLabel = selectedDate.toLocaleString('en-AU', { month: 'long', year: 'numeric' });

  const goPrev = () => onSelect(new Date(selectedDate.getFullYear(), selectedDate.getMonth() - 1, 1));
  const goNext = () => onSelect(new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 1));
  const goToday = () => onSelect(new Date());

  return (
    <div className="px-4 pt-3 pb-0">
      {/* Month header — large title + chevron pager */}
      <div className="flex items-center justify-between mb-2">
        <h2 className="ios-title-1 text-foreground tracking-tight text-xl">
          {monthLabel}
        </h2>
        <div className="flex items-center gap-1">
          <button
            onClick={goToday}
            className="ios-press text-primary text-[15px] font-semibold px-2 py-1 rounded-lg hover:bg-primary/10"
            aria-label="Jump to today">
            
            Today
          </button>
          <button
            onClick={goPrev}
            aria-label="Previous month"
            className="ios-press w-9 h-9 rounded-full flex items-center justify-center text-primary hover:bg-primary/10">
            
            <ChevronLeft className="w-[22px] h-[22px]" strokeWidth={2.5} />
          </button>
          <button
            onClick={goNext}
            aria-label="Next month"
            className="ios-press w-9 h-9 rounded-full flex items-center justify-center text-primary hover:bg-primary/10">
            
            <ChevronRight className="w-[22px] h-[22px]" strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {/* Weekday labels */}
      <div className="grid grid-cols-7 mb-0.5">
        {WEEKDAYS.map((w, i) =>
        <div
          key={i}
          className={`text-center text-[10px] font-semibold py-1 tracking-wide uppercase
              ${i === 0 || i === 6 ? 'text-muted-foreground/50' : 'text-muted-foreground/80'}`}>
          
            {w}
          </div>
        )}
      </div>

      {/* Day grid */}
      <div className="grid grid-cols-7">
        {grid.map((d, i) => {
          if (!d) return <div key={i} className="h-10" />;
          const isToday = isSameDay(d, today);
          const isSelected = isSameDay(d, selectedDate);
          const hasShifts = daysWithShifts.has(d.toDateString());
          const isCompleted = daysWithCompletedShifts.has(d.toDateString());
          const isWeekend = d.getDay() === 0 || d.getDay() === 6;

          return (
            <button
              key={i}
              onClick={() => onSelect(d)}
              className="ios-press h-10 flex flex-col items-center justify-center relative"
              aria-label={d.toDateString()}
              aria-current={isSelected ? 'date' : undefined}>
              
              <span
                className={`flex items-center justify-center w-8 h-8 rounded-full text-[15px] tabular transition-all duration-150
                  ${isSelected ?
                'bg-primary text-primary-foreground font-bold shadow-[0_2px_8px_hsl(var(--primary)/0.4)]' :
                isToday ?
                'text-primary font-bold ring-1 ring-primary/40' :
                isWeekend ?
                'text-muted-foreground font-normal' :
                'text-foreground font-normal'}`
                }>
                
                {d.getDate()}
              </span>
              <span
                className={`w-1 h-1 rounded-full transition-opacity mt-0.5
                  ${hasShifts && !isSelected
                    ? isCompleted ? 'bg-success opacity-90' : 'bg-warning opacity-90'
                    : 'opacity-0'}`}
                aria-hidden />
              
            </button>);

        })}
      </div>
    </div>);

}