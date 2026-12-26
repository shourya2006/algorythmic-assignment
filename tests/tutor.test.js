const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { readParts, joinParts, joinTexts } = require('../server/tutor');

const load = async () => {
    const code = fs.readFileSync(path.join(__dirname, '..', 'client', 'src', 'parts.js'), 'utf-8');
    return import(`data:text/javascript,${encodeURIComponent(code)}`);
};

const two = [
    { title: 'BTNode', text: ' The class. ', language: 'Python', code: ['```python', 'class BTNode:', '    pass', '```'] },
    { title: '', text: 'The depth.', language: 'c++', code: ['```c++', 'int depth(Node* u) {', '}', '```'] }
];

test('every piece of code stays in a part of its own', () => {
    const parts = readParts({ parts: two });
    assert.equal(parts.length, 2);
    assert.deepEqual(parts[0], { title: 'BTNode', text: 'The class.', tree: null, language: 'python', code: 'class BTNode:\n    pass' });
    assert.equal(parts[1].code, 'int depth(Node* u) {\n}');
    assert.equal(joinParts(parts, 'text'), 'The class.\n\nThe depth.');
});

test('every idea keeps its title above its text', () => {
    const parts = readParts({ parts: two });
    assert.equal(joinTexts(parts), '**BTNode**\nThe class.\n\nThe depth.');
});

test('an answer about one thing has no title', () => {
    assert.equal(readParts({ parts: [two[0]] })[0].title, '');
});

test('empty parts are dropped and a hint has no code', () => {
    assert.deepEqual(readParts({ parts: [{ title: '', text: ' ', language: '', code: [] }] }), []);
    const parts = readParts({ reply: 'Look at the root. What do you see?' });
    assert.equal(parts.length, 1);
    assert.equal(joinParts(parts, 'code'), '');
});

test('the first line of code keeps its indentation', () => {
    const parts = readParts({ parts: [{ title: '', text: 'a', language: 'python', code: ['', '    d = 0', '    return d', ''] }] });
    assert.equal(parts[0].code, '    d = 0\n    return d');
});

test('chats that were saved before still open', async () => {
    const { readParts: readSaved, showParts } = await load();
    assert.deepEqual(readSaved({ text: 'a', code: 'd = 0' }), [{ title: '', text: 'a', language: '', code: 'd = 0' }]);
    assert.equal(showParts({ text: 'a' }), 'a');
    assert.equal(showParts({ text: 'x', parts: readParts({ parts: two }) }).split('\n')[0], 'BTNode');
});
