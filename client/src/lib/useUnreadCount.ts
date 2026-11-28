import { useEffect, useState } from 'react';
import { getUnreadCount } from '../api/announcements';
import { useAuth } from '../auth/AuthProvider';

/** Ключ события: список объявлений изменился (отметка «прочитано», пришло новое) */
export const ANNOUNCEMENTS_EVENT = 'dormhub:announcements-changed';

/** Ключ события с готовым числом непрочитанных (detail: number) */
const COUNT_EVENT = 'dormhub:announcements-count';

/** Последнее известное число: новые подписчики сразу показывают его, без своего запроса */
let lastKnown = 0;

/**
 * Сообщить всем отметкам новое число непрочитанных.
 * Опрос сервера ведёт AnnouncementPopup: он вызывает это в тот же момент, когда показывает окно,
 * поэтому точка и всплывающее окно появляются одновременно
 */
export function publishUnreadCount(count: number): void {
  lastKnown = count;
  window.dispatchEvent(new CustomEvent<number>(COUNT_EVENT, { detail: count }));
}

/** Число непрочитанных объявлений студента; у администратора всегда 0 */
export function useUnreadCount(): number {
  const { user } = useAuth();
  const [count, setCount] = useState(lastKnown);

  useEffect(() => {
    if (user?.role !== 'student') {
      setCount(0);
      return;
    }
    setCount(lastKnown);
    let cancelled = false;
    const onCount = (e: Event) => setCount((e as CustomEvent<number>).detail);
    // После отметки «прочитано» число уменьшается: уточняем его у сервера
    const reload = () => {
      getUnreadCount()
        .then((n) => {
          if (!cancelled) publishUnreadCount(n);
        })
        .catch(() => undefined);
    };
    window.addEventListener(COUNT_EVENT, onCount);
    window.addEventListener(ANNOUNCEMENTS_EVENT, reload);
    return () => {
      cancelled = true;
      window.removeEventListener(COUNT_EVENT, onCount);
      window.removeEventListener(ANNOUNCEMENTS_EVENT, reload);
    };
  }, [user]);

  return count;
}
