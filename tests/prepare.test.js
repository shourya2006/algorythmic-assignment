const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const pieces = require('../chapter/pieces.json');

const find = (title) => pieces.find((ele) => ele.title === title);

const count = (kind) => pieces.filter((ele) => ele.kind === kind).length;

test('every diagram and exercise is there', () => {
    assert.equal(count('diagram'), 10);
    assert.equal(count('exercise'), 19);
    assert.equal(count('code'), 16);
    for (let i = 1; i <= 19; i++) {
        assert.ok(find(`Exercise 6.${i}`), `6.${i}`);
    }
});

test('code keeps its lines and its indentation', () => {
    const code = find('findEQ(x)').text.split('\n');
    assert.equal(code[2], '  while (u != nil) {');
    assert.equal(code[5], '      u = u.left;');
    assert.equal(code.length, 13);
});

test('code that goes over two pages stays one piece', () => {
    const piece = find('depth(u)');
    assert.deepEqual(
        piece.boxes.map((ele) => ele.page),
        [135, 136]
    );
    assert.ok(piece.text.endsWith('  return d;\n}'));
});

test('a figure between two halves of the code does not cut it', () => {
    const { text } = find('splice(u)');
    let open = 0;
    [...text].forEach((ele) => {
        if (ele === '{') open += 1;
        if (ele === '}') open -= 1;
    });
    assert.equal(open, 0);
});

test('hidden characters are read correctly', () => {
    assert.ok(find('Exercise 6.1').text.includes('having n ≥ 1 nodes has n - 1 edges'));
    assert.ok(find('Exercise 6.11').text.includes('2(n - 1) bits'));
    pieces.forEach((ele) => {
        assert.ok(!/[\u0000↵]/.test(ele.text), ele.id);
        assert.ok(ele.text.length > 0, ele.id);
    });
    assert.ok(find('Exercise 6.14').text.includes('O(n′ + h)'));
    assert.ok(pieces.some((ele) => ele.text.includes('u ≠ r')));
    assert.ok(pieces.some((ele) => ele.text.includes('difficult')));
});

test('every piece says where it stands on its page', () => {
    pieces.forEach((ele) => {
        assert.ok(ele.boxes.length > 0, ele.id);
        ele.boxes.forEach(({ page, top, bottom }) => {
            assert.ok(page >= 133 && page <= 151, ele.id);
            assert.ok(top < bottom && top >= 0 && bottom <= 100, ele.id);
        });
    });
});

test('the links in a drawing are read from its lines', () => {
    const { facts } = find('Figure 6.7');
    assert.ok(facts.includes('green line: 7 to 11 to 9 to 8'));
    assert.ok(facts.includes('8 has right child 8.5'));
});

test('neighbouring numbers are not joined', () => {
    const { facts } = find('Figure 6.9');
    assert.ok(!facts.includes('139'));
    assert.ok(facts.includes('13 has left child 12 and right child 14'));
});

test('every figure has an image and an explanation', () => {
    pieces.forEach((ele) => {
        if (ele.kind === 'diagram') {
            assert.ok(fs.existsSync(path.join(__dirname, '..', 'client', 'public', ele.image)), ele.id);
            assert.ok(ele.text.length > 100, ele.id);
        }
    });
});
