const test = require('node:test');
const assert = require('node:assert');
const { findStep, makeOffer, QUESTION } = require('../server/practice');

const offered = [
    { who: 'student', text: 'tell me' },
    { who: 'tutor', text: QUESTION }
];

test('the first ask for the answer gets a hint, the next one a choice', () => {
    assert.equal(findStep({ practice: 'answer', hadHelp: false, wantsSolution: true }, []), 'hint');
    assert.equal(findStep({ practice: 'answer', hadHelp: true, wantsSolution: true }, []), 'offer');
});

test('after the choice the student gets what they picked', () => {
    assert.equal(findStep({ practice: 'answer', hadHelp: true, wantsSolution: true }, offered), 'show');
    assert.equal(findStep({ practice: 'hint', hadHelp: true, wantsSolution: true }, offered), 'hint');
});

test('an exercise from the book never gets a choice or an answer', () => {
    assert.equal(findStep({ practice: 'none', hadHelp: true, wantsSolution: true }, []), 'hint');
    assert.equal(findStep({ practice: 'none', hadHelp: true, wantsSolution: true }, offered), 'hint');
    assert.equal(findStep(null, offered), 'hint');
});

test('an own try is not treated as begging', () => {
    assert.equal(findStep({ practice: 'try', hadHelp: true, wantsSolution: true }, []), 'try');
    assert.equal(findStep({ practice: 'none', hadHelp: false, wantsSolution: false }, []), 'free');
});

test('the choice has no answer in it', () => {
    const { kind, reply, sources } = makeOffer();
    assert.equal(kind, 'choice');
    assert.equal(reply, QUESTION);
    assert.deepEqual(sources, []);
});
