import { pen, Sketch } from './Sketch';
import Circle from './Circle';

const NODES = {
    7: [170, 34],
    3: [88, 90],
    11: [252, 90],
    1: [44, 146],
    5: [130, 146],
    9: [212, 146],
    13: [296, 146],
    4: [106, 202],
    6: [152, 202],
    8: [188, 202],
    12: [274, 202],
    14: [320, 202],
    '?': [222, 262]
};
const LINKS = [
    [7, 3],
    [7, 11],
    [3, 1],
    [3, 5],
    [11, 9],
    [11, 13],
    [5, 4],
    [5, 6],
    [9, 8],
    [13, 12],
    [13, 14]
];
const WALK =
    'M 170 6 C 168 20 168 28 172 36 C 200 56 230 72 250 90 C 236 110 222 128 211 146 C 202 166 194 184 188 202 C 196 222 206 236 214 246';

const Tree = () => (
    <svg
        className="tree"
        viewBox="0 0 350 292"
        role="img"
        aria-label="A tree with a green path from 7 to 11, 9 and 8 that stops before an empty circle with a question mark"
    >
        {LINKS.map(([a, b], i) => (
            <Sketch key={i} color="var(--ink)" width={1.5} shape={pen.line(...NODES[a], ...NODES[b], { seed: i + 1, roughness: 1.2 })} />
        ))}
        <path className="walk" d={WALK} pathLength="1" />
        {Object.keys(NODES).map((name, i) => (
            <g key={name} className={name === '?' ? 'last' : ''}>
                <Circle x={NODES[name][0]} y={NODES[name][1]} size={name === '?' ? 40 : 32} label={name} seed={i + 20} />
            </g>
        ))}
    </svg>
);

export default Tree;
