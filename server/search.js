const pieces = require('../chapter/pieces.json');
const vectors = require('../chapter/vectors.json');
const { splitWords } = require('./text');
const { toVectors, compare } = require('./meaning');
const { makeIndex, scoreWords } = require('./words');

const MOST = 5;
const LETTERS = 6500;
const index = makeIndex(pieces);

const makeQuestion = (message, before) => {
    const isShort = splitWords(message).length < 4;
    return isShort && before ? `${before}\n${message}` : message;
};

const scoreAll = async (question) => {
    const found = await toVectors([question], 'RETRIEVAL_QUERY');
    if (!found) {
        return { way: 'words', scores: scoreWords(question, index) };
    }
    return { way: 'meaning', scores: vectors.map((ele) => compare(ele, found[0])) };
};

const addFigures = (chosen) => {
    const ans = [...chosen];
    chosen.slice(0, 2).forEach((piece) => {
        const names = piece.text.match(/Figure \d+\.\d+/g) || [];
        names.forEach((name) => {
            const figure = pieces.find((ele) => ele.title === name);
            if (figure && !ans.includes(figure)) {
                ans.push(figure);
            }
        });
    });
    return ans;
};

const findPieces = async (message, before = '') => {
    const { way, scores } = await scoreAll(makeQuestion(message, before));
    const order = pieces.map((piece, i) => ({ piece, score: scores[i] }));
    order.sort((a, b) => b.score - a.score);

    const chosen = [];
    let letters = 0;
    for (let i = 0; i < order.length && chosen.length < MOST; i++) {
        const { piece, score } = order[i];
        if (score <= 0 || letters + piece.text.length > LETTERS) {
            continue;
        }
        chosen.push(piece);
        letters += piece.text.length;
    }

    return { way, pieces: addFigures(chosen) };
};

module.exports = { findPieces, makeQuestion };
