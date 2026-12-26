import { pen, Sketch } from './Sketch';

const Circle = ({ x, y, size, label, seed }) => {
    const shape = pen.circle(x, y, size, { seed, roughness: 0.9, fill: 'white', fillStyle: 'solid' });
    return (
        <>
            <Sketch color={label === '?' ? 'var(--green)' : 'var(--ink)'} width={1.6} shape={shape} />
            <text x={x} y={y + 1} textAnchor="middle" dominantBaseline="central">
                {label}
            </text>
        </>
    );
};

export default Circle;
