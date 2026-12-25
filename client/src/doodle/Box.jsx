import { useEffect, useRef, useState } from 'react';
import rough from 'roughjs';

const pen = rough.generator();

const makeShape = (w, h, r) => {
    return `M ${r} 0 L ${w - r} 0 Q ${w} 0 ${w} ${r} L ${w} ${h - r} Q ${w} ${h} ${w - r} ${h} L ${r} ${h} Q 0 ${h} 0 ${h - r} L 0 ${r} Q 0 0 ${r} 0 Z`;
};

const Box = ({ as: Tag = 'div', className = '', color = 'var(--ink)', fill = 'var(--paper)', seed = 1, radius = 14, children, ...rest }) => {
    const ref = useRef(null);
    const [size, setSize] = useState({ w: 0, h: 0 });

    useEffect(() => {
        const watcher = new ResizeObserver(() => {
            if (ref.current) {
                setSize({ w: ref.current.offsetWidth, h: ref.current.offsetHeight });
            }
        });
        watcher.observe(ref.current);
        return () => watcher.disconnect();
    }, []);

    const { w, h } = size;
    let paths = [];
    if (w > 0 && h > 0) {
        const shape = pen.path(makeShape(w, h, Math.min(radius, h / 2)), {
            seed, stroke: color, strokeWidth: 1.6, roughness: 1.1, bowing: 1.3, fill, fillStyle: 'solid'
        });
        paths = pen.toPaths(shape);
    }

    return (
        <Tag ref={ref} className={`box ${className}`} {...rest}>
            <svg className="sketch" aria-hidden="true">
                {paths.map((ele, i) => (
                    <path key={i} d={ele.d} style={{ stroke: ele.stroke, strokeWidth: ele.strokeWidth, fill: ele.fill || 'none' }} />
                ))}
            </svg>
            {children}
        </Tag>
    );
};

export default Box;
