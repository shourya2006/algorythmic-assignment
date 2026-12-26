import { useEffect, useState } from 'react';

const STEP = 40;
const PACE = 3.4;
const SHORTEST = 600;
const LONGEST = 6000;

const isCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const useLive = (total, isNew, onGrow) => {
    const [count, setCount] = useState(isNew && !isCalm() ? 0 : total);
    const isLive = isNew && count < total;

    useEffect(() => {
        if (!isLive) {
            return;
        }
        const start = performance.now();
        const time = Math.min(LONGEST, SHORTEST + total * PACE);
        const timer = setInterval(() => {
            const done = Math.min(1, (performance.now() - start) / time);
            setCount(Math.ceil(total * done));
        }, STEP);
        return () => clearInterval(timer);
    }, [isLive]);

    useEffect(() => {
        if (isNew && onGrow) {
            onGrow();
        }
    }, [count]);

    return { count: isLive ? count : total, isLive };
};

export default useLive;
