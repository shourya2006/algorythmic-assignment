const fs = require('fs');
const path = require('path');
const { createCanvas } = require('@napi-rs/canvas');
const { askAi, wait } = require('../server/ai');
const { readDrawing } = require('./drawing');
const { toBox } = require('./pieces');

const GAP = 13000;
const TRIES = 3;

const system = `You explain figures from a book to a student who can see the figure.
Say only what the figure shows. Use at most 90 simple words in full sentences, without lists.
Name the circles that are joined when they have numbers, and say what a coloured line does.
If exact facts are given, they were read from the drawing by code and are always right.`;

const cutImage = async (canvas, box, file) => {
    const y = canvas.height * box.top / 100;
    const height = canvas.height * box.bottom / 100 - y;
    const cut = createCanvas(canvas.width, height);
    cut.getContext('2d').drawImage(canvas, 0, y, canvas.width, height, 0, 0, canvas.width, height);
    fs.writeFileSync(file, await cut.encode('webp', 88));
    const png = await cut.encode('png');
    return png.toString('base64');
};

const explain = async (block, image) => {
    const facts = block.facts === '' ? '' : `\nExact facts:\n${block.facts}`;
    const input = `Caption: ${block.text}${facts}`;
    let ans = null;
    for (let i = 0; i < TRIES; i++) {
        ans = await askAi({ job: 'figure', system, input, image, tokens: 400, limit: 60000 });
        await wait(GAP);
        if (!ans.error) {
            return { text: ans.text.replace(/\s+/g, ' ').trim(), model: ans.model };
        }
        await wait(GAP * 4);
    }
    throw new Error(`${block.text.slice(0, 11)} was not explained (${ans.error})`);
};

const addFigure = async (block, { OPS, folder, old }) => {
    const { sheet, top, bottom } = block.area;
    const number = block.text.match(/^Figure (\d+\.\d+)/)[1];
    const drawing = await readDrawing(sheet.source, OPS, sheet.lines, top, bottom);

    block.facts = drawing.facts;
    block.boxes[0].top = toBox(sheet, drawing.top, bottom).top;
    block.image = `figures/${number}.webp`;

    const image = await cutImage(sheet.canvas, block.boxes[0], path.join(folder, `${number}.webp`));
    const saved = old.find((ele) => ele.title === `Figure ${number}`);
    if (saved && saved.model && saved.facts === block.facts) {
        block.explained = saved.text;
        block.model = saved.model;
        return `Figure ${number}: kept`;
    }
    const { text, model } = await explain(block, image);
    block.explained = text;
    block.model = model;
    return `Figure ${number}: explained by ${model}`;
};

module.exports = { addFigure };
