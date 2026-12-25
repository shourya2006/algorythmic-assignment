const { askAi } = require('../server/ai');

const MOST = 6;

const SYSTEM = `You get every piece of code of a book chapter about binary trees, each with its id and the text before it. Students often ask with a name that they learned somewhere else, and this book does not always use that name.

For each piece, write the names under which other books, courses and teachers know the algorithm or the idea in it: the full name, the short form and other common names. If the piece is one case of a bigger family of algorithms, write the name of the family too. Write only names that are really used and that fit what this code does. If it has no other name, give an empty list. At most ${MOST} names for each piece.`;

const schema = {
    type: 'object',
    properties: {
        pieces: {
            type: 'array',
            items: {
                type: 'object',
                properties: {
                    id: { type: 'string' },
                    names: { type: 'array', items: { type: 'string' } }
                }
            }
        }
    }
};

const showCode = ({ id, title, lead, text }) => `[${id}] ${title}\n${lead || ''}\n${text}`;

const addNames = async (pieces, old) => {
    const codes = pieces.filter((ele) => ele.kind === 'code');
    codes.forEach((ele) => {
        const same = old.find((one) => one.title === ele.title && one.text === ele.text);
        ele.names = same && same.names;
    });
    if (codes.every((ele) => ele.names)) {
        return 'the names were already there';
    }

    const ans = await askAi({ job: 'solve', system: SYSTEM, input: codes.map(showCode).join('\n\n'), schema, tokens: 3000, limit: 100000, patience: 100000 });
    if (ans.error) {
        throw new Error(`The code has no other names (${ans.error}), try again later`);
    }
    codes.forEach((ele) => {
        const found = ans.data.pieces.find((one) => one.id.replace(/[[\]]/g, '') === ele.id);
        ele.names = found ? found.names.slice(0, MOST) : [];
    });
    return `other names written by ${ans.model}`;
};

module.exports = { addNames };
