'use client';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  advance,
  countFocus,
  formatClock,
  initialState,
  normalizeSettings,
  parseTimer,
  pause,
  remaining,
  start,
  storageKey,
  todayKey,
  type DayCount,
  type Phase,
  type PomodoroSettings,
  type TimerState,
} from './pomodoro';
/** Khóa dùng chung của bản cũ: không biết của tài khoản nào nên bỏ. */
const LEGACY_KEY = 'learn.pomodoro';
interface Stored {
  settings: PomodoroSettings;
  timer: TimerState;
  day: DayCount | null;
}

function load(key: string): Stored {
  try {
    window.localStorage.removeItem(LEGACY_KEY);
    const raw = JSON.parse(window.localStorage.getItem(key) ?? 'null') as {
      settings?: unknown;
      timer?: unknown;
      day?: DayCount;
    } | null;
    const settings = normalizeSettings(raw?.settings);
    const timer = parseTimer(raw?.timer ? JSON.stringify(raw.timer) : null);
    const day =
      raw?.day && typeof raw.day.date === 'string' && typeof raw.day.done === 'number'
        ? raw.day
        : null;
    return { settings, timer: timer ?? initialState(settings), day };
  } catch {
    const settings = normalizeSettings(undefined);
    return { settings, timer: initialState(settings), day: null };
  }
}

function save(key: string, value: Stored) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* bị chặn lưu trữ: bộ đếm vẫn chạy, chỉ không nhớ khi tải lại */
  }
}

/** Báo hết giờ bằng thông báo trình duyệt nếu đã được cho phép; trình duyệt chặn thì bỏ qua. */
function notify(finished: Phase) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  try {
    new Notification(finished === 'focus' ? 'Hết giờ học' : 'Hết giờ nghỉ', {
      tag: 'learn-pomodoro',
    });
  } catch {
    /* Android Chrome chỉ cho thông báo qua service worker */
  }
}

function useSession(userId: string) {
  const key = storageKey(userId);
  const [stored, setStored] = useState<Stored | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [finished, setFinished] = useState<Phase | null>(null);

  useEffect(() => setStored(load(key)), [key]);

  const update = (next: Stored) => {
    setStored(next);
    save(key, next);
  };

  useEffect(() => {
    if (!stored?.timer.running) return;
    const id = window.setInterval(() => {
      const at = Date.now();
      setNow(at);
      const out = advance(stored.timer, stored.settings, at);
      if (out.finished) {
        update({
          ...stored,
          timer: out.state,
          day: countFocus(stored.day, out.finished, todayKey(new Date(at))),
        });
        setFinished(out.finished);
        notify(out.finished);
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [stored]);

  const clock = stored ? formatClock(remaining(stored.timer, now)) : '';

  function toggle() {
    if (!stored) return;
    const at = Date.now();
    setNow(at);
    setFinished(null);
    update({
      ...stored,
      timer: stored.timer.running ? pause(stored.timer, at) : start(stored.timer, at),
    });
  }
  function startFocus() {
    if (!stored || stored.timer.running) return;
    const at = Date.now();
    const timer = stored.timer.phase === 'focus' ? stored.timer : initialState(stored.settings);
    setNow(at);
    setFinished(null);
    update({ ...stored, timer: start(timer, at) });
  }

  return { stored, now, finished, clock, update, setFinished, toggle, startFocus };
}
const Session = createContext<ReturnType<typeof useSession> | null>(null);
export function PomodoroProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const session = useSession(userId);
  return <Session.Provider value={session}>{children}</Session.Provider>;
}
export function usePomodoro() {
  const session = useContext(Session);
  if (!session) throw new Error('PomodoroProvider is required');
  return session;
}
