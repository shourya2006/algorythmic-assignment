import { pen } from './Sketch';
import useSize from './useSize';

const measure = (line) => [line.clientWidth, line.clientHeight];

const Line = ({ isTall = false }) => {
    const [ref, [w, h]] = useSize(measure);
    const length = isTall ? h : w;
    const ends = isTall ? [6, 4, 6, length - 4] : [4, 6, length - 4, 6];
    const paths = length > 0 ? pen.toPaths(pen.line(...ends, { seed: 3, roughness: 1.4, bowing: 0.6 })) : [];

    return (
        <svg ref={ref} className={isTall ? 'line tall' : 'line'} aria-hidden="true">
            {paths.map((ele, i) => (
                <path key={i} d={ele.d} />
            ))}
        </svg>
    );
};

export default Line;
