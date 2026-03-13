'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { CATEGORIES } from '@/lib/constants';
import { TimeEntry } from '@/components/EntryModal/EntryModal';
import EntryModal from '@/components/EntryModal/EntryModal';
import { fetchWithDedupe } from '@/lib/fetchDedupe';
import styles from './calendario.module.scss';

const WEEKDAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

export default function CalendarioPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [monthEntries, setMonthEntries] = useState<TimeEntry[]>([]);
  const [modalDate, setModalDate] = useState<string | null>(null);
  const [editEntry, setEditEntry] = useState<TimeEntry | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      const res = await fetchWithDedupe('/api/entries');
      if (res.ok) {
        const entries: TimeEntry[] = await res.json();
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();

        const mEntries = entries.filter((e) => {
          const d = new Date(e.date + 'T12:00:00');
          return d.getFullYear() === year && d.getMonth() === month;
        });
        setMonthEntries(mEntries);
      }
    } catch (e) {
      console.error(e);
    }
  }, [user, currentDate]);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user?.id, loadData, refreshKey]);

  if (loading || !user) return null;

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date();

  const entriesByDay: Record<number, TimeEntry[]> = {};
  monthEntries.forEach((e) => {
    const d = new Date(e.date + 'T12:00:00').getDate();
    if (!entriesByDay[d]) entriesByDay[d] = [];
    entriesByDay[d].push(e);
  });

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  const getCategoryColor = (category: string) => {
    return CATEGORIES.find((c) => c.name === category)?.color || 'var(--text-muted)';
  };

  const handleDayClick = (day: number) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    setEditEntry(null);
    setModalDate(dateStr);
  };

  const handleEntryClick = (entry: TimeEntry, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditEntry(entry);
    setModalDate(entry.date);
  };

  const handleAddToday = () => {
    const todayStr = today.toISOString().split('T')[0];
    setEditEntry(null);
    setModalDate(todayStr);
  };

  return (
    <div className={styles.calendario}>
      <div className={styles.calendario__header}>
        <h1>Calendario</h1>
        <p>Gestioná tus registros de horas</p>
      </div>

      <div className={styles.calendario__controls}>
        <div className={styles.calendario__monthNav}>
          <button onClick={prevMonth}>‹</button>
          <h2>{MONTH_NAMES[month]} {year}</h2>
          <button onClick={nextMonth}>›</button>
        </div>

        <button className={styles.calendario__addBtn} onClick={handleAddToday}>
          + Cargar horas
        </button>
      </div>

      <div className={styles.calendario__weekdays}>
        {WEEKDAYS.map((d) => (
          <span key={d}>{d.slice(0, 3)}</span>
        ))}
      </div>

      <div className={styles.calendario__grid}>
        {Array.from({ length: firstDay }).map((_, i) => (
          <div
            key={`empty-${i}`}
            className={`${styles.calendario__day} ${styles['calendario__day--empty']}`}
          />
        ))}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1;
          const dayEntries = entriesByDay[day] || [];
          const totalHours = dayEntries.reduce((sum, e) => sum + e.hours, 0);
          const isToday =
            day === today.getDate() &&
            month === today.getMonth() &&
            year === today.getFullYear();

          let dayClass = styles.calendario__day;
          if (isToday) dayClass += ` ${styles['calendario__day--today']}`;

          return (
            <div key={day} className={dayClass} onClick={() => handleDayClick(day)}>
              <span className={styles.dayNumber}>{day}</span>
              <div className={styles.entries}>
                {dayEntries.slice(0, 3).map((entry) => (
                  <button
                    key={entry.id}
                    className={styles.entry}
                    style={{
                      backgroundColor: `${getCategoryColor(entry.category)}22`,
                      color: getCategoryColor(entry.category),
                    }}
                    onClick={(e) => handleEntryClick(entry, e)}
                    title={`${entry.category} - ${entry.hours}hs`}
                  >
                    {entry.hours}h {entry.category}
                  </button>
                ))}
                {dayEntries.length > 3 && (
                  <span
                    style={{ fontSize: '0.6rem', color: 'var(--text-muted)' }}
                  >
                    +{dayEntries.length - 3} más
                  </span>
                )}
              </div>
              {totalHours > 0 && (
                <div className={styles.totalHours}>{totalHours}hs total</div>
              )}
            </div>
          );
        })}
      </div>

      {modalDate && (
        <EntryModal
          date={modalDate}
          entry={editEntry}
          onClose={() => {
            setModalDate(null);
            setEditEntry(null);
          }}
          onSaved={() => setRefreshKey((k) => k + 1)}
        />
      )}
    </div>
  );
}
