const test = require('node:test');
const assert = require('node:assert');
const { readTree, checkTree } = require('../server/tree');

const make = (rows, isSearchTree = true) =>
    readTree({
        isSearchTree,
        nodes: rows.map(([id, label, parent, side]) => ({ id, label, parent, side }))
    });

const good = [
    ['a', '10', '', 'none'],
    ['b', '5', 'a', 'left'],
    ['c', '15', 'a', 'right'],
    ['d', '?', 'b', 'right']
];

test('a right tree with a gap is fine and can be read as words', () => {
    const tree = make(good);
    assert.equal(checkTree(tree, 'Is it 3, 7 or 12?'), '');
    assert.equal(tree.words, 'Drawn tree: 10 is at the top; 10 has left child 5 and right child 15; 5 has right child ?.');
});

test('exactly one of the numbers to choose from fits', () => {
    const tree = make(good);
    assert.equal(checkTree(tree, 'Choose between 3, 7 and 12.'), '');
    assert.notEqual(checkTree(tree, 'Choose between 6, 7 and 12.'), '');
    assert.notEqual(checkTree(tree, 'Which number is missing?'), '');
    assert.notEqual(
        checkTree(
            make(
                [
                    ['a', '5', '', 'none'],
                    ['b', '3', 'a', 'left'],
                    ['c', '?', 'a', 'right']
                ],
                false
            ),
            'Is it 2, 7 or 12?'
        ),
        ''
    );
});

test('numbers in the wrong place are stopped', () => {
    assert.notEqual(
        checkTree(
            make([
                ['a', '10', '', 'none'],
                ['b', '12', 'a', 'left']
            ])
        ),
        ''
    );
    assert.equal(
        checkTree(
            make(
                [
                    ['a', 'F', '', 'none'],
                    ['b', 'Z', 'a', 'left']
                ],
                false
            )
        ),
        ''
    );
});

test('a gap needs room for a whole number', () => {
    assert.notEqual(
        checkTree(
            make([
                ['a', '6', '', 'none'],
                ['b', '5', 'a', 'left'],
                ['c', '?', 'b', 'right']
            ]),
            'Is it 5.5, 1 or 9?'
        ),
        ''
    );
    assert.equal(
        checkTree(
            make([
                ['a', '7', '', 'none'],
                ['b', '5', 'a', 'left'],
                ['c', '?', 'b', 'right']
            ]),
            'Is it 6, 1 or 9?'
        ),
        ''
    );
});

test('a tree that does not hold together is stopped', () => {
    assert.notEqual(checkTree(make([...good, ['e', '7', 'b', 'right']])), '');
    assert.notEqual(checkTree(make([...good, ['e', '20', 'x', 'right']])), '');
    assert.notEqual(
        checkTree(
            make([
                ['a', '1', 'b', 'left'],
                ['b', '2', 'a', 'left']
            ])
        ),
        ''
    );
    assert.notEqual(checkTree(make([...good, ['d', '20', 'c', 'right']])), '');
});

test('a figure of the book is not drawn again', () => {
    const rows = [
        ['a', '7', '', 'none'],
        ['b', '3', 'a', 'left'],
        ['c', '11', 'a', 'right'],
        ['d', '1', 'b', 'left'],
        ['e', '5', 'b', 'right']
    ];
    assert.equal(make(rows), null);
    assert.notEqual(make([...rows.slice(0, 4), ['e', '?', 'b', 'right']]), null);
});

test('no nodes means no drawing', () => {
    assert.equal(readTree({ isSearchTree: false, nodes: [] }), null);
    assert.equal(readTree(undefined), null);
});
