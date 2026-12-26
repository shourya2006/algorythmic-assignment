const pieces = require('../chapter/pieces.json');

const MOST = 15;
const GAP = '?';

const figures = pieces.filter((ele) => ele.kind === 'diagram' && ele.facts);

const readTree = (tree) => {
    if (!tree || tree.nodes.length === 0) {
        return null;
    }
    const nodes = tree.nodes.map(({ id, label, parent, side }) => ({
        id: id.trim(),
        label: label.trim(),
        parent: parent.trim(),
        side: parent.trim() === '' ? '' : side
    }));
    const links = readLinks(nodes);
    if (links.length > 1 && figures.some((ele) => links.every((link) => ele.facts.includes(link)))) {
        return null;
    }
    return { isSearchTree: tree.isSearchTree, nodes, words: showTree(nodes) };
};

const findChild = (nodes, id, side) => nodes.find((ele) => ele.parent === id && ele.side === side);

const readLinks = (nodes) => {
    const lines = nodes.map((ele) => {
        const children = ['left', 'right'].map((side) => ({ side, child: findChild(nodes, ele.id, side) })).filter(({ child }) => child);
        return children.length > 0
            ? `${ele.label} has ${children.map(({ side, child }) => `${side} child ${child.label}`).join(' and ')}`
            : '';
    });
    return lines.filter((ele) => ele !== '');
};

const showTree = (nodes) => {
    const root = nodes.find((ele) => ele.parent === '');
    return `Drawn tree: ${root ? root.label : 'nothing'} is at the top; ${readLinks(nodes).join('; ')}.`;
};

const readInOrder = (nodes) => {
    const ans = [];
    const visited = new Set();

    const dfs = (node) => {
        if (!node || visited.has(node.id)) {
            return;
        }
        visited.add(node.id);
        dfs(findChild(nodes, node.id, 'left'));
        ans.push(node.label);
        dfs(findChild(nodes, node.id, 'right'));
    };

    dfs(nodes.find((ele) => ele.parent === ''));
    return ans;
};

const isSorted = (labels) => {
    let prev = -Infinity;
    let gaps = 0;
    for (let i = 0; i < labels.length; i++) {
        if (labels[i] === GAP) {
            gaps += 1;
            continue;
        }
        const curr = Number(labels[i]);
        if (Number.isNaN(curr) || curr - prev <= gaps) {
            return false;
        }
        prev = curr;
        gaps = 0;
    }
    return true;
};

const nameRange = (low, high) => {
    if (low === undefined) {
        return `below ${high}`;
    }
    return high === undefined ? `above ${low}` : `between ${low} and ${high}`;
};

const explainGap = (low, high, choices) => {
    if (low === GAP || high === GAP) {
        return `Two ${GAP} come right after each other when the tree is read from left to right. Keep a number between them.`;
    }
    const fits = choices.filter((ele) => !(ele <= Number(low)) && !(ele >= Number(high)));
    if (fits.length === 1) {
        return '';
    }
    const range = nameRange(low, high);
    const start = `Only a number ${range} fits at the ${GAP} of the drawn tree, but`;
    if (fits.length === 0) {
        return `${start} none of the numbers to choose from does. Keep the tree, and put one number ${range} in place of one of them.`;
    }
    const [first, ...others] = fits;
    return `${start} ${fits.join(' and ')} all do. Keep the tree and the ${first}, and put other numbers, which are not ${range}, in place of ${others.join(' and ')}.`;
};

const checkGaps = (labels, text) => {
    const numbers = (text.match(/\d+(?:\.\d+)?/g) || []).filter((ele) => !labels.includes(ele));
    const choices = [...new Set(numbers.map(Number))];
    const problems = labels.map((ele, i) => (ele === GAP ? explainGap(labels[i - 1], labels[i + 1], choices) : ''));
    return problems.filter((ele) => ele !== '').join(' ');
};

const checkTree = ({ isSearchTree, nodes }, text = '') => {
    if (nodes.length > MOST) {
        return `The drawn tree is too big. Use at most ${MOST} nodes.`;
    }
    const ids = new Set(nodes.map((ele) => ele.id));
    const places = new Set(nodes.map((ele) => `${ele.parent} ${ele.side}`));
    const labels = readInOrder(nodes);
    if (ids.size !== nodes.length || places.size !== nodes.length || labels.length !== nodes.length) {
        return 'The drawn tree does not hold together. It needs one top node, a different id for every node, and at most one left and one right child for each.';
    }
    if (isSearchTree && !isSorted(labels)) {
        return `The drawn tree is no binary search tree. Read from left to right it gives ${labels.join(', ')}, but the numbers must go up, with room for a whole number at every ${GAP}.`;
    }
    if (labels.includes(GAP) && isSorted(labels)) {
        return checkGaps(labels, text);
    }
    return '';
};

module.exports = { readTree, checkTree };
