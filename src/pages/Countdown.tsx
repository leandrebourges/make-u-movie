import { useEffect, useState } from 'react';

type CountDownProps = {
    eventDate: string;
    onExpire?: () => void;
}

function getCountDown(eventDate: string) {
    const partyMidnight = new Date(`${eventDate}T00:00:00`);
    if (Number.isNaN(partyMidnight.getTime())) {
        return 0;
    }
    const deadline = partyMidnight.getTime() - 60 * 1000;
    return Math.max(0, deadline - Date.now());
}

export function Countdown({ eventDate, onExpire }: CountDownProps) {
    const [timeLeft, setTimeLeft] = useState<number>(() => getCountDown(eventDate));
    useEffect(() => {
        const initialRemaining = getCountDown(eventDate);
        setTimeLeft(initialRemaining);

        if (initialRemaining <= 0) {
            onExpire?.();
            return;
        }

        const timerId = window.setInterval(() => {
            const remaining = getCountDown(eventDate);
            setTimeLeft(remaining);

            if (remaining <= 0) {
                window.clearInterval(timerId);
                onExpire?.();
            }
        }, 1000);

        return () => window.clearInterval(timerId);
    }, [eventDate, onExpire]);

    if (timeLeft <= 0) {
        return (
            <p className="countdown expired" role="status">
                Les propositions et les votes sont clos pour cette soirée.
            </p>
        );
    }
    const days = Math.floor(timeLeft / (1000 * 60 * 60 * 24));
    const hours = Math.floor((timeLeft / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((timeLeft / (1000 * 60)) % 60);
    const seconds = Math.floor((timeLeft / 1000) % 60);

    const pad = (value: number) => String(value).padStart(2, '0');

    return (
        <p className="countdown" role="timer" aria-live="off">
            Clôture des votes dans :{' '}
            <strong>
                {days > 0 && `${days}j `}
                {pad(hours)}h {pad(minutes)}m {pad(seconds)}s
            </strong>
        </p>
    );
}