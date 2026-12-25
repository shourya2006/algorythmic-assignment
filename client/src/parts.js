const readParts = ({ text, code, parts }) => {
    return Array.isArray(parts) ? parts : [{ text, language: '', code: code || '' }];
};

const showParts = (message) => {
    const lines = [];
    readParts(message).forEach(({ text, code }) => {
        lines.push(text, code);
    });
    return lines.filter((ele) => Boolean(ele)).join('\n');
};

export { readParts, showParts };
