const test = require('node:test');
const assert = require('node:assert');

delete process.env.GEMINI_KEY;
const pieces = require('../chapter/pieces.json');
const vectors = require('../chapter/vectors.json');
const { splitWords } = require('../server/text');
const { findPieces, makeQuestion } = require('../server/search');

test('every piece has its numbers', () => {
    assert.equal(vectors.length, pieces.length);
    vectors.forEach((ele) => assert.equal(ele.length, 768));
});

test('words are cut to the same form', () => {
    assert.deepEqual(splitWords('deleting deleted'), splitWords('delete delete'));
    assert.deepEqual(splitWords('findLast'), ['findlast', 'find', 'last']);
});

test('without the transformer the words are used', async () => {
    const { way, pieces: found } = await findPieces('what does splice(u) do');
    assert.equal(way, 'words');
    assert.equal(found[0].title, 'splice(u)');
});

test('an exercise brings its figure with it', async () => {
    const { pieces: found } = await findPieces('exercise 6.13 remove the values 3 and then 5');
    assert.equal(found[0].title, 'Exercise 6.13');
    assert.ok(found.some((ele) => ele.title === 'Figure 6.5'));
});

test('a short message uses the one before it', () => {
    assert.equal(makeQuestion('why?', 'what is a leaf'), 'what is a leaf\nwhy?');
    assert.equal(makeQuestion('how is a node with two children removed', 'what is a leaf'), 'how is a node with two children removed');
});
