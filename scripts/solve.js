const fs = require('fs');
const path = require('path');
const pieces = require('../chapter/pieces.json');
const { askAi } = require('../server/ai');

const file = path.join(__dirname, '..', 'chapter', 'solutions.json');

const SYSTEM = `You solve the exercises of a book chapter about binary trees. Your solutions are only used to notice when a tutor gives one away. Solve each exercise carefully, following every value through the trees. Write each solution in at most 45 words: the final result first, then the main idea. For code, describe the method in words.`;

const schema = {
    type: 'object',
    properties: {
        solutions: {
            type: 'array',
            items: {
                type: 'object',
                properties: { exercise: { type: 'string' }, solution: { type: 'string' } }
            }
        }
    }
};

const showPiece = ({ title, facts, text }) => `${title}\n${facts || text}`;

const solve = async () => {
    const input = pieces.map(showPiece).join('\n\n');
    const ans = await askAi({ job: 'solve', system: SYSTEM, input, schema, tokens: 6000, limit: 100000, patience: 100000 });
    if (ans.error) {
        throw new Error(`The exercises were not solved (${ans.error})`);
    }
    const { solutions } = ans.data;
    fs.writeFileSync(file, JSON.stringify(solutions, null, 2));
    console.log(`${solutions.length} exercises solved by ${ans.model}`);
};

solve();
