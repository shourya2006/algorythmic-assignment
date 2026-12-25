const questions = require('./search-questions.json');
const { findPieces } = require('../server/search');

const check = async () => {
    let count = 0;
    for (let i = 0; i < questions.length; i++) {
        const { ask, pages } = questions[i];
        const { way, pieces } = await findPieces(ask);
        const place = pieces.findIndex((ele) => ele.boxes.some((box) => pages.includes(box.page)));
        if (place >= 0 && place < 3) {
            count += 1;
        }
        console.log(place < 0 ? 'not found' : `place ${place + 1}`, `| ${way} | ${ask}`);
    }
    console.log(`A right page is in the first 3 for ${count} of ${questions.length} questions`);
};

check();
