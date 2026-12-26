const test = require('node:test');
const assert = require('node:assert');
const { askAi, wait } = require('../server/ai');

const MAIN = 'gemini-3.5-flash-lite';
const SECOND = 'gemini-3.1-flash-lite';
const LAST = 'qwen/qwen3.8-27b';

const run = async (times) => {
    const asked = [];
    process.env.GEMINI_KEY = 'a';
    process.env.GROQ_KEY = 'b';
    global.fetch = async (url, { body }) => {
        const { model } = JSON.parse(body);
        asked.push(model);
        const time = times[model] || 0;
        await wait(Math.abs(time));
        if (time < 0) {
            return new Response('{}', { status: 500 });
        }
        const data = url.includes('groq') ? { choices: [{ message: { content: model } }] } : { output_text: model };
        return new Response(JSON.stringify(data), { status: 200 });
    };
    const ans = await askAi({ job: 'talk', system: 's', input: 'i', patience: 40 });
    await wait(150);
    return { ans, asked };
};

test('a quick main model answers alone', async () => {
    const { ans, asked } = await run({ [MAIN]: 5 });
    assert.equal(ans.model, MAIN);
    assert.deepEqual(asked, [MAIN]);
});

test('when the main model is slow, the second one answers and the last one is not asked', async () => {
    const { ans, asked } = await run({ [MAIN]: 120, [SECOND]: 5 });
    assert.equal(ans.model, SECOND);
    assert.deepEqual(asked, [MAIN, SECOND]);
});

test('the second model gets twice as long before the last one is asked', async () => {
    const { ans, asked } = await run({ [MAIN]: 300, [SECOND]: 60 });
    assert.equal(ans.model, SECOND);
    assert.deepEqual(asked, [MAIN, SECOND]);
});

test('the last model is asked when both are slow', async () => {
    const { ans, asked } = await run({ [MAIN]: 300, [SECOND]: 300, [LAST]: 5 });
    assert.equal(ans.model, LAST);
    assert.deepEqual(asked, [MAIN, SECOND, LAST]);
});

test('a broken model is followed by the next one at once', async () => {
    const { ans, asked } = await run({ [MAIN]: -1, [SECOND]: 5 });
    assert.equal(ans.model, SECOND);
    assert.deepEqual(asked, [MAIN, SECOND]);
});

test('a slow model that breaks later starts nothing new', async () => {
    const { ans, asked } = await run({ [MAIN]: -90, [SECOND]: 5 });
    assert.equal(ans.model, SECOND);
    assert.deepEqual(asked, [MAIN, SECOND]);
});

test('when every model breaks there is an error', async () => {
    const { ans, asked } = await run({ [MAIN]: -1, [SECOND]: -1, [LAST]: -1 });
    assert.ok(ans.error.includes(MAIN) && ans.error.includes(LAST));
    assert.equal(asked.length, 3);
});
