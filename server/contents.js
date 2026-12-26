const pieces = require('../chapter/pieces.json');

const showNames = ({ names = [] }) => (names.length > 0 ? `, also known as: ${names.join(', ')}` : '');

const showName = (piece) => {
    const { id, kind, title, caption } = piece;
    return kind === 'exercise' ? title : `[${id}] ${caption || title}${showNames(piece)}`;
};

const makeContents = (list) => {
    const sections = new Map();
    list.forEach((ele) => {
        const lines = sections.get(ele.section) || [`[${ele.id}] ${ele.section}`];
        if (ele.kind !== 'text') {
            lines.push(`  ${showName(ele)}`);
        }
        sections.set(ele.section, lines);
    });
    return `${[...sections.values()].flat().join('\n')}\n`;
};

const findUsed = (ids, found) => {
    const others = pieces.filter((ele) => !found.includes(ele));
    return [...found, ...others].filter((ele) => ids.includes(ele.id));
};

const printed = pieces
    .filter((ele) => ele.kind === 'code')
    .map((ele) => ele.title)
    .join(', ');

module.exports = { printed, contents: makeContents(pieces), makeContents, showName, findUsed };
