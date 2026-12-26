const test = require('node:test');
const assert = require('node:assert');
const { askTutor } = require('../server/tutor');

process.env.GEMINI_KEY = 'test';

const history = [
    { who: 'student', text: 'Solve Exercise 6.13' },
    { who: 'tutor', text: 'Which children does 3 have?' }
];

const findFields = async (mode, chat) => {
    let sent = null;
    global.fetch = async (url, { body }) => {
        sent = JSON.parse(body);
        return new Response(JSON.stringify({ output_text: JSON.stringify({ kind: 'hint', reply: 'What comes next?', used: [] }) }), {
            status: 200
        });
    };
    await askTutor({ message: 'next?', meaning: 'next?', history: chat, pieces: [], scope: 'one', ...mode });
    return Object.keys(sent.response_format.schema.properties);
};

test('the first hint has no notes, a later one starts with them', async () => {
    assert.deepEqual(await findFields({ isHint: true }, []), ['kind', 'reply', 'used']);
    assert.deepEqual(await findFields({ isHint: true }, history), ['asked', 'now', 'said', 'done', 'next', 'kind', 'reply', 'used']);
});

test('the reply to a step starts with notes too', async () => {
    assert.deepEqual(await findFields({ isStep: true }, history), ['asked', 'now', 'said', 'done', 'next', 'kind', 'reply', 'used']);
});

test('the student never sees the notes', async () => {
    global.fetch = async () =>
        new Response(
            JSON.stringify({
                output_text: JSON.stringify({
                    asked: 'secret',
                    now: 'secret',
                    said: '',
                    done: '',
                    next: 'secret',
                    kind: 'hint',
                    reply: 'What comes next?',
                    used: []
                })
            }),
            { status: 200 }
        );
    const ans = await askTutor({ message: 'next?', meaning: 'next?', history, pieces: [], scope: 'one', isHint: true });
    assert.equal(JSON.stringify(ans).includes('secret'), false);
});
