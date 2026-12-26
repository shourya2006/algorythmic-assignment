const { askAi } = require('./ai');
const { text, oneOf, listOf, form } = require('./form');

const MOST = 12;

const SYSTEM = `A student asks something while reading a chapter of a computer science book. Work out what the question covers in any computer science course.

Fill in the fields in this order:
- scope: "chapter" when the student wants everything that the chapter has, such as all of its algorithms, a list of its topics or a summary of it. "kind" when they ask about one kind of thing, so that several things could be named, but not everything in the chapter. "one" for everything else: one single thing, where something is, a greeting
- names: for one single thing, its name and its other names. For a whole kind of thing, the names of all well-known things of that kind, in the widest sense. Never write a thing twice. At most ${MOST}, the best known first. For a greeting, thanks, the whole chapter or a question about the book itself, give an empty list
  - long: the full name alone, without the short form
  - short: the short form that people use for it, or an empty text`;

const schema = form({ scope: oneOf('one', 'kind', 'chapter'), names: listOf(form({ long: text, short: text })) });

const toPlain = (name) =>
    name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();

const joinNames = (names) => {
    const all = names.flatMap(({ long, short }) => [toPlain(long), toPlain(short)]);
    return [...new Set(all)].filter((ele) => ele !== '');
};

const widen = async (question) => {
    const ans = await askAi({
        job: 'widen',
        system: SYSTEM,
        input: `Question of the student:\n${question}`,
        schema,
        tokens: 900,
        effort: 'low',
        patience: 1500,
        limit: 7000
    });
    if (ans.error) {
        return { scope: 'one', wide: [] };
    }
    return { scope: ans.data.scope, wide: joinNames(ans.data.names) };
};

const isKnownAs = ({ names = [] }, wide) => names.some((ele) => wide.includes(toPlain(ele)));

module.exports = { widen, joinNames, isKnownAs };
