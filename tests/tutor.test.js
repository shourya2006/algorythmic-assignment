const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { readParts, joinParts } = require('../server/tutor');

const load = async () => {
    const code = fs.readFileSync(path.join(__dirname, '..', 'client', 'src', 'parts.js'), 'utf-8');
    return import(`data:text/javascript,${encodeURIComponent(code)}`);
};

const two = [
    { text: ' The class. ', language: 'Python', code: ['```python', 'class BTNode:', '    pass', '```'] },
    { text: 'The depth.', language: 'c++', code: ['```c++', 'int depth(Node* u) {', '}', '```'] }
];

test('every piece of code stays in a part of its own', () => {
    const parts = readParts({ parts: two });
    assert.equal(parts.length, 2);
    assert.deepEqual(parts[0], { text: 'The class.', language: 'python', code: 'class BTNode:\n    pass' });
    assert.equal(parts[1].code, 'int depth(Node* u) {\n}');
    assert.equal(joinParts(parts, 'text'), 'The class.\n\nThe depth.');
});

test('empty parts are dropped and a hint has no code', () => {
    assert.deepEqual(readParts({ parts: [{ text: ' ', language: '', code: [] }] }), []);
    const parts = readParts({ reply: 'Look at the root. What do you see?' });
    assert.equal(parts.length, 1);
    assert.equal(joinParts(parts, 'code'), '');
});

test('the first line of code keeps its indentation', () => {
    const parts = readParts({ parts: [{ text: 'a', language: 'python', code: ['', '    d = 0', '    return d', ''] }] });
    assert.equal(parts[0].code, '    d = 0\n    return d');
});

test('chats that were saved before still open', async () => {
    const { readParts: readSaved, showParts } = await load();
    assert.deepEqual(readSaved({ text: 'a', code: 'd = 0' }), [{ text: 'a', language: '', code: 'd = 0' }]);
    assert.equal(showParts({ text: 'a' }), 'a');
    assert.equal(showParts({ text: 'x', parts: readParts({ parts: two }) }).split('\n')[0], 'The class.');
});
