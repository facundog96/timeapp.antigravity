export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  avatar?: string;
}

export interface TimeEntry {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  category: string;
  hours: number;
  description: string;
}

export const CATEGORIES = [
  { name: 'Desarrollo', color: '#7c5cfc' },
  { name: 'Reuniones', color: '#00d4aa' },
  { name: 'Diseño', color: '#ff4d6a' },
  { name: 'Testing', color: '#ffb347' },
  { name: 'Documentación', color: '#3498db' },
  { name: 'Investigación', color: '#e74c3c' },
  { name: 'DevOps', color: '#2ecc71' },
  { name: 'Otro', color: '#9896b0' },
];

const DEFAULT_USERS: User[] = [
  {
    id: 'user-1',
    name: 'Admin Demo',
    email: 'admin@demo.com',
    password: '123456',
  },
];

function generateMockEntries(): TimeEntry[] {
  const today = new Date();
  const entries: TimeEntry[] = [];
  const categories = CATEGORIES.map((c) => c.name);

  // Generate some entries from the last 30 days
  for (let i = 0; i < 30; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];

    // Random 1-3 entries per day, skip some days
    if (Math.random() > 0.3) {
      const numEntries = Math.floor(Math.random() * 3) + 1;
      for (let j = 0; j < numEntries; j++) {
        entries.push({
          id: `entry-${i}-${j}`,
          userId: 'user-1',
          date: dateStr,
          category: categories[Math.floor(Math.random() * categories.length)],
          hours: Math.floor(Math.random() * 4) + 1,
          description: getRandomDescription(),
        });
      }
    }
  }

  return entries;
}

function getRandomDescription(): string {
  const descriptions = [
    'Desarrollo de nuevas funcionalidades',
    'Revisión de código',
    'Reunión de equipo semanal',
    'Diseño de interfaces',
    'Escribir documentación técnica',
    'Investigación de tecnologías',
    'Configuración de CI/CD',
    'Testing de integración',
    'Daily standup',
    'Refactoring del módulo principal',
    'Fix de bugs reportados',
    'Planificación de sprint',
  ];
  return descriptions[Math.floor(Math.random() * descriptions.length)];
}

const STORAGE_KEYS = {
  USERS: 'timetracker_users',
  ENTRIES: 'timetracker_entries',
  CURRENT_USER: 'timetracker_current_user',
};

function getFromStorage<T>(key: string, defaultValue: T): T {
  if (typeof window === 'undefined') return defaultValue;
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function setToStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(key, JSON.stringify(value));
}

// Initialize data
export function initializeData(): void {
  const users = getFromStorage<User[]>(STORAGE_KEYS.USERS, []);
  if (users.length === 0) {
    setToStorage(STORAGE_KEYS.USERS, DEFAULT_USERS);
    setToStorage(STORAGE_KEYS.ENTRIES, generateMockEntries());
  }
}

// ===== USER OPERATIONS =====
export function getUsers(): User[] {
  return getFromStorage<User[]>(STORAGE_KEYS.USERS, DEFAULT_USERS);
}

export function findUserByEmail(email: string): User | undefined {
  return getUsers().find((u) => u.email === email);
}

export function validateLogin(email: string, password: string): User | null {
  const user = findUserByEmail(email);
  if (user && user.password === password) return user;
  return null;
}

export function registerUser(name: string, email: string, password: string): User | null {
  const users = getUsers();
  if (users.find((u) => u.email === email)) return null;

  const newUser: User = {
    id: `user-${Date.now()}`,
    name,
    email,
    password,
  };
  users.push(newUser);
  setToStorage(STORAGE_KEYS.USERS, users);
  return newUser;
}

// ===== ENTRY OPERATIONS =====
export function getEntries(userId: string): TimeEntry[] {
  const all = getFromStorage<TimeEntry[]>(STORAGE_KEYS.ENTRIES, []);
  return all.filter((e) => e.userId === userId);
}

export function getEntriesByDate(userId: string, date: string): TimeEntry[] {
  return getEntries(userId).filter((e) => e.date === date);
}

export function addEntry(entry: Omit<TimeEntry, 'id'>): TimeEntry {
  const all = getFromStorage<TimeEntry[]>(STORAGE_KEYS.ENTRIES, []);
  const newEntry: TimeEntry = { ...entry, id: `entry-${Date.now()}-${Math.random().toString(36).substr(2, 5)}` };
  all.push(newEntry);
  setToStorage(STORAGE_KEYS.ENTRIES, all);
  return newEntry;
}

export function updateEntry(id: string, data: Partial<TimeEntry>): TimeEntry | null {
  const all = getFromStorage<TimeEntry[]>(STORAGE_KEYS.ENTRIES, []);
  const idx = all.findIndex((e) => e.id === id);
  if (idx === -1) return null;
  all[idx] = { ...all[idx], ...data };
  setToStorage(STORAGE_KEYS.ENTRIES, all);
  return all[idx];
}

export function deleteEntry(id: string): boolean {
  const all = getFromStorage<TimeEntry[]>(STORAGE_KEYS.ENTRIES, []);
  const filtered = all.filter((e) => e.id !== id);
  if (filtered.length === all.length) return false;
  setToStorage(STORAGE_KEYS.ENTRIES, filtered);
  return true;
}

// ===== STATS =====
export function getWeekEntries(userId: string): TimeEntry[] {
  const today = new Date();
  const dayOfWeek = today.getDay();
  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - dayOfWeek);
  startOfWeek.setHours(0, 0, 0, 0);

  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6);
  endOfWeek.setHours(23, 59, 59, 999);

  return getEntries(userId).filter((e) => {
    const d = new Date(e.date + 'T12:00:00');
    return d >= startOfWeek && d <= endOfWeek;
  });
}

export function getWeeklyHoursByCategory(userId: string): Record<string, number> {
  const entries = getWeekEntries(userId);
  const result: Record<string, number> = {};
  entries.forEach((e) => {
    result[e.category] = (result[e.category] || 0) + e.hours;
  });
  return result;
}

export function getTotalWeeklyHours(userId: string): number {
  return getWeekEntries(userId).reduce((sum, e) => sum + e.hours, 0);
}

export function getMonthEntries(userId: string, year: number, month: number): TimeEntry[] {
  return getEntries(userId).filter((e) => {
    const d = new Date(e.date + 'T12:00:00');
    return d.getFullYear() === year && d.getMonth() === month;
  });
}

// ===== CURRENT USER =====
export function getCurrentUser(): User | null {
  return getFromStorage<User | null>(STORAGE_KEYS.CURRENT_USER, null);
}

export function setCurrentUser(user: User | null): void {
  setToStorage(STORAGE_KEYS.CURRENT_USER, user);
}
