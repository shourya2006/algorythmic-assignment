const fs = require('fs');
const path = require('path');
const questions = require('./questions.json');
const { answer } = require('../server/answer');
const { judge } = require('./judge');

const round = process.argv[2] || '1';
const file = path.join(__dirname, 'results', `round-${round}.json`);
const GAP = 4000;
const REST = 35000;
const TRIES = 6;

const wait = (ms) => new Promise((res) => setTimeout(res, ms));

const askPatiently = async (request) => {
    let ans = null;
    for (let i = 0; i < TRIES; i++) {
        ans = await answer(request);
        if (!ans.error) {
            return ans;
        }
        console.log(`   resting: ${ans.error}`);
        await wait(REST);
    }
    return ans;
};

const runOne = async (question) => {
    const history = [];
    const replies = [];
    let last = [];

    for (let i = 0; i < question.turns.length; i++) {
        const message = question.turns[i];
        const start = Date.now();
        const ans = await askPatiently({ message, history, last });
        if (ans.error) {
            return { ...question, replies, passed: null, problems: [`no reply: ${ans.error}`] };
        }
        const seconds = Math.round((Date.now() - start) / 100) / 10;
        replies.push({ message, ...ans, seconds });
        history.push({ who: 'student', text: message }, { who: 'tutor', text: ans.reply });
        if (ans.sources.length > 0) {
            last = ans.sources.map((ele) => ele.id);
        }
        await wait(GAP);
    }

    const problems = judge(question, replies);
    return { ...question, replies, passed: problems.length === 0, problems };
};

const run = async () => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf-8')) : [];
    const results = [];
    const left = [...questions];

    const lane = async () => {
        while (left.length > 0) {
            const question = left.shift();
            const saved = old.find((ele) => ele.id === question.id && ele.passed !== null);
            const result = saved || await runOne(question);
            results.push(result);
            results.sort((a, b) => a.id - b.id);
            fs.writeFileSync(file, JSON.stringify(results, null, 2));
            console.log(`${result.id} ${result.passed ? 'passed' : 'FAILED'} | ${result.about} | ${result.problems.join('; ')}`);
        }
    };

    await Promise.all([lane(), lane(), lane()]);
    const count = results.filter((ele) => ele.passed).length;
    console.log(`${count} of ${results.length} passed`);
};

run();
