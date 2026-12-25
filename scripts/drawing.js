const REACH = 14;
const GREY = '#a9a9a9';
const PLAIN = ['', '#000000', GREY];

const move = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

const join = (a, b) => [
    a[0] * b[0] + a[2] * b[1],
    a[1] * b[0] + a[3] * b[1],
    a[0] * b[2] + a[2] * b[3],
    a[1] * b[2] + a[3] * b[3],
    a[0] * b[4] + a[2] * b[5] + a[4],
    a[1] * b[4] + a[3] * b[5] + a[5]
];

const readPoints = (data, matrix) => {
    const points = [];
    const sizes = [2, 2, 6, 4, 0];
    let i = 0;
    while (i < data.length) {
        const size = sizes[data[i]];
        if (size > 0) {
            points.push(move(matrix, data[i + size - 1], data[i + size]));
        }
        i += size + 1;
    }
    return points;
};

const readShapes = async (page, OPS) => {
    const { fnArray, argsArray } = await page.getOperatorList();
    const shapes = [];
    const stack = [];
    let matrix = [1, 0, 0, 1, 0, 0];
    let color = '';

    for (let i = 0; i < fnArray.length; i++) {
        const args = argsArray[i];
        const state = fnArray[i];

        if (state === OPS.save || state === OPS.paintFormXObjectBegin) {
            stack.push([matrix, color]);
            if (args && args[0]) {
                matrix = join(matrix, args[0]);
            }
        } else if (state === OPS.restore || state === OPS.paintFormXObjectEnd) {
            [matrix, color] = stack.pop();
        } else if (state === OPS.transform) {
            matrix = join(matrix, args);
        } else if (state === OPS.setStrokeRGBColor) {
            color = String(args[0]);
        } else if (state === OPS.constructPath && args[1][0]) {
            shapes.push({ color, points: readPoints(args[1][0], matrix) });
        }
    }

    return shapes;
};

const readLabels = (lines, top, bottom) => {
    const labels = [];
    lines.forEach((line) => {
        if (line.kind !== 'label' || line.y > top || line.y < bottom) {
            return;
        }
        line.parts.forEach((ele) => {
            const last = labels[labels.length - 1];
            const isNext = last && last.line === line && Math.abs(ele.x - last.end) < 1.5;
            if (isNext) {
                last.text += ele.text;
                last.end = ele.x + ele.width;
            } else {
                labels.push({ line, text: ele.text, start: ele.x, end: ele.x + ele.width, y: ele.y + ele.size / 3 });
            }
        });
    });
    labels.forEach((ele) => {
        ele.x = (ele.start + ele.end) / 2;
        ele.links = [];
    });
    return labels;
};

const findNear = (labels, [x, y]) => {
    let ans = null;
    let mini = REACH;
    labels.forEach((ele) => {
        const far = Math.hypot(ele.x - x, ele.y - y);
        if (far < mini) {
            mini = far;
            ans = ele;
        }
    });
    return ans;
};

const findVisits = (labels, points) => {
    const visits = [];
    points.forEach((ele) => {
        const label = findNear(labels, ele);
        if (label && !visits.includes(label)) {
            visits.push(label);
        }
    });
    return visits;
};

const findTrees = (labels) => {
    const visited = new Set();
    const trees = [];

    const dfs = (label, tree) => {
        visited.add(label);
        tree.push(label);
        label.links.forEach((ele) => {
            if (!visited.has(ele.label)) {
                dfs(ele.label, tree);
            }
        });
    };

    labels.forEach((ele) => {
        if (!visited.has(ele)) {
            const tree = [];
            dfs(ele, tree);
            if (tree.length > 3) {
                trees.push(tree);
            }
        }
    });

    return trees;
};

const nameTree = (trees, index) => {
    if (trees.length === 1) {
        return 'The tree';
    }
    const isStacked = Math.abs(trees[0][0].x - trees[1][0].x) < 40;
    const names = isStacked ? ['Top tree', 'Middle tree', 'Bottom tree'] : ['Left tree', 'Right tree'];
    return names[index];
};

const describeTree = (tree) => {
    const facts = [];
    const removed = [];

    tree.forEach((label) => {
        const children = [];
        label.links.forEach((ele) => {
            if (ele.label.y > label.y) {
                return;
            }
            if (ele.color === GREY) {
                removed.push(`${label.text} to ${ele.label.text}`);
                return;
            }
            const side = ele.label.x < label.x ? 'left' : 'right';
            children.push(`${side} child ${ele.label.text}`);
        });
        children.sort();
        if (children.length > 0) {
            facts.push(`${label.text} has ${children.join(' and ')}`);
        }
    });

    const ans = [facts.join('; ')];
    if (removed.length > 0) {
        ans.push(`grey removed links: ${removed.join(', ')}`);
    }
    return ans;
};

const readDrawing = async (page, OPS, lines, top, bottom) => {
    const shapes = (await readShapes(page, OPS)).filter(({ points }) => {
        return points.length > 1 && points.every((ele) => ele[1] < top + 5 && ele[1] > bottom);
    });
    const labels = readLabels(lines, top + 5, bottom);
    const paths = [];

    shapes.forEach(({ color, points }) => {
        const visits = findVisits(labels, points);
        if (visits.length < 2) {
            return;
        }
        if (!PLAIN.includes(color)) {
            paths.push(visits);
            return;
        }
        const [a, b] = [visits[0], visits[visits.length - 1]];
        a.links.push({ label: b, color });
        b.links.push({ label: a, color });
    });

    const trees = findTrees(labels);
    const facts = [];
    trees.forEach((tree, i) => {
        const parts = describeTree(tree);
        paths.forEach((ele) => {
            if (tree.includes(ele[0])) {
                parts.push(`green line: ${ele.map((label) => label.text).join(' to ')}`);
            }
        });
        facts.push(`${nameTree(trees, i)}: ${parts.join('; ')}.`);
    });

    const heights = [...labels.map((ele) => ele.y), ...shapes.flatMap((ele) => ele.points.map((point) => point[1]))];
    return { facts: facts.join('\n'), top: Math.min(top, Math.max(...heights) + 10) };
};

module.exports = { readDrawing };
