const test = require('node:test');
const assert = require('node:assert');

delete process.env.GEMINI_KEY;
delete process.env.GROQ_KEY;
const { understand } = require('../server/understand');
const { findPieces } = require('../server/search');

const history = [
    { who: 'student', text: 'What is the first step of Exercise 6.6?' },
    { who: 'tutor', text: 'Look at how the size of a tree is counted.' }
];

test('the first message is used as it is', async () => {
    assert.equal(await understand('What is a leaf?', []), 'What is a leaf?');
});

test('without an AI the topic of the chat is kept', async () => {
    const meaning = await understand('Ok, and the next step?', history);
    assert.ok(meaning.includes('Exercise 6.6'));
    const { pieces } = await findPieces(meaning);
    assert.ok(pieces.some((ele) => ele.title === 'Exercise 6.6'));
});
