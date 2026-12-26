const test = require('node:test');
const assert = require('node:assert');
const pieces = require('../chapter/pieces.json');
const { isKnownAs, joinNames } = require('../server/widen');
const { contents, makeContents, findUsed } = require('../server/contents');

const find = (title) => pieces.find((ele) => ele.title === title);

test('every piece of code has a list of other names', () => {
    pieces.forEach((ele) => {
        assert.equal(Array.isArray(ele.names), ele.kind === 'code', ele.id);
    });
});

test('a piece is found by another name', () => {
    const piece = { names: ['Breadth-First Search', 'BFS'] };
    assert.ok(isKnownAs(piece, ['linear search', 'breadth first search']));
    assert.ok(isKnownAs(piece, ['bfs']));
    assert.ok(!isKnownAs(piece, ['search']));
    assert.ok(!isKnownAs({}, ['bfs']));
});

test('long and short names count apart and only once', () => {
    const names = [
        { long: 'Breadth-First Search', short: 'BFS' },
        { long: 'breadth first search', short: '' }
    ];
    assert.deepEqual(joinNames(names), ['breadth first search', 'bfs']);
    assert.deepEqual(joinNames([]), []);
});

test('the table of contents has every section, method, figure and exercise', () => {
    pieces.forEach((ele) => {
        assert.ok(contents.includes(ele.section), ele.section);
        if (ele.kind !== 'text') {
            assert.ok(contents.includes(ele.title), ele.title);
        }
    });
});

test('the other names stand beside the method', () => {
    const list = [{ id: 'code-1', kind: 'code', title: 'go(u)', section: '1 Start', text: 'x', names: ['walk', 'move'] }];
    assert.equal(makeContents(list), '[code-1] 1 Start\n  [code-1] go(u), also known as: walk, move\n');
});

test('a page can come from outside the search, and made-up ids are dropped', () => {
    const found = [find('find(x)'), find('findEQ(x)')];
    const used = findUsed([find('bfTraverse()').id, find('findEQ(x)').id, 'code-999'], found);
    assert.deepEqual(
        used.map((ele) => ele.title),
        ['findEQ(x)', 'bfTraverse()']
    );
});
