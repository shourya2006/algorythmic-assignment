const test = require('node:test');
const assert = require('node:assert');
const { findTalked } = require('../server/answer');
const { guardStep } = require('../server/guard');

process.env.GEMINI_KEY = 'test';

const names = (history) => findTalked(history).map((ele) => ele.title);

const giveScores = (scores) => {
    const answers = {};
    Object.keys(scores).forEach((ele) => {
        answers[ele] = { noul: scores[ele], confidence: 0.9 };
    });
    global.fetch = async () => new Response(JSON.stringify({ answers }), { status: 200 });
};

const check = (scores) => {
    giveScores({ tells_more: 0, confirms_all: 0, judges_wrong: 0, gives_code: 0, ...scores });
    return guardStep('Yes, 4 is right!', 'Exercise 6.13', { told: 'What is the smallest value?', said: '4' });
};

test('the exercise of the chat is found by its name or by the page that was shown', () => {
    assert.deepEqual(names([{ who: 'student', text: 'solve exercise 6.13' }]), ['Exercise 6.13']);
    assert.deepEqual(names([{ who: 'tutor', text: 'Which nodes are its children?', used: ['exercise-6.13'] }]), ['Exercise 6.13']);
    assert.deepEqual(names([{ who: 'student', text: 'What is a root?', used: [] }]), []);
});

test('a right step may be confirmed', async () => {
    const { problem, isLeak } = await check({});
    assert.equal(problem, '');
    assert.equal(isLeak, false);
});

test('a step that tells more, confirms a bare guess or judges wrongly is stopped', async () => {
    assert.match((await check({ tells_more: 0.9 })).problem, /did not find out alone/);
    assert.match((await check({ confirms_all: 0.4 })).problem, /guess for the whole answer/);
    assert.match((await check({ judges_wrong: 0.8 })).problem, /judges the answer of the student wrongly/);
});
