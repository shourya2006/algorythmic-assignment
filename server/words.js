const { splitWords } = require('./text');
const { joinPiece } = require('./meaning');

const REPEAT = 1.4;
const LENGTH = 0.6;

const makeIndex = (pieces) => {
    const docs = pieces.map((ele) => splitWords(`${ele.title} ${joinPiece(ele)}`));
    const found = {};
    let total = 0;

    docs.forEach((doc) => {
        total += doc.length;
        new Set(doc).forEach((word) => {
            found[word] = (found[word] || 0) + 1;
        });
    });

    return { docs, found, average: total / docs.length };
};

const scoreWords = (question, { docs, found, average }) => {
    const words = new Set(splitWords(question));

    return docs.map((doc) => {
        let score = 0;
        words.forEach((word) => {
            const count = doc.filter((ele) => ele === word).length;
            if (count === 0) {
                return;
            }
            const worth = Math.log(1 + (docs.length - found[word] + 0.5) / (found[word] + 0.5));
            const size = 1 - LENGTH + (LENGTH * doc.length) / average;
            score += (worth * count * (REPEAT + 1)) / (count + REPEAT * size);
        });
        return score;
    });
};

module.exports = { makeIndex, scoreWords };
