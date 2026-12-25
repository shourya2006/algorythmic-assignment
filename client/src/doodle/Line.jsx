import { useEffect, useRef, useState } from 'react';
import rough from 'roughjs';

const pen = rough.generator();

const Line = ({ isTall = false, seed = 3 }) => {
    const ref = useRef(null);
    const [length, setLength] = useState(0);

    useEffect(() => {
        const watcher = new ResizeObserver(() => {
            if (ref.current) {
                setLength(isTall ? ref.current.clientHeight : ref.current.clientWidth);
            }
        });
        watcher.observe(ref.current);
        return () => watcher.disconnect();
    }, [isTall]);

    let paths = [];
    if (length > 0) {
        const ends = isTall ? [6, 4, 6, length - 4] : [4, 6, length - 4, 6];
        paths = pen.toPaths(pen.line(...ends, { seed, roughness: 1.4, bowing: 0.6 }));
    }

    return (
        <svg ref={ref} className={isTall ? 'line tall' : 'line'} aria-hidden="true">
            {paths.map((ele, i) => <path key={i} d={ele.d} />)}
        </svg>
    );
};

export default Line;
