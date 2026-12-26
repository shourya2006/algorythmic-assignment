import { memo } from 'react';
import { pen, Sketch } from './Sketch';

const WIDE = 46;
const DEEP = 64;
const EDGE = 26;
const SIZE = 40;

const placeNodes = (nodes) => {
    const places = {};
    let column = 0;

    const dfs = (node, depth) => {
        if (!node) {
            return;
        }
        const find = (side) => nodes.find((ele) => ele.parent === node.id && ele.side === side);
        dfs(find('left'), depth + 1);
        places[node.id] = { x: EDGE + column * WIDE, y: EDGE + depth * DEEP };
        column += 1;
        dfs(find('right'), depth + 1);
    };

    dfs(nodes.find((ele) => ele.parent === ''), 0);
    return places;
};

const Drawing = ({ tree }) => {
    const { nodes, words } = tree;
    const places = placeNodes(nodes);
    const spots = Object.values(places);
    const width = Math.max(...spots.map((ele) => ele.x)) + EDGE;
    const height = Math.max(...spots.map((ele) => ele.y)) + EDGE;

    return (
        <figure className="drawing">
            <svg viewBox={`0 0 ${width} ${height}`} style={{ maxWidth: width * 1.1 }} role="img" aria-label={words}>
                {nodes.map(({ id, parent }, i) => parent !== '' && (
                    <g key={id} style={{ animationDelay: `${i * 90}ms` }}>
                        <Sketch color="var(--ink)" width={1.5} shape={pen.line(places[parent].x, places[parent].y, places[id].x, places[id].y, { seed: i + 1, roughness: 1.1 })} />
                    </g>
                ))}
                {nodes.map(({ id, label }, i) => {
                    const { x, y } = places[id];
                    const isGap = label === '?';
                    return (
                        <g key={id} className={isGap ? 'gap' : ''} style={{ animationDelay: `${i * 90}ms` }}>
                            <Sketch
                                color={isGap ? 'var(--green)' : 'var(--ink)'}
                                width={1.6}
                                shape={pen.circle(x, y, SIZE, { seed: i + 20, roughness: 0.9, fill: 'white', fillStyle: 'solid' })}
                            />
                            <text x={x} y={y + 1} textAnchor="middle" dominantBaseline="central">{label}</text>
                        </g>
                    );
                })}
            </svg>
            <figcaption>A new tree, not from the book</figcaption>
        </figure>
    );
};

export default memo(Drawing);
