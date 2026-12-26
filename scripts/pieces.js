const TEXT_LIMIT = 700;

const toBox = ({ page, height }, top, bottom) => ({
    page,
    top: Math.max(0, Math.round(((height - top) / height) * 1000) / 10),
    bottom: Math.min(100, Math.round(((height - bottom) / height) * 1000) / 10)
});

const growBox = (block, sheet, line) => {
    const { page } = sheet;
    const box = toBox(sheet, line.y + line.size, line.y - 4);
    const last = block.boxes[block.boxes.length - 1];
    if (last && last.page === page) {
        last.bottom = box.bottom;
    } else {
        block.boxes.push(box);
    }
};

const joinText = (old, next) => {
    if (/[a-z]-$/.test(old) && /^[a-z]/.test(next)) {
        return old.slice(0, -1) + next;
    }
    return `${old} ${next}`;
};

const makeBlocks = (pages, { size, left }) => {
    const indent = left + size;
    const lineGap = size * 1.7;
    const blocks = [];
    let section = '';
    let prev = null;

    const start = (kind, sheet, line) => {
        const block = { kind, section, text: line.text, boxes: [], isNear: false };
        growBox(block, sheet, line);
        blocks.push(block);
        return block;
    };

    const findLast = (kind) => {
        for (let i = blocks.length - 1; i >= 0; i--) {
            if (blocks[i].kind === kind) {
                return blocks[i];
            }
        }
        return null;
    };

    pages.forEach((sheet) => {
        const { page, lines, top } = sheet;
        let edge = top;
        let isOpen = true;

        lines.forEach((line) => {
            const { kind, text, x, y } = line;
            if (kind === 'label') {
                return;
            }
            const gap = prev && prev.page === page ? prev.y - y : 0;

            if (kind === 'frame') {
                isOpen = false;
            } else if (kind === 'heading') {
                const isNext = prev && prev.kind === 'heading' && !/^\d/.test(text);
                section = isNext ? `${section} ${text}` : text;
            } else if (kind === 'caption') {
                if (text.startsWith('Figure')) {
                    const block = start('diagram', sheet, line);
                    block.area = { sheet, top: edge, bottom: y + line.size };
                } else {
                    const block = findLast('diagram');
                    block.text = joinText(block.text, text);
                    growBox(block, sheet, line);
                }
            } else if (kind === 'code') {
                const old = findLast('code');
                const isSame = prev && prev.kind === 'code' && prev.page === page;
                if (old && (isSame || isOpen)) {
                    old.text += `\n${text}`;
                    growBox(old, sheet, line);
                } else {
                    start('code', sheet, line);
                }
                isOpen = false;
            } else {
                const old = findLast('text');
                const isStart = /^(Exercise|Theorem) \d|^\d\. /.test(text);
                const isSame = prev && prev.kind === 'text' && gap < lineGap;
                const isCut = old && (!prev || prev.page !== page || prev.kind === 'caption') && !/[.:]$/.test(old.text);
                if (old && x < indent && !isStart && (isSame || isCut)) {
                    old.text = joinText(old.text, text);
                    growBox(old, sheet, line);
                } else {
                    const block = start('text', sheet, line);
                    block.isNear = Boolean(isSame) || /^\d\. /.test(text);
                }
            }

            edge = y - 6;
            prev = { page, kind, y };
        });
    });

    return blocks;
};

const makeName = (code) => {
    const found = code.match(/(\w+)\(([^)]*)\)\s*{/);
    if (!found) {
        return code.split('\n')[0].replace(/<.*|\s*[{;]$/, '');
    }
    const names = [];
    found[2].split(',').forEach((ele) => {
        const words = ele.trim().split(' ');
        names.push(words[words.length - 1]);
    });
    return `${found[1]}(${names.join(', ')})`;
};

const makePieces = (blocks) => {
    const pieces = [];
    let lead = '';

    const add = (kind, id, title, block, text) => {
        const piece = { id, kind, title, section: block.section, text, boxes: block.boxes };
        pieces.push(piece);
        return piece;
    };

    const addBoxes = (piece, boxes) => {
        boxes.forEach((ele) => {
            const last = piece.boxes[piece.boxes.length - 1];
            if (last.page === ele.page) {
                last.bottom = ele.bottom;
            } else {
                piece.boxes.push(ele);
            }
        });
    };

    blocks.forEach((block) => {
        const { kind, text } = block;
        const last = pieces[pieces.length - 1];

        if (kind === 'diagram') {
            const number = text.match(/^Figure (\d+\.\d+)/)[1];
            const piece = add('diagram', `figure-${number}`, `Figure ${number}`, block, block.explained);
            piece.caption = text;
            piece.facts = block.facts;
            piece.image = block.image;
            piece.model = block.model;
            return;
        }

        if (kind === 'code') {
            const name = makeName(text);
            const piece = add('code', `code-${pieces.length}`, name, block, text);
            piece.lead = lead.slice(-220);
            return;
        }

        lead = text;
        const exercise = text.match(/^Exercise (\d+\.\d+)\./);
        if (exercise) {
            add('exercise', `exercise-${exercise[1]}`, `Exercise ${exercise[1]}`, block, text);
            return;
        }
        if (last && last.kind === 'exercise' && block.isNear) {
            last.text += `\n${text}`;
            addBoxes(last, block.boxes);
            return;
        }
        const isSame = last && last.kind === 'text' && last.section === block.section;
        if (isSame && last.text.length + text.length < TEXT_LIMIT) {
            last.text += `\n${text}`;
            addBoxes(last, block.boxes);
            return;
        }
        add('text', `text-${pieces.length}`, block.section, block, text);
    });

    return pieces;
};

module.exports = { makeBlocks, makePieces, toBox };
