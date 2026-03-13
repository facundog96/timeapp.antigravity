'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { CATEGORIES } from '@/lib/constants';
import { TimeEntry } from '@/components/EntryModal/EntryModal';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import { fetchWithDedupe } from '@/lib/fetchDedupe';
import EntryModal from '@/components/EntryModal/EntryModal';
import styles from './dashboard.module.scss';

ChartJS.register(ArcElement, Tooltip, Legend);

const WEEKDAYS = ['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sa'];
const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

export default function DashboardPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [monthEntries, setMonthEntries] = useState<TimeEntry[]>([]);
  const [weeklyByCategory, setWeeklyByCategory] = useState<Record<string, number>>({});
  const [totalWeekly, setTotalWeekly] = useState(0);
  const [modalDate, setModalDate] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      const res = await fetchWithDedupe('/api/entries');
      if (res.ok) {
        const entries: TimeEntry[] = await res.json();
        
        const today = new Date();
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();

        const mEntries = entries.filter((e) => {
          const d = new Date(e.date + 'T12:00:00');
          return d.getFullYear() === year && d.getMonth() === month;
        });
        setMonthEntries(mEntries);

        const dayOfWeek = today.getDay();
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - dayOfWeek);
        startOfWeek.setHours(0, 0, 0, 0);

        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);
        endOfWeek.setHours(23, 59, 59, 999);

        const wEntries = entries.filter((e) => {
          const d = new Date(e.date + 'T12:00:00');
          return d >= startOfWeek && d <= endOfWeek;
        });

        const catStats: Record<string, number> = {};
        let totalW = 0;
        wEntries.forEach((e) => {
          catStats[e.category] = (catStats[e.category] || 0) + e.hours;
          totalW += e.hours;
        });

        setWeeklyByCategory(catStats);
        setTotalWeekly(totalW);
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

  const hoursPerDay: Record<number, number> = {};
  monthEntries.forEach((e) => {
    const d = new Date(e.date + 'T12:00:00').getDate();
    hoursPerDay[d] = (hoursPerDay[d] || 0) + e.hours;
  });

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  const catEntries = Object.entries(weeklyByCategory);
  const chartData = {
    labels: catEntries.map(([name]) => name),
    datasets: [
      {
        data: catEntries.map(([, h]) => h),
        backgroundColor: catEntries.map(([name]) => {
          const cat = CATEGORIES.find((c) => c.name === name);
          return cat?.color || 'var(--text-muted)';
        }),
        borderWidth: 0,
        cutout: '70%',
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: true,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: 'var(--bg-input)',
        titleColor: 'var(--text-primary)',
        bodyColor: 'var(--text-muted)',
        borderColor: 'var(--border-color)',
        borderWidth: 1,
        cornerRadius: 8,
        padding: 12,
      },
    },
  };

  const maxHours = Math.max(...Object.values(weeklyByCategory), 1);

  return (
    <div className={styles.dashboard}>
      <div className={styles.dashboard__header}>
        <span className="welcome">Bienvenido</span>
        <h1>Dashboard</h1>
      </div>

      <div className={styles.dashboard__grid}>
        <div className="card">
          <h2 className={styles.activity__title}>Mi Actividad</h2>
          <p className={styles.activity__total}>Total Semana: {totalWeekly}hs</p>
          <div className={styles.activity__chart}>
            {catEntries.length > 0 ? (
              <Doughnut data={chartData} options={chartOptions} />
            ) : (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '40px 0' }}>
                Sin actividad esta semana
              </p>
            )}
            {catEntries.length > 0 && (
              <div className={styles.activity__center}>
                <div className="hours">{totalWeekly}</div>
                <div className="label">horas</div>
              </div>
            )}
          </div>
          <div className={styles.activity__legend}>
            {catEntries.map(([name]) => {
              const cat = CATEGORIES.find((c) => c.name === name);
              return (
                <div key={name} className={styles.activity__legendItem}>
                  <span
                    className={styles.activity__legendDot}
                    style={{ backgroundColor: cat?.color }}
                  />
                  {name}
                </div>
              );
            })}
          </div>
        </div>

        <div className="card">
          <div className={styles.calendar__header}>
            <div className={styles.calendar__nav}>
              <button onClick={prevMonth}>‹</button>
            </div>
            <h2>
              {MONTH_NAMES[month]} {year}
            </h2>
            <div className={styles.calendar__nav}>
              <button onClick={nextMonth}>›</button>
            </div>
          </div>

          <div className={styles.calendar__weekdays}>
            {WEEKDAYS.map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>

          <div className={styles.calendar__grid}>
            {Array.from({ length: firstDay }).map((_, i) => (
              <div
                key={`empty-${i}`}
                className={`${styles.calendar__day} ${styles['calendar__day--empty']}`}
              />
            ))}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const dayHours = hoursPerDay[day] || 0;
              const isToday =
                day === today.getDate() &&
                month === today.getMonth() &&
                year === today.getFullYear();
              const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

              let dayClass = styles.calendar__day;
              if (isToday) dayClass += ` ${styles['calendar__day--today']}`;
              if (dayHours > 0 && dayHours <= 6)
                dayClass += ` ${styles['calendar__day--has-entries']}`;
              if (dayHours > 6) dayClass += ` ${styles['calendar__day--high-hours']}`;

              return (
                <button
                  key={day}
                  className={dayClass}
                  onClick={() => setModalDate(dateStr)}
                >
                  {day}
                  {dayHours > 0 && (
                    <span className={styles['hours-badge']}>{dayHours}hs</span>
                  )}
                </button>
              );
            })}
          </div>

          <button
            className={styles.calendar__addBtn}
            onClick={() => {
              const todayStr = today.toISOString().split('T')[0];
              setModalDate(todayStr);
            }}
          >
            + Cargar horas
          </button>
        </div>

        <div className="card">
          <div className={styles.stats__title}>📊 Resumen Semanal</div>

          <div className={styles.stats__banner}>
            <span className="icon">✅</span>
            <div className="text">
              <h3>{totalWeekly > 0 ? '¡Estás al día!' : 'Sin registros'}</h3>
              <p>{totalWeekly > 0 ? 'Bien hecho' : 'Empezá a cargar tus horas'}</p>
            </div>
          </div>

          <div className={styles.stats__list}>
            {catEntries.map(([name, hours]) => {
              const cat = CATEGORIES.find((c) => c.name === name);
              return (
                <div key={name} className={styles.stats__item}>
                  <span
                    className="cat-dot"
                    style={{ backgroundColor: cat?.color, width: 10, height: 10, borderRadius: '50%', flexShrink: 0 }}
                  />
                  <span className="cat-name" style={{ flex: 1, fontSize: '0.875rem' }}>
                    {name}
                  </span>
                  <span className="cat-hours" style={{ fontWeight: 600, color: 'var(--accent-primary)', fontSize: '0.875rem' }}>
                    {hours}hs
                  </span>
                  <div className="cat-bar" style={{ width: 60, height: 4, background: 'var(--bg-input)', borderRadius: 2, overflow: 'hidden' }}>
                    <div
                      className="fill"
                      style={{
                        width: `${(hours / maxHours) * 100}%`,
                        height: '100%',
                        backgroundColor: cat?.color,
                        borderRadius: 2,
                      }}
                    />
                  </div>
                </div>
              );
            })}
            {catEntries.length === 0 && (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', textAlign: 'center', padding: '20px 0' }}>
                No hay datos esta semana
              </p>
            )}
          </div>
        </div>
      </div>

      {modalDate && (
        <EntryModal
          date={modalDate}
          onClose={() => setModalDate(null)}
          onSaved={() => setRefreshKey((k) => k + 1)}
        />
      )}
    </div>
  );
}
