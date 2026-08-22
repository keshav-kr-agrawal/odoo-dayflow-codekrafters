'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui';
import { checkIn, checkOut, regularise } from './actions';
import type { AttendanceDay } from '@/db/schema';

interface Props {
  employeeId: string;
  tenantId: string;
  todayRecord: AttendanceDay | null;
  records: AttendanceDay[];
}

const STATUS_COLORS: Record<string, string> = {
  present:  'bg-[#E8F3EF] text-signal border-signal',
  absent:   'bg-[#F9EDED] text-flag border-flag',
  half_day: 'bg-[#FEF3E2] text-pending border-pending',
  wfh:      'bg-[#EEF3FE] text-[#3B5BDB] border-[#748FFC]',
  on_leave: 'bg-paper-0 text-ink-2 border-rule',
  holiday:  'bg-paper-0 text-ink-2 border-rule',
  weekend:  'bg-paper-0 text-ink-2 border-rule',
};

// IndexedDB queue for offline support
const QUEUE_KEY = 'attendance_queue';

function getQueue(): Array<{ action: string; timestamp: string; employeeId: string; tenantId: string }> {
  try {
    return JSON.parse(localStorage.getItem(QUEUE_KEY) ?? '[]');
  } catch { return []; }
}

function enqueue(item: { action: string; timestamp: string; employeeId: string; tenantId: string }) {
  const q = getQueue();
  q.push(item);
  localStorage.setItem(QUEUE_KEY, JSON.stringify(q));
}

function clearQueue() {
  localStorage.removeItem(QUEUE_KEY);
}

