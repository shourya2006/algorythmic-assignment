const pieces = require('../chapter/pieces.json');

const showNames = ({ names = [] }) => (names.length > 0 ? `, also known as: ${names.join(', ')}` : '');

const showName = (piece) => {
    const { id, kind, title, caption } = piece;
    return kind === 'exercise' ? title : `[${id}] ${caption || title}${showNames(piece)}`;
};

const makeContents = (list) => {
    const sections = new Map();
    list.forEach((ele) => {
        if (!sections.has(ele.section)) {
            sections.set(ele.section, { id: ele.id, names: [] });
        }
        if (ele.kind !== 'text') {
            sections.get(ele.section).names.push(showName(ele));
        }
    });

    let ans = '';
    sections.forEach(({ id, names }, section) => {
        ans += `[${id}] ${section}\n`;
        names.forEach((name) => {
            ans += `  ${name}\n`;
        });
    });
    return ans;
};

const findUsed = (ids, found) => {
    const others = pieces.filter((ele) => !found.includes(ele));
    return [...found, ...others].filter((ele) => ids.includes(ele.id));
};

const printed = pieces.filter((ele) => ele.kind === 'code').map((ele) => ele.title).join(', ');

module.exports = { printed, contents: makeContents(pieces), makeContents, showName, findUsed };
