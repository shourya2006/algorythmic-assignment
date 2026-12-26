const readParts = ({ text, code, parts }) => {
    return Array.isArray(parts) ? parts : [{ title: '', text, language: '', code: code || '' }];
};

const showParts = (message) => {
    const lines = [];
    readParts(message).forEach(({ title, text, tree, code }) => {
        lines.push(title, text, tree ? tree.words : '', code);
    });
    return lines.filter((ele) => Boolean(ele)).join('\n');
};

export { readParts, showParts };
