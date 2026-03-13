'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import styles from './EntryModal.module.scss';
import { CATEGORIES } from '@/lib/constants'; 

export interface TimeEntry {
  id: string;
  userId: string;
  date: string;
  category: string;
  hours: number;
  description: string;
}

interface EntryModalProps {
  date: string;
  entry?: TimeEntry | null;
  onClose: () => void;
  onSaved: () => void;
}

export default function EntryModal({ date, entry, onClose, onSaved }: EntryModalProps) {
  const { user } = useAuth();
  const [category, setCategory] = useState(entry?.category || CATEGORIES[0].name);
  const [hours, setHours] = useState(entry?.hours?.toString() || '1');
  const [description, setDescription] = useState(entry?.description || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isEditing = !!entry;

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const h = parseFloat(hours);
    if (isNaN(h) || h <= 0 || h > 24) return;

    setIsSubmitting(true);
    try {
      if (isEditing && entry) {
        await fetch(`/api/entries/${entry.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ category, hours: h, description })
        });
      } else {
        await fetch('/api/entries', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ date, category, hours: h, description })
        });
      }
      onSaved();
      onClose();
    } catch (error) {
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (entry && confirm('¿Eliminar este registro?')) {
      setIsSubmitting(true);
      try {
        await fetch(`/api/entries/${entry.id}`, {
          method: 'DELETE'
        });
        onSaved();
        onClose();
      } catch (error) {
        console.error(error);
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modal__header}>
          <h2>{isEditing ? 'Editar Registro' : 'Nuevo Registro'}</h2>
          <button className={styles.modal__close} onClick={onClose}>×</button>
        </div>

        <form className={styles.modal__form} onSubmit={handleSubmit}>
          <div className={styles.modal__field}>
            <label>Fecha</label>
            <input type="text" value={date} disabled />
          </div>

          <div className={styles.modal__field}>
            <label>Categoría</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} disabled={isSubmitting}>
              {CATEGORIES.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.modal__field}>
            <label>Horas</label>
            <input
              type="number"
              min="0.5"
              max="24"
              step="0.5"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              required
              disabled={isSubmitting}
            />
          </div>

          <div className={styles.modal__field}>
            <label>Descripción</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="¿Qué estuviste haciendo?"
              disabled={isSubmitting}
            />
          </div>

          <div className={styles.modal__actions}>
            {isEditing && (
              <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={isSubmitting}>
                Eliminar
              </button>
            )}
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={isSubmitting}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
              {isEditing ? 'Guardar' : 'Agregar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
