/**
 * VocaShifts — iOS Calendar + shifts for the selected day.
 * Tap a shift to open the detail sheet (info, hold-to-start, signature, hold-to-complete).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/vocalink/Layout';
import IOSCalendar from '../components/vocalink/IOSCalendar';
import ShiftCard from '../components/vocalink/ShiftCard';
import HoursWorkedSummary from '../components/vocalink/HoursWorkedPills';
import PullToRefresh from '../components/vocalink/PullToRefresh';
import SwipeRow from '../components/vocalink/SwipeRow';
import Shimmer from '../components/vocalink/Shimmer';
import { base44 } from '@/api/base44Client';
import { useVocaAuth } from '@/context/AuthContext';
import { Plus, CalendarDays, FileText, Eye } from 'lucide-react';

function sameDay(iso, date) {
  const d = new Date(iso);
  return d.getFullYear() === date.getFullYear() &&
  d.getMonth() === date.getMonth() &&
  d.getDate() === date.getDate();
}

export default function VocaShifts() {
  const { profile } = useVocaAuth();
  const navigate = useNavigate();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [calendarHeight, setCalendarHeight] = useState(null); // null = natural height
  const MIN_CALENDAR_H = 260; // px — don't squish below this
  const containerRef = useRef(null);
  const isDragging = useRef(false);
  const startY = useRef(0);
  const startH = useRef(0);

  function onDragStart(e) {
    isDragging.current = true;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    startY.current = clientY;
    startH.current = calendarHeight ?? containerRef.current?.querySelector('[data-calendar]')?.offsetHeight ?? 300;
    e.preventDefault();
  }

  function onDragMove(e) {
    if (!isDragging.current) return;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const delta = clientY - startY.current;
    const next = Math.max(MIN_CALENDAR_H, startH.current + delta);
    setCalendarHeight(next);
  }

  function onDragEnd() {isDragging.current = false;}

  useEffect(() => {
    window.addEventListener('mousemove', onDragMove);
    window.addEventListener('mouseup', onDragEnd);
    window.addEventListener('touchmove', onDragMove, { passive: false });
    window.addEventListener('touchend', onDragEnd);
    return () => {
      window.removeEventListener('mousemove', onDragMove);
      window.removeEventListener('mouseup', onDragEnd);
      window.removeEventListener('touchmove', onDragMove);
      window.removeEventListener('touchend', onDragEnd);
    };
  }, [calendarHeight]);

  useEffect(() => {load();}, []);

  async function load() {
    setLoading(true);
    const data = await base44.entities.Shift.list('-start_time', 200);
    setShifts(data || []);
    setLoading(false);
  }

  const daysWithShifts = useMemo(() => {
    const s = new Set();
    shifts.forEach((sh) => {if (sh.start_time) s.add(new Date(sh.start_time).toDateString());});
    return s;
  }, [shifts]);

  const dayShifts = useMemo(() => {
    return shifts.
    filter((s) => sameDay(s.start_time, selectedDate)).
    sort((a, b) => new Date(a.start_time) - new Date(b.start_time));
  }, [shifts, selectedDate]);

  const longDate = selectedDate.toLocaleDateString('en-AU', {
    weekday: 'long', day: 'numeric', month: 'long'
  });

  return (
    <Layout>
      <div ref={containerRef} className="flex flex-col h-full overflow-hidden bg-background">

        {/* Top: iOS Calendar — height controlled by drag handle */}
        <div
          data-calendar
          className="shrink-0 overflow-hidden bg-card"
          style={calendarHeight ? { height: calendarHeight } : {}}>
          
          <IOSCalendar
            selectedDate={selectedDate}
            onSelect={setSelectedDate}
            daysWithShifts={daysWithShifts} />
          
          {/* Hours worked summary lives inside the calendar panel */}
          <HoursWorkedSummary shifts={shifts} referenceDate={selectedDate} />
        </div>

        {/* ── Drag handle divider ── */}
        <div
          onMouseDown={onDragStart}
          onTouchStart={onDragStart}
          className="shrink-0 flex flex-col items-center justify-center cursor-ns-resize select-none z-10"
          style={{
            height: 22,
            background: 'hsl(var(--card))',
            borderTop: '0.5px solid hsl(var(--border))',
            borderBottom: '0.5px solid hsl(var(--border))'
          }}
          aria-label="Drag to resize calendar">
          
          <div className="flex gap-[3px]">
            {[1].map((i) =>
            <div key={i} className="w-8 h-[3px] rounded-full bg-[#ffffff]" />
            )}
          </div>
        </div>

        {/* Bottom: shifts list */}
        <PullToRefresh onRefresh={load} className="flex-1 px-4 pt-1 pb-6 ios-stagger">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="ios-caption">Shifts</p>
              <h3 className="ios-title-1 text-foreground">{longDate}</h3>
            </div>
            {profile?.role === 'owner' && (
              <button
                onClick={() => createDemoShift(selectedDate, profile, setShifts)}
                className="ios-press h-10 px-4 rounded-full bg-primary text-primary-foreground font-semibold text-[13px] inline-flex items-center gap-1.5 shadow-[0_2px_8px_hsl(var(--primary)/0.3)]"
                aria-label="Add shift">
                
                <Plus className="w-4 h-4" strokeWidth={2.5} /> Add
              </button>
            )}
          </div>

          {loading ?
          <div className="space-y-2.5">
              {[0, 1, 2].map((i) =>
            <Shimmer key={i} className="h-20 rounded-2xl" />
            )}
            </div> :
          dayShifts.length === 0 ?
          <div className="ios-card py-12 px-6 text-center">
              <CalendarDays className="w-10 h-10 text-muted-foreground mx-auto mb-3" strokeWidth={1.5} />
              <p className="ios-title-2 text-foreground">No shifts today</p>
              <p className="ios-footnote mt-1">Tap Add to schedule a shift.</p>
            </div> :

          <div className="space-y-2.5">
              {dayShifts.map((s) =>
            <SwipeRow
              key={s.id}
              actions={[
                { label: 'Notes', icon: FileText, color: '#0A84FF', onClick: () => navigate(`/shift-notes/${s.id}`) },
                { label: 'Open',  icon: Eye,      color: '#30D158', onClick: () => navigate(`/shifts/${s.id}`) },
              ]}
            >
              <ShiftCard
                shift={s}
                onTap={(sh) => navigate(`/shifts/${sh.id}`)} />
            </SwipeRow>
            )}
            </div>
          }
        </PullToRefresh>
      </div>
    </Layout>);

}

async function createDemoShift(date, profile, setShifts) {
  const start = new Date(date);start.setHours(9, 0, 0, 0);
  const end = new Date(date);end.setHours(13, 0, 0, 0);
  const created = await base44.entities.Shift.create({
    participant_name: 'New Participant',
    carer_id: profile?.id,
    carer_name: profile?.full_name || 'Support Worker',
    start_time: start.toISOString(),
    end_time: end.toISOString(),
    location: 'Client Home',
    service_type: 'personal_care',
    status: 'scheduled',
    color: 'hsl(var(--primary))'
  });
  setShifts((s) => [created, ...s]);
}