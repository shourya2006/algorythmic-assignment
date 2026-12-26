const readParts = ({ text, code, parts }) => {
    return Array.isArray(parts) ? parts : [{ title: '', text, language: '', code: code || '' }];
};

const showParts = (message) =>
    readParts(message)
        .flatMap(({ title, text, tree, code }) => [title, text, tree && tree.words, code])
        .filter(Boolean)
        .join('\n');

export { readParts, showParts };
