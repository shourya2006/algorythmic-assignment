const KEY = 'aitutor-chats';
const OLD_KEY = 'chapter-tutor-chats';
const MOST = 50;

const isChat = (ele) => {
    return (
        Boolean(ele) &&
        typeof ele.id === 'string' &&
        Array.isArray(ele.messages) &&
        ele.messages.length > 0 &&
        ele.messages.every((one) => one && typeof one.text === 'string')
    );
};

const moveOld = () => {
    const old = localStorage.getItem(OLD_KEY);
    if (old && !localStorage.getItem(KEY)) {
        localStorage.removeItem(OLD_KEY);
        localStorage.setItem(KEY, old);
    }
};

const readChats = () => {
    try {
        moveOld();
        const saved = JSON.parse(localStorage.getItem(KEY));
        return Array.isArray(saved) ? saved.filter(isChat) : [];
    } catch (err) {
        return [];
    }
};

const writeChats = (chats) => {
    const left = chats.slice(0, MOST);
    do {
        try {
            localStorage.setItem(KEY, JSON.stringify(left));
            return true;
        } catch (err) {
            left.pop();
        }
    } while (left.length > 0);
    return false;
};

const makeId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

const findChat = (id) => readChats().find((ele) => ele.id === id);

const saveChat = (id, messages) => {
    const others = readChats().filter((ele) => ele.id !== id);
    return writeChats([{ id, time: Date.now(), messages }, ...others]);
};

const removeChat = (id) => {
    const left = readChats().filter((ele) => ele.id !== id);
    writeChats(left);
    return left;
};

export { readChats, findChat, saveChat, removeChat, makeId };
