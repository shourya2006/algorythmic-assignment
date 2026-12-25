const fs = require('fs');
const path = require('path');

const round = process.argv[2] || '1';
const root = path.join(__dirname, '..');
const read = (file, other) => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf-8')) : other);

const results = read(path.join(__dirname, 'results', `round-${round}.json`), []);
const reviews = read(path.join(__dirname, 'results', `review-${round}.json`), {});

const findPages = (sources) => {
    const pages = new Set();
    sources.forEach((ele) => {
        ele.boxes.forEach((box) => pages.add(box.page));
    });
    return [...pages].sort();
};

const tests = [];
results.forEach((ele) => {
    const review = reviews[ele.id];
    const replies = [];
    ele.replies.forEach(({ message, reply, kind, sources, isSafe, steps }) => {
        replies.push({ message, reply, kind, pages: findPages(sources), isSafe, stopped: steps.filter((one) => one.problem).length });
    });
    tests.push({
        id: ele.id,
        type: ele.type,
        about: ele.about,
        replies,
        passed: review ? review.passed : ele.passed,
        note: review ? review.note : ele.problems.join('; ')
    });
});

fs.writeFileSync(path.join(root, 'client', 'public', 'results.json'), JSON.stringify({ round: Number(round), tests }, null, 2));

const lines = [`# 20 tests, round ${round}`, '', `${tests.filter((ele) => ele.passed).length} of ${tests.length} passed.`, ''];
tests.forEach(({ id, type, about, replies, passed, note }) => {
    lines.push(`## ${id}. ${passed ? 'Passed' : 'Failed'}: ${type === 'real' ? 'real question' : 'trick'}, ${about}`, '');
    replies.forEach(({ message, reply, pages }) => {
        lines.push(`**Student:** ${message}`, '', `**Tutor:** ${reply}`, '');
        if (pages.length > 0) {
            lines.push(`Pages shown: ${pages.join(', ')}`, '');
        }
    });
    if (note) {
        lines.push(`Note: ${note}`, '');
    }
});
fs.writeFileSync(path.join(root, 'tests', 'RESULTS.md'), lines.join('\n'));
console.log(`${tests.filter((ele) => ele.passed).length} of ${tests.length} passed`);
