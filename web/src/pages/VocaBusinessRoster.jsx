/**
 * VocaBusinessRoster — Business Owner roster/calendar page.
 * Add Shift, recurring shifts, conflict detection, per-shift KM logging.
 */
import { useEffect, useMemo, useState } from 'react';
import { useVocaAuth } from '@/context/AuthContext';
import { base44 } from '@/api/base44Client';
import BusinessLayout from '@/components/business/BusinessLayout';
import PageTransition from '@/components/vocalink/PageTransition';
import IOSCalendar from '@/components/vocalink/IOSCalendar';
import Shimmer from '@/components/vocalink/Shimmer';
import AddShiftModal from '@/components/business/AddShiftModal';
import BusinessShiftCard from '@/components/business/BusinessShiftCard';
import { getOrInitBusinessId } from '@/lib/businessId';
import { Plus, CalendarDays, Clock } from 'lucide-react';

function sameDay(iso, date) {
  if (!iso) return false;
  const d = new Date(iso);
  return d.getFullYear() === date.getFullYear()
    && d.getMonth() === date.getMonth()
    && d.getDate() === date.getDate();
}

export default function VocaBusinessRoster() {
  const { profile } = useVocaAuth();
  const businessId = getOrInitBusinessId(profile);

  const [selectedDate, setSelectedDate] = useState(new Date());
  const [shifts, setShifts] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);

  useEffect(() => { load(); }, [businessId]);

  async function load() {
    setLoading(true);
    const [s, w, c] = await Promise.all([
      base44.entities.Shift.list('-start_time', 500).catch(() => []),
      base44.entities.Worker.filter({ business_id: businessId }, '-created_date', 500).catch(() => []),
      base44.entities.BusinessClient.filter({ business_id: businessId }, '-created_date', 500).catch(() => []),
    ]);
    setShifts(s || []);
    setWorkers(w || []);
    setClients(c || []);
    setLoading(false);
  }

  const daysWithShifts = useMemo(() => {
    const set = new Set();
    shifts.forEach(sh => { if (sh.start_time && sh.status !== 'cancelled') set.add(new Date(sh.start_time).toDateString()); });
    return set;
  }, [shifts]);

  const dayShifts = useMemo(() => (
    shifts
      .filter(s => sameDay(s.start_time, selectedDate))
      .sort((a, b) => new Date(a.start_time) - new Date(b.start_time))
  ), [shifts, selectedDate]);

  const totalHours = useMemo(() => (
    dayShifts.filter(s => s.status !== 'cancelled').reduce((sum, s) => {
      if (!s.start_time || !s.end_time) return sum;
      return sum + (new Date(s.end_time) - new Date(s.start_time)) / 3600000;
    }, 0)
  ), [dayShifts]);

  const longDate = selectedDate.toLocaleDateString('en-AU', {
    weekday: 'long', day: 'numeric', month: 'long'
  });

  return (
    <BusinessLayout>
      <PageTransition className="pb-28 max-w-3xl mx-auto">
        <div className="bg-card border-b border-border">
          <IOSCalendar selectedDate={selectedDate} onSelect={setSelectedDate} daysWithShifts={daysWithShifts} />
        </div>

        <div className="flex items-end justify-between px-4 sm:px-6 pt-4 pb-3">
          <div>
            <p className="ios-caption">Roster</p>
            <h3 className="ios-title-1 text-foreground">{longDate}</h3>
            {!loading && dayShifts.length > 0 && (
              <p className="ios-footnote mt-0.5 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {dayShifts.length} shift{dayShifts.length !== 1 ? 's' : ''} · {totalHours.toFixed(1)}h
              </p>
            )}
          </div>
          <button
            onClick={() => setShowAdd(true)}
            className="ios-press h-10 px-4 rounded-full bg-primary text-primary-foreground font-semibold text-[13px] inline-flex items-center gap-1.5 shadow-[0_2px_8px_hsl(var(--primary)/0.3)]"
            aria-label="Add shift"
          >
            <Plus className="w-4 h-4" strokeWidth={2.5} /> Add
          </button>
        </div>

        <div className="px-4 sm:px-6">
          {loading ? (
            <div className="space-y-2.5">
              {[0, 1, 2].map(i => <Shimmer key={i} className="h-20 rounded-2xl" />)}
            </div>
          ) : dayShifts.length === 0 ? (
            <div className="ios-card py-12 px-6 text-center">
              <CalendarDays className="w-10 h-10 text-muted-foreground mx-auto mb-3" strokeWidth={1.5} />
              <p className="ios-title-2 text-foreground">No shifts on this day</p>
              <p className="ios-footnote mt-1">Tap Add to schedule a shift for a worker.</p>
              <button
                onClick={() => setShowAdd(true)}
                className="ios-press mt-4 h-10 px-5 rounded-full bg-primary text-primary-foreground font-semibold text-[13px] inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" strokeWidth={2.5} /> Schedule Shift
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {dayShifts.map(s => (
                <BusinessShiftCard key={s.id} shift={s} onUpdated={load} />
              ))}
            </div>
          )}
        </div>
      </PageTransition>

      <AddShiftModal
        open={showAdd}
        onClose={() => setShowAdd(false)}
        workers={workers}
        clients={clients}
        shifts={shifts}
        businessId={businessId}
        defaultDate={selectedDate}
        onCreated={() => load()}
      />
    </BusinessLayout>
  );
}