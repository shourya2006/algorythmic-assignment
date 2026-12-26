const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

let room = Infinity;
let box = {};
global.localStorage = {
    getItem: (key) => (key in box ? box[key] : null),
    setItem: (key, value) => {
        if (value.length > room) {
            throw new Error('full');
        }
        box[key] = value;
    },
    removeItem: (key) => {
        delete box[key];
    }
};

const load = async () => {
    const code = fs.readFileSync(path.join(__dirname, '..', 'client', 'src', 'chats.js'), 'utf-8');
    return import(`data:text/javascript,${encodeURIComponent(code)}`);
};

const talk = (text) => [
    { who: 'student', text },
    { who: 'tutor', text: 'a reply' }
];

test.beforeEach(() => {
    room = Infinity;
    box = {};
});

test('the newest chat comes first and is not saved twice', async () => {
    const { saveChat, readChats, findChat } = await load();
    saveChat('a', talk('one'));
    saveChat('b', talk('two'));
    saveChat('a', [...talk('one'), ...talk('more')]);
    assert.deepEqual(
        readChats().map((ele) => ele.id),
        ['a', 'b']
    );
    assert.equal(findChat('a').messages.length, 4);
});

test('a deleted chat is gone and the others stay', async () => {
    const { saveChat, removeChat, readChats } = await load();
    saveChat('a', talk('one'));
    saveChat('b', talk('two'));
    removeChat('b');
    assert.deepEqual(
        readChats().map((ele) => ele.id),
        ['a']
    );
    removeChat('a');
    assert.deepEqual(readChats(), []);
});

test('chats saved under the old name are kept', async () => {
    const { saveChat, readChats } = await load();
    box['chapter-tutor-chats'] = JSON.stringify([{ id: 'before', time: 1, messages: talk('one') }]);
    assert.deepEqual(
        readChats().map((ele) => ele.id),
        ['before']
    );
    assert.deepEqual(Object.keys(box), ['aitutor-chats']);
    saveChat('after', talk('two'));
    assert.deepEqual(
        readChats().map((ele) => ele.id),
        ['after', 'before']
    );
});

test('broken data does not break the page', async () => {
    const { readChats } = await load();
    box['aitutor-chats'] = '{ broken';
    assert.deepEqual(readChats(), []);
    box['aitutor-chats'] = JSON.stringify([null, { id: 'a' }, { id: 'b', messages: [{ who: 'student' }] }]);
    assert.deepEqual(readChats(), []);
});

test('when the storage is full the oldest chat makes room', async () => {
    const { saveChat, readChats } = await load();
    saveChat('old', talk('x'.repeat(300)));
    saveChat('middle', talk('one'));
    room = 420;
    assert.equal(saveChat('new', talk('two')), true);
    assert.deepEqual(
        readChats().map((ele) => ele.id),
        ['new', 'middle']
    );
});

test('when nothing can be saved the old chats are kept', async () => {
    const { saveChat, readChats } = await load();
    saveChat('a', talk('one'));
    room = 10;
    assert.equal(saveChat('b', talk('two')), false);
    assert.deepEqual(
        readChats().map((ele) => ele.id),
        ['a']
    );
});
