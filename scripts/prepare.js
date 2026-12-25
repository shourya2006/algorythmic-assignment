const fs = require('fs');
const path = require('path');
const { createCanvas } = require('@napi-rs/canvas');
const { readParts, makeRows, findStyle, makeLines } = require('./lines');
const { makeBlocks, makePieces } = require('./pieces');
const { addFigure } = require('./figures');
const { addNames } = require('./names');
const { toVectors, joinPiece } = require('../server/meaning');

const SCALE = 2.2;
const root = path.join(__dirname, '..');
const pdfFile = path.join(root, 'chapter', 'binary-trees.pdf');
const piecesFile = path.join(root, 'chapter', 'pieces.json');
const vectorsFile = path.join(root, 'chapter', 'vectors.json');
const pictures = path.join(root, 'client', 'public', 'pages');
const folder = path.join(root, 'client', 'public', 'figures');

const drawPage = async (page) => {
    const viewport = page.getViewport({ scale: SCALE });
    const canvas = createCanvas(viewport.width, viewport.height);
    await page.render({ canvas, viewport }).promise;
    return canvas;
};

const readOld = () => {
    if (process.argv.includes('--again') || !fs.existsSync(piecesFile)) {
        return [];
    }
    return JSON.parse(fs.readFileSync(piecesFile, 'utf-8'));
};

const prepare = async () => {
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const data = new Uint8Array(fs.readFileSync(pdfFile));
    const pdf = await pdfjs.getDocument({ data, fontExtraProperties: true, verbosity: 0 }).promise;
    fs.mkdirSync(pictures, { recursive: true });
    fs.mkdirSync(folder, { recursive: true });

    const sources = [];
    const rows = [];
    for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        sources.push(page);
        rows.push(makeRows(await readParts(page)));
    }

    const style = findStyle(rows);
    const pages = [];
    for (let i = 0; i < rows.length; i++) {
        const sheet = makeLines(rows[i], style);
        sheet.source = sources[i];
        sheet.height = sources[i].view[3];
        sheet.canvas = await drawPage(sources[i]);
        fs.writeFileSync(path.join(pictures, `${sheet.page}.webp`), await sheet.canvas.encode('webp', 82));
        pages.push(sheet);
    }

    const blocks = makeBlocks(pages, style);
    const figures = blocks.filter((ele) => ele.kind === 'diagram');
    const old = readOld();
    const options = { OPS: pdfjs.OPS, folder, old };
    for (let i = 0; i < figures.length; i++) {
        console.log(await addFigure(figures[i], options));
    }

    const pieces = makePieces(blocks);
    console.log(await addNames(pieces, old));
    fs.writeFileSync(piecesFile, JSON.stringify(pieces, null, 2));

    const vectors = await toVectors(pieces.map(joinPiece), 'RETRIEVAL_DOCUMENT');
    if (!vectors) {
        throw new Error('The pieces have no vectors, try again later');
    }
    fs.writeFileSync(vectorsFile, JSON.stringify(vectors));
    console.log(`${pages.length} pages became ${pieces.length} pieces`);
};

prepare();
