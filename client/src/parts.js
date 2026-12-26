const readParts = ({ text, code, parts }) => {
    return Array.isArray(parts) ? parts : [{ title: '', text, language: '', code: code || '' }];
};

const showParts = (message) => {
    const lines = [];
    readParts(message).forEach(({ title, text, code }) => {
        lines.push(title, text, code);
    });
    return lines.filter((ele) => Boolean(ele)).join('\n');
};

export { readParts, showParts };
