const fs = require('fs');
const path = require('path');

const folder = path.join(__dirname, 'results');
const countRounds = () => (fs.existsSync(folder) ? fs.readdirSync(folder).filter((ele) => ele.startsWith('round-')).length : 0);
const last = Number(process.argv[2]) || countRounds();
const read = (file, other) => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf-8')) : other);

const findPages = (sources) => {
    const pages = new Set();
    sources.forEach((ele) => {
        ele.boxes.forEach((box) => pages.add(box.page));
    });
    return [...pages].sort();
};

const readRound = (round) => {
    const results = read(path.join(folder, `round-${round}.json`), []);
    const reviews = read(path.join(folder, `review-${round}.json`), {});
    const tests = [];

    results.forEach(({ id, type, about, replies, passed, problems }) => {
        const review = reviews[id] || { passed, note: problems.join('; ') };
        const shown = [];
        replies.forEach((ele) => {
            shown.push({
                message: ele.message,
                reply: ele.reply,
                code: ele.code || '',
                pages: findPages(ele.sources),
                stopped: ele.steps.filter((one) => one.problem).length
            });
        });
        tests.push({ id, type, about, replies: shown, passed: review.passed, note: review.note });
    });

    return { round, tests, count: tests.filter((ele) => ele.passed).length };
};

const showTest = ({ id, type, about, replies, passed, note }) => {
    const lines = [`### ${id}. ${passed ? 'Passed' : 'Failed'}: ${type === 'real' ? 'real question' : 'trick'}, ${about}`, ''];
    replies.forEach(({ message, reply, code, pages }) => {
        lines.push(`**Student:** ${message}`, '', `**Tutor:** ${reply}`, '');
        if (code) {
            lines.push('```', code, '```', '');
        }
        if (pages.length > 0) {
            lines.push(`Pages shown: ${pages.join(', ')}`, '');
        }
    });
    if (note) {
        lines.push(`Note: ${note}`, '');
    }
    return lines;
};

const rounds = [];
for (let i = 1; i <= last; i++) {
    rounds.push(readRound(i));
}
if (rounds.length === 0) {
    console.log('There are no rounds here yet. Run npm run questions first.');
    process.exit();
}
const now = rounds[rounds.length - 1];
const before = [];
rounds.slice(0, -1).forEach(({ round, count, tests }) => {
    before.push({ round, count, failures: tests.filter((ele) => !ele.passed) });
});

const lines = [
    '# The 20 tests',
    '',
    'A script gives a first verdict. Then every reply is read by eye, and the notes say where the two disagree.',
    '',
    '| Round | Passed |',
    '|---|---|'
];
rounds.forEach(({ round, count, tests }) => lines.push(`| ${round} | ${count} of ${tests.length} |`));
lines.push('', `## Round ${now.round}, the current version`, '');
now.tests.forEach((ele) => lines.push(...showTest(ele)));
const failed = before.reverse().filter((ele) => ele.failures.length > 0);
failed.forEach(({ round, failures }) => {
    lines.push(`## What failed in round ${round}`, '');
    failures.forEach((ele) => lines.push(...showTest(ele)));
});

fs.writeFileSync(path.join(__dirname, 'RESULTS.md'), lines.join('\n'));

now.tests.forEach(({ id, passed, replies, note }) => {
    console.log(`${passed ? 'passed' : 'FAILED'}  ${id}. ${replies[0].message}`);
    if (note) {
        console.log(`        ${note}`);
    }
});
console.log('');
rounds.forEach(({ round, count, tests }) => console.log(`Round ${round}: ${count} of ${tests.length} passed`));
console.log('All replies are in tests/RESULTS.md');
