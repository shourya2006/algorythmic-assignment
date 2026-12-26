const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const load = async () => {
    const code = fs.readFileSync(path.join(__dirname, '..', 'client', 'src', 'live.js'), 'utf-8');
    return import(`data:text/javascript,${encodeURIComponent(code)}`);
};

const parts = [
    { title: 'Depth first', text: 'It goes **down one branch** first.\n- one\n- `two` more', language: '', code: '' },
    { title: '', text: 'The code.', language: 'python', code: 'def go(u):\n    return u' }
];

test('at the end nothing is missing', async () => {
    const { countLetters, cutParts } = await load();
    assert.deepEqual(cutParts(parts, countLetters(parts)), parts);
});

test('no half word and no open mark is ever shown', async () => {
    const { countLetters, cutParts } = await load();
    const words = new Set(`${parts[0].title} ${parts[0].text}`.replace(/\*\*|`/g, '').split(/\s+/));
    for (let i = 0; i < countLetters(parts); i++) {
        cutParts(parts, i).forEach(({ title, text }, j) => {
            assert.equal(text.split('**').length % 2, 1, text);
            assert.equal(text.split('`').length % 2, 1, text);
            assert.ok(!/(^|\n)-$/.test(text), text);
            if (j === 0) {
                `${title} ${text}`
                    .replace(/\*\*|`/g, '')
                    .split(/\s+/)
                    .filter((ele) => ele !== '')
                    .forEach((ele) => assert.ok(words.has(ele), ele));
            }
        });
    }
});

test('the answer only grows', async () => {
    const { countLetters, cutParts } = await load();
    let before = 0;
    for (let i = 0; i <= countLetters(parts); i++) {
        const now = cutParts(parts, i)
            .map((ele) => ele.title + ele.text.replace(/\*\*|`/g, '') + ele.code)
            .join('').length;
        assert.ok(now >= before, String(i));
        before = now;
    }
});
