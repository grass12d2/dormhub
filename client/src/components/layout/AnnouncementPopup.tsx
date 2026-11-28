import { Megaphone } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { getUnreadCount, listAnnouncements, type Announcement } from '../../api/announcements';
import { useAuth } from '../../auth/AuthProvider';
import { readNotifyPrefs, readSeenIds, writeSeenIds } from '../../lib/notifyPrefs';
import { ANNOUNCEMENTS_EVENT, publishUnreadCount } from '../../lib/useUnreadCount';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { AnnouncementBody } from '../ui/RichText';
import { FileList } from '../ui/FileList';

/** Как часто спрашивать сервер о новых объявлениях, мс */
const POLL_MS = 10_000;

/** Всплывающее окно: появляется при входе и в течение работы, когда приходит новое объявление */
export function AnnouncementPopup() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [queue, setQueue] = useState<Announcement[]>([]);
    const lastCount = useRef(-1);

    useEffect(() => {
        if (user?.role !== 'student') {
            return;
        }
        let cancelled = false;

        // Единственный опрос объявлений: и точка «непрочитано», и всплывающее окно обновляются отсюда,
        // в одном и том же месте, поэтому появляются одновременно
        const check = async () => {
            if (document.hidden) {
                return;
            }
            try {
                const count = await getUnreadCount();
                // Дешёвая проверка: список загружается, только если число непрочитанных изменилось
                if (cancelled || count === lastCount.current) {
                    return;
                }
                const grew = count > Math.max(lastCount.current, 0);
                lastCount.current = count;
                let fresh: Announcement[] = [];
                // Окно показывается, только если уведомления о новостях включены
                if (grew && readNotifyPrefs().news) {
                    const page = await listAnnouncements({ limit: 50, offset: 0 });
                    if (cancelled) return;
                    const seen = readSeenIds();
                    fresh = page.items.filter((a) => !a.isRead && !seen.includes(a.id));
                    if (fresh.length > 0) writeSeenIds([...seen, ...fresh.map((a) => a.id)]);
                }
                // Точка и окно — в одном обновлении React
                publishUnreadCount(count);
                if (fresh.length > 0) setQueue((prev) => [...prev, ...fresh]);
                window.dispatchEvent(new Event(ANNOUNCEMENTS_EVENT));
            } catch {
                // Сеть недоступна: повторим при следующем опросе
            }
        };

        void check();
        const timer = window.setInterval(() => void check(), POLL_MS);
        const onVisible = () => {
            if (!document.hidden) void check();
        };
        document.addEventListener('visibilitychange', onVisible);
        return () => {
            cancelled = true;
            window.clearInterval(timer);
            document.removeEventListener('visibilitychange', onVisible);
        };
    }, [user]);

    const first = queue[0];
    if (!first) {
        return null;
    }
    const next = () => setQueue((prev) => prev.slice(1));

    return (
        <Modal open title="Новое объявление" onClose={next}>
            <div className="flex flex-col gap-3">
                <div className="flex items-start gap-2 text-primary">
                    <span className="flex h-7 shrink-0 items-center">
                        <Megaphone size={20} aria-hidden="true" />
                    </span>
                    <h3 className="text-lg leading-7 font-semibold text-fg">{first.title}</h3>
                </div>
                <AnnouncementBody item={first} />
                <FileList announcementId={first.id} files={first.files} />
                {queue.length > 1 ? <p className="text-sm text-muted">Ещё новых: {queue.length - 1}</p> : null}
                <div className="flex justify-end gap-2">
                    <Button variant="secondary" onClick={next}>{queue.length > 1 ? 'Дальше' : 'Закрыть'}</Button>
                    <Button onClick={() => { setQueue([]); navigate('/announcements'); }}>Открыть все</Button>
                </div>
            </div>
        </Modal>
    );
}