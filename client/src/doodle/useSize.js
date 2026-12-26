import { useEffect, useRef, useState } from 'react';

const useSize = (measure) => {
    const ref = useRef(null);
    const [size, setSize] = useState([0, 0]);

    useEffect(() => {
        const watcher = new ResizeObserver(() => ref.current && setSize(measure(ref.current)));
        watcher.observe(ref.current);
        return () => watcher.disconnect();
    }, []);

    return [ref, size];
};

export default useSize;