export function AttendanceClient({ employeeId, tenantId, todayRecord, records }: Props) {
  const [record, setRecord] = useState(todayRecord);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [time, setTime] = useState('');
  const [online, setOnline] = useState(true);
  const [queued, setQueued] = useState(0);
  const [showRegularise, setShowRegularise] = useState(false);
  const [regDate, setRegDate] = useState('');
  const [regCheckIn, setRegCheckIn] = useState('09:00');
  const [regCheckOut, setRegCheckOut] = useState('18:00');
  const [regNote, setRegNote] = useState('');

  useEffect(() => {
    const tick = () => setTime(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    setOnline(navigator.onLine);
    setQueued(getQueue().length);
    const on = () => { setOnline(true); drainQueue(); };
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  const drainQueue = useCallback(async () => {
    const q = getQueue();
    if (!q.length) return;
    try {
      for (const item of q) {
        if (item.action === 'check_in') await checkIn(item.employeeId, item.tenantId, item.timestamp);
        if (item.action === 'check_out') await checkOut(item.employeeId, item.tenantId, item.timestamp);
      }
      clearQueue();
      setQueued(0);
    } catch { /* will retry on next online */ }
  }, []);

  async function handleCheckIn() {
    setLoading(true); setError('');
    const ts = new Date().toISOString();
    try {
      if (!online) {
        enqueue({ action: 'check_in', timestamp: ts, employeeId, tenantId });
        setQueued(q => q + 1);
      } else {
        await checkIn(employeeId, tenantId, ts);
        window.location.reload();
      }
    } catch { setError('Check-in failed. Try again.'); }
    finally { setLoading(false); }
  }

  async function handleCheckOut() {
    setLoading(true); setError('');
    const ts = new Date().toISOString();
    try {
      if (!online) {
        enqueue({ action: 'check_out', timestamp: ts, employeeId, tenantId });
        setQueued(q => q + 1);
      } else {
        await checkOut(employeeId, tenantId, ts);
        window.location.reload();
      }
    } catch { setError('Check-out failed. Try again.'); }
    finally { setLoading(false); }
  }

  async function handleRegularise(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      await regularise({ employeeId, tenantId, date: regDate, checkIn: regCheckIn, checkOut: regCheckOut, note: regNote });
      setShowRegularise(false);
      window.location.reload();
    } catch { setError('Regularisation failed. Try again.'); }
    finally { setLoading(false); }
  }

  const checkedIn = !!record?.check_in;
  const checkedOut = !!record?.check_out;

  const minutesWorked = record?.minutes_worked ?? 0;
  const hoursWorked = Math.floor(minutesWorked / 60);
  const minsWorked = minutesWorked % 60;

  return (
    <div className="space-y-6">
      {/* Offline banner */}
      {!online && (
        <div className="bg-[#FEF3E2] border border-[#E8C98A] text-pending text-sm rounded p-3 flex items-center gap-2">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
            <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.25"/>
            <path d="M7 4v3.5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"/>
            <circle cx="7" cy="10" r="0.75" fill="currentColor"/>
          </svg>
          Offline — actions queued ({queued}) and will sync on reconnect.
        </div>
      )}

      {/* Today card */}
      <div className="bg-paper-1 border border-rule rounded p-5">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <p className="text-xs text-ink-2 uppercase tracking-wider font-medium mb-1">Current time</p>
            <p className="mono text-2xl font-medium text-ink">{time}</p>
            <p className="text-xs text-ink-2 mt-1">
              {checkedIn ? (checkedOut ? `Done for the day · ${hoursWorked}h ${minsWorked}m` : 'Checked in') : 'Not checked in'}
            </p>
          </div>
          <div className="flex gap-2">
            {!checkedIn && (
              <Button variant="primary" onClick={handleCheckIn} loading={loading}>
                <span className="flex items-center gap-2">
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
                    <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.5" />
                    <circle cx="7" cy="7" r="2" fill="currentColor" />
                  </svg>
                  Start day
                </span>
              </Button>
            )}
            {checkedIn && !checkedOut && (
              <Button variant="ghost" onClick={handleCheckOut} loading={loading}>
                <span className="flex items-center gap-2">
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
                    <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.5" />
                    <rect x="4.5" y="4.5" width="5" height="5" rx="0.5" fill="currentColor" />
                  </svg>
                  End day
                </span>
              </Button>
            )}
          </div>
        </div>

        {record?.check_in && (
          <div className="mt-4 pt-4 border-t border-rule">
            <div className="flex items-center gap-3 text-xs text-ink-2">
              <span className="mono">{record.check_in.slice(11, 16)}</span>
              <div className="flex-1 h-4 bg-paper-0 rounded-sm border border-rule relative overflow-hidden">
                {(() => {
                  const start = 9 * 60;
                  const end = 18 * 60;
                  const inMin = parseInt(record.check_in!.slice(11, 13)) * 60 + parseInt(record.check_in!.slice(14, 16));
                  const outMin = record.check_out ? parseInt(record.check_out.slice(11, 13)) * 60 + parseInt(record.check_out.slice(14, 16)) : new Date().getHours() * 60 + new Date().getMinutes();
                  const left = Math.max(0, ((inMin - start) / (end - start)) * 100);
                  const width = Math.min(100 - left, ((outMin - inMin) / (end - start)) * 100);
                  return <div className="absolute top-0 bottom-0 bg-signal opacity-70" style={{ left: `${left}%`, width: `${width}%` }} />;
                })()}
              </div>
              <span className="mono">{record.check_out?.slice(11, 16) ?? '18:00'}</span>
            </div>
          </div>
        )}

        {error && <p className="text-xs text-flag mt-3">{error}</p>}
      </div>

      {/* Monthly calendar */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-medium text-ink-2 uppercase tracking-wider">This month</h2>
          <button
            onClick={() => setShowRegularise(!showRegularise)}
            className="text-xs text-signal hover:underline"
          >
            Regularise
          </button>
        </div>

        {showRegularise && (
          <form onSubmit={handleRegularise} className="bg-paper-1 border border-rule rounded p-5 space-y-4 mb-4">
            <h3 className="text-sm font-medium text-ink">Regularise attendance</h3>
            <div>
              <label className="block text-xs font-medium text-ink-2 mb-1.5">Date</label>
              <input type="date" value={regDate} onChange={e => setRegDate(e.target.value)} required
                className="w-full px-3 py-2 text-sm bg-paper-0 border border-rule rounded text-ink focus:outline-none focus:ring-1 focus:ring-signal transition-colors" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-ink-2 mb-1.5">Check-in time</label>
                <input type="time" value={regCheckIn} onChange={e => setRegCheckIn(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-paper-0 border border-rule rounded text-ink focus:outline-none focus:ring-1 focus:ring-signal transition-colors" />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink-2 mb-1.5">Check-out time</label>
                <input type="time" value={regCheckOut} onChange={e => setRegCheckOut(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-paper-0 border border-rule rounded text-ink focus:outline-none focus:ring-1 focus:ring-signal transition-colors" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-2 mb-1.5">Note</label>
              <input type="text" value={regNote} onChange={e => setRegNote(e.target.value)} placeholder="Reason for regularisation"
                className="w-full px-3 py-2 text-sm bg-paper-0 border border-rule rounded text-ink focus:outline-none focus:ring-1 focus:ring-signal transition-colors" />
            </div>
            <div className="flex gap-3">
              <Button type="submit" variant="primary" loading={loading}>Submit</Button>
              <Button type="button" variant="ghost" onClick={() => setShowRegularise(false)}>Cancel</Button>
            </div>
          </form>
        )}

        {records.length === 0 ? (
          <div className="bg-paper-1 border border-rule rounded p-6 text-center">
            <p className="text-sm text-ink-2">No records for this month yet.</p>
          </div>
        ) : (
          <div className="bg-paper-1 border border-rule rounded divide-y divide-rule">
            {records.map((r) => (
              <div key={r.id} className="flex items-center gap-4 px-5 py-3">
                <span className="mono text-xs text-ink-2 w-20 flex-shrink-0">{r.work_date}</span>
                <span className={`text-xs px-2 py-0.5 rounded border ${STATUS_COLORS[r.status] ?? 'bg-paper-0 text-ink-2 border-rule'}`}>
                  {r.status.replace('_', ' ')}
                </span>
                <div className="flex-1 text-xs text-ink-2 mono">
                  {r.check_in && <span>{r.check_in.slice(11, 16)}</span>}
                  {r.check_in && r.check_out && <span> → </span>}
                  {r.check_out && <span>{r.check_out.slice(11, 16)}</span>}
                </div>
                {r.minutes_worked !== null && r.minutes_worked > 0 && (
                  <span className="text-xs text-ink-2 mono">
                    {Math.floor(r.minutes_worked / 60)}h{r.minutes_worked % 60 > 0 ? ` ${r.minutes_worked % 60}m` : ''}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
