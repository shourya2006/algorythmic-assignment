const test = require('node:test');
const assert = require('node:assert');

delete process.env.GEMINI_KEY;
delete process.env.GROQ_KEY;
const app = require('../server/app');
const { isAllowed } = require('../server/limit');

const send = async (body) => {
    const server = app.listen(0);
    const { port } = server.address();
    const res = await fetch(`http://127.0.0.1:${port}/api/ask`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body
    });
    const data = await res.json();
    server.close();
    return { status: res.status, data };
};

test('an empty message is turned away', async () => {
    const { status, data } = await send(JSON.stringify({ message: '   ' }));
    assert.equal(status, 400);
    assert.equal(data.message, 'Write a question first.');
});

test('a very long or broken message is turned away', async () => {
    assert.equal((await send(JSON.stringify({ message: 'a'.repeat(1001) }))).status, 400);
    assert.equal((await send('{ not json')).status, 400);
});

test('without an AI the student gets a kind message and no reply', async () => {
    const { status, data } = await send(JSON.stringify({ message: 'What is a leaf?' }));
    assert.equal(status, 503);
    assert.equal(data.reply, undefined);
});

test('a strange quote does not break the question', async () => {
    const { status } = await send(JSON.stringify({ message: 'What is a leaf?', quote: { text: 42, page: 'x' } }));
    assert.equal(status, 503);
    assert.equal((await send(JSON.stringify({ message: '', quote: { text: 'A node', page: 133 } }))).status, 400);
});

test('one person cannot use up the limit', () => {
    for (let i = 0; i < 6; i++) {
        assert.ok(isAllowed('someone', 1000 + i));
    }
    assert.ok(!isAllowed('someone', 2000));
    assert.ok(isAllowed('someone else', 2000));
    assert.ok(isAllowed('someone', 70000));
});
