const DRAWING = 200;

const closeMarks = (text) => {
    let ans = text;
    ['**', '`'].forEach((mark) => {
        if (ans.split(mark).length % 2 === 0) {
            ans += mark;
        }
    });
    return ans;
};

const cutText = (text, count) => {
    if (count >= text.length || text.includes('```')) {
        return text;
    }
    const words = text.slice(0, Math.max(0, count)).replace(/\S+$/, '').trimEnd();
    return closeMarks(words.replace(/(^|\n)\s*([-*#]+|\d+\.)$/, ''));
};

const countLetters = (parts) => {
    let sum = 0;
    parts.forEach(({ title = '', text, tree, code }) => {
        sum += title.length + text.length + (tree ? DRAWING : 0) + code.length;
    });
    return sum;
};

const cutParts = (parts, count) => {
    const ans = [];
    let left = count;
    parts.forEach(({ title = '', text, tree, language, code }) => {
        if (left <= 0) {
            return;
        }
        const part = { title: cutText(title, left), language };
        left -= title.length;
        part.text = left > 0 ? cutText(text, left) : '';
        left -= text.length;
        if (tree && left > 0) {
            part.tree = tree;
            left -= DRAWING;
        }
        part.code = code.slice(0, Math.max(0, left));
        left -= code.length;
        ans.push(part);
    });
    return ans;
};

export { countLetters, cutParts };
