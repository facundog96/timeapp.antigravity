'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { TimeEntry } from '@/components/EntryModal/EntryModal';
import { fetchWithDedupe } from '@/lib/fetchDedupe';
import styles from './perfil.module.scss';

export default function PerfilPage() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const [totalEntries, setTotalEntries] = useState(0);
  const [totalHours, setTotalHours] = useState(0);
  const [weeklyHours, setWeeklyHours] = useState(0);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (user) {
      const fetchStats = async () => {
        try {
          const res = await fetchWithDedupe('/api/entries');
          if (res.ok) {
            const entries: TimeEntry[] = await res.json();
            setTotalEntries(entries.length);
            setTotalHours(entries.reduce((sum, e) => sum + e.hours, 0));
            
            const today = new Date();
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
            setWeeklyHours(wEntries.reduce((sum, e) => sum + e.hours, 0));
          }
        } catch (e) {
          console.error(e);
        }
      };
      fetchStats();
    }
  }, [user?.id]);

  if (loading || !user) return null;

  const initials = user.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  return (
    <div className={styles.perfil}>
      <div className={styles.perfil__header}>
        <h1>Perfil</h1>
      </div>

      <div className={styles.perfil__avatar}>{initials}</div>

      <div className={styles.perfil__info}>
        <div className={styles.perfil__field}>
          <label>Nombre</label>
          <div className={styles.perfil__value}>{user.name}</div>
        </div>
        <div className={styles.perfil__field}>
          <label>Email</label>
          <div className={styles.perfil__value}>{user.email}</div>
        </div>
      </div>

      <div className={styles.perfil__stats}>
        <div className={styles.perfil__stat}>
          <div className={styles.perfil__stat__number}>{totalEntries}</div>
          <div className={styles.perfil__stat__label}>Registros totales</div>
        </div>
        <div className={styles.perfil__stat}>
          <div className={styles.perfil__stat__number}>{totalHours}hs</div>
          <div className={styles.perfil__stat__label}>Horas totales</div>
        </div>
        <div className={styles.perfil__stat}>
          <div className={styles.perfil__stat__number}>{weeklyHours}hs</div>
          <div className={styles.perfil__stat__label}>Horas esta semana</div>
        </div>
      </div>

      <button className={styles.perfil__logout} onClick={handleLogout}>
        Cerrar Sesión
      </button>
    </div>
  );
}
