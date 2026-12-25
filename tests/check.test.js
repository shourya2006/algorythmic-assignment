const test = require('node:test');
const assert = require('node:assert');
const { checkNames, checkNumbers, checkHint, checkExercise, checkClasses } = require('../server/check');

test('a hint never has code', () => {
    assert.notEqual(checkHint({ kind: 'hint', reply: 'Try this. Does it work?', code: 'd = 0' }), '');
});

test('pages and made-up figures are stopped', () => {
    assert.notEqual(checkNames('See page 140.'), '');
    assert.notEqual(checkNames('See Figure 6.42.'), '');
    assert.notEqual(checkNames('Look at code-20.'), '');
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

test('a hint about another exercise is stopped', () => {
    assert.notEqual(checkExercise('Look at Exercise 6.4 first.', 'Solve Exercise 6.7'), '');
    assert.equal(checkExercise('Look at Exercise 6.7 first.', 'Solve Exercise 6.7'), '');
    assert.equal(checkExercise('Exercise 6.12 is close to that.', 'What is a leaf?'), '');
});

test('a class with a made-up name is stopped', () => {
    assert.notEqual(checkClasses('class BT:\n    pass', 'Give me this in python'), '');
    assert.notEqual(checkClasses('public class Helper {\n}', 'Give me this in java'), '');
    assert.equal(checkClasses('class BTNode:\n    pass', 'Give me this in python'), '');
    assert.equal(checkClasses('template <class T>\nstruct BTNode {\n};', 'now in c ++'), '');
    assert.equal(checkClasses('class TreeNode:\n    pass', 'Call it TreeNode please'), '');
    assert.equal(checkClasses('def depth(u):\n    return 0', 'depth in python'), '');
});
