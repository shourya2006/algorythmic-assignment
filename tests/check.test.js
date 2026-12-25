const test = require('node:test');
const assert = require('node:assert');
const { checkCode, checkNames, checkNumbers, checkHint } = require('../server/check');

test('code from the chapter is fine when it is short', () => {
    assert.equal(checkCode('Look at `u = u.parent;` first.'), '');
    assert.equal(checkCode('The test `u.left == nil` stops it.'), '');
});

test('code that is not in the chapter is stopped', () => {
    assert.notEqual(checkCode('```java\nint height2(Node u) {\n```'), '');
    assert.notEqual(checkCode('Write `max = depth + 1;` here.'), '');
});

test('long code is stopped, also when it is from the chapter', () => {
    assert.notEqual(checkCode('```\nint d = 0;\nwhile (u != r) {\nu = u.parent;\nd++;\n```'), '');
});

test('pages and made-up figures are stopped', () => {
    assert.notEqual(checkNames('See page 140.'), '');
    assert.notEqual(checkNames('See Figure 6.42.'), '');
    assert.equal(checkNames('See Figure 6.5 and Exercise 6.12.'), '');
});

test('wrong comparisons are stopped', () => {
    assert.notEqual(checkNumbers('Since 3.5 is greater than 4, go right.'), '');
    assert.notEqual(checkNumbers('Because 11 < 9 you go left.'), '');
    assert.equal(checkNumbers('Because 3.5 < 4 and 11 is larger than 9.'), '');
});

test('a hint is short and ends with a question', () => {
    assert.notEqual(checkHint({ kind: 'hint', reply: 'Look at the root.' }), '');
    assert.notEqual(checkHint({ kind: 'hint', reply: `${'word '.repeat(80)}?` }), '');
    assert.equal(checkHint({ kind: 'hint', reply: 'Look at the root. Which way do you go?' }), '');
    assert.equal(checkHint({ kind: 'answer', reply: 'A leaf has no children.' }), '');
});
