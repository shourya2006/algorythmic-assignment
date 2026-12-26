const pieces = require('../chapter/pieces.json');
const vectors = require('../chapter/vectors.json');
const { toVectors, compare } = require('./meaning');
const { makeIndex, scoreWords } = require('./words');
const { widen, isKnownAs } = require('./widen');

const MOST = 8;
const LETTERS = 9000;
const MOST_EXERCISES = 4;
const index = makeIndex(pieces);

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

const isNamed = (question, { kind, title }) => {
    if (kind === 'text') {
        return false;
    }
    const start = question.toLowerCase().indexOf(title.toLowerCase());
    return start >= 0 && !/\d/.test(question[start + title.length] || '');
};

const findPieces = async (question) => {
    const [{ way, scores }, { scope, wide }] = await Promise.all([scoreAll(question), widen(question)]);
    const order = pieces.map((piece, i) => ({ piece, score: scores[i] }));
    order.forEach((ele) => {
        ele.isNamed = isNamed(question, ele.piece);
    });
    order.sort((a, b) => Number(b.isNamed) - Number(a.isNamed) || b.score - a.score);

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

    const exercises = order.filter((ele) => ele.piece.kind === 'exercise').slice(0, MOST_EXERCISES).map((ele) => ele.piece);
    if (scope === 'chapter') {
        return { way, scope, pieces: pieces.filter((ele) => ele.kind !== 'exercise'), known: [], exercises };
    }
    const known = scope === 'kind' ? pieces.filter((ele) => isKnownAs(ele, wide)) : [];
    return { way, scope, pieces: [...new Set([...addFigures(chosen), ...known])], known, exercises };
};

module.exports = { findPieces };
