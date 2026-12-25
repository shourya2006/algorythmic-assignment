const { askAi } = require('./ai');

const MOST = 16;

const SYSTEM = `A student asks something while reading a chapter of a computer science book. Work out what the question covers in any computer science course.

Fill in the fields in this order:
- isKind: true when the student asks about a whole kind of thing, so that several things could be named, and false when they ask about one single thing, about the book itself, or only greet
- names: for one single thing, its name and its other names. For a whole kind of thing, the names of all well-known things of that kind, in the widest sense. Write the long form and the short form of a name as two names. At most ${MOST} names, the best known first. For a greeting, thanks or a question about the book itself, give an empty list`;

const schema = {
    type: 'object',
    properties: {
        isKind: { type: 'boolean' },
        names: { type: 'array', items: { type: 'string' } }
    }
};

const toPlain = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const widen = async (question) => {
    const ans = await askAi({ job: 'widen', system: SYSTEM, input: `Question of the student:\n${question}`, schema, tokens: 900, effort: 'low', patience: 1500, limit: 4000 });
    if (ans.error) {
        return { isKind: false, wide: [] };
    }
    return { isKind: ans.data.isKind, wide: ans.data.names.slice(0, MOST).map(toPlain) };
};

const isKnownAs = ({ names = [] }, wide) => names.some((ele) => wide.includes(toPlain(ele)));

module.exports = { widen, isKnownAs };
