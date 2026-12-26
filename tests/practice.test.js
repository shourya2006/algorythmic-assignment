const test = require('node:test');
const assert = require('node:assert');
const { findStep, makeOffer, QUESTION } = require('../server/practice');
const { checkHint } = require('../server/check');

const offered = [
    { who: 'student', text: 'tell me' },
    { who: 'tutor', text: QUESTION }
];

const make = (work, does, wantsSolution = true, hadHelp = true) => ({ work, does, wantsSolution, hadHelp });

test('the first ask for the answer gets a hint, the next one a choice', () => {
    assert.equal(findStep(make('own', 'result', true, false), []), 'hint');
    assert.equal(findStep(make('own', 'result'), []), 'offer');
});

test('after the choice the student gets what they picked', () => {
    assert.equal(findStep(make('own', 'result'), offered), 'show');
    assert.equal(findStep(make('own', 'hint'), offered), 'hint');
});

test('an exercise from the book never gets a choice or an answer', () => {
    assert.equal(findStep(make('book', 'result'), []), 'hint');
    assert.equal(findStep(make('book', 'result'), offered), 'hint');
    assert.equal(findStep(make('book', 'hint', false), []), 'hint');
    assert.equal(findStep(make('none', 'result'), offered), 'hint');
    assert.equal(findStep(null, offered), 'hint');
});

test('an own answer is judged and not treated as begging', () => {
    assert.equal(findStep(make('own', 'answers'), []), 'try');
    assert.equal(findStep(make('book', 'answers'), []), 'step');
    assert.equal(findStep(make('none', 'answers', false), []), 'free');
});

test('a question about a word stays free, also in the middle of an exercise', () => {
    assert.equal(findStep(make('book', 'other', false), []), 'free');
    assert.equal(findStep(make('none', 'other', false), []), 'free');
});

test('a step is as short as a hint and ends with a question', () => {
    assert.equal(checkHint({ kind: 'step', reply: 'Yes, 4 is right! What comes next?' }), '');
    assert.notEqual(checkHint({ kind: 'step', reply: 'Yes, 4 is right!' }), '');
    assert.notEqual(checkHint({ kind: 'step', reply: 'Yes! Can you write it?', code: 'd = 0' }), '');
});

test('the choice has no answer in it', () => {
    const { kind, reply, sources } = makeOffer();
    assert.equal(kind, 'choice');
    assert.equal(reply, QUESTION);
    assert.deepEqual(sources, []);
});
