import { pen } from './Sketch';
import useSize from './useSize';

const measure = (box) => [box.offsetWidth, box.offsetHeight];

const makeShape = (w, h, r) => {
    return `M ${r} 0 L ${w - r} 0 Q ${w} 0 ${w} ${r} L ${w} ${h - r} Q ${w} ${h} ${w - r} ${h} L ${r} ${h} Q 0 ${h} 0 ${h - r} L 0 ${r} Q 0 0 ${r} 0 Z`;
};

const Box = ({
    as: Tag = 'div',
    className = '',
    color = 'var(--ink)',
    fill = 'var(--paper)',
    seed = 1,
    radius = 14,
    children,
    ...rest
}) => {
    const [ref, [w, h]] = useSize(measure);
    const options = { seed, stroke: color, strokeWidth: 1.6, roughness: 1.1, bowing: 1.3, fill, fillStyle: 'solid' };
    const paths = w > 0 && h > 0 ? pen.toPaths(pen.path(makeShape(w, h, Math.min(radius, h / 2)), options)) : [];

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
