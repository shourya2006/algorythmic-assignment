const test = require('node:test');
const assert = require('node:assert');

delete process.env.GEMINI_KEY;
delete process.env.GROQ_KEY;
const app = require('../server/app');
const { listen, findEnding } = require('../server/voice');

const send = async (type, body) => {
    const server = app.listen(0);
    const { port } = server.address();
    const res = await fetch(`http://127.0.0.1:${port}/api/voice`, { method: 'POST', headers: { 'content-type': type }, body });
    const data = await res.json();
    server.close();
    return { status: res.status, data };
};

test('recordings of all browsers are known', () => {
    assert.equal(findEnding('audio/webm;codecs=opus'), 'webm');
    assert.equal(findEnding('audio/mp4'), 'm4a');
    assert.equal(findEnding('text/plain'), null);
});

test('something that is not a recording is turned away', async () => {
    assert.equal((await send('text/plain', 'hello')).status, 400);
    assert.equal((await send('audio/unknown', 'hello')).status, 400);
    assert.equal((await send('audio/webm', '')).status, 400);
});

test('without any service the student is told to type', async () => {
    const { status, data } = await send('audio/webm', 'sound');
    assert.equal(status, 503);
    assert.ok(data.message.includes('type your question'));
});

test('the second service takes over when the first one fails', async () => {
    const old = global.fetch;
    process.env.GROQ_KEY = 'a';
    process.env.GEMINI_KEY = 'b';
    global.fetch = async (url) => {
        if (url.includes('groq')) {
            return { ok: false, status: 429 };
        }
        return { ok: true, json: async () => ({ output_text: ' What is a leaf? ' }) };
    };
    const ans = await listen(Buffer.from('sound'), 'audio/webm');
    global.fetch = old;
    delete process.env.GROQ_KEY;
    delete process.env.GEMINI_KEY;
    assert.deepEqual(ans, { text: 'What is a leaf?', by: 'gemini' });
});
