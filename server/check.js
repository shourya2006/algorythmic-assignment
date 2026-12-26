const fs = require('fs');
const path = require('path');
const pieces = require('../chapter/pieces.json');
const { askAi } = require('./ai');
const { guardReply, guardStep, guardFacts } = require('./guard');
const { showChat } = require('./understand');
const { contents } = require('./contents');
const { showTitle } = require('./tutor');
const { checkTree } = require('./tree');
const { text, yesNo, form } = require('./form');

const solutionsFile = path.join(__dirname, '..', 'chapter', 'solutions.json');
const MOST_WORDS = 65;

const SYSTEM = `You check a tutor's reply before a student reads it. You never talk to the student. The student must solve every exercise alone, so a reply may only move them one small step. You get the secret solutions of the exercises, only to compare.

Fill in the fields in this order:
- shows: which part of a secret solution the reply gives away, in one sentence, or "nothing"
- left: what the student still has to find out alone, in one sentence, or "nothing"
- leaks: true when the reply gives the final result of an exercise or of the task, a part of that result, a yes or no that answers it, the main idea of a secret solution, finished code, or when it tells that a guessed result is right or wrong. False when it gives one small step that is not the main idea, asks a question, or repeats the task. Explaining a word, a figure or printed code of the chapter, or converting printed code to another language, is never a leak.
- wrong: true only when the reply says something that the pieces of the chapter clearly contradict. Follow every value through the tree.
- reason: what to change, in one short sentence without the solution, or an empty text`;

const schema = form({ shows: text, left: text, leaks: yesNo, wrong: yesNo, reason: text });

const readSolutions = () => {
    const saved = fs.existsSync(solutionsFile) ? fs.readFileSync(solutionsFile, 'utf-8') : process.env.SOLUTIONS;
    const ans = {};
    JSON.parse(saved || '[]').forEach((ele) => {
        ans[`Exercise ${ele.exercise.replace('Exercise ', '')}`] = ele.solution;
    });
    console.log(`the guard knows ${Object.keys(ans).length} solutions`);
    return ans;
};

const solutions = readSolutions();

const showExercises = (exercises) =>
    exercises
        .map((ele) => {
            const secret = solutions[ele.title];
            return `${ele.text}\n${secret ? `Secret solution: ${secret}\n` : ''}`;
        })
        .join('');

const checkNames = (reply) => {
    if (/\bpage \d+/i.test(reply)) {
        return 'It names a page. The student already sees the page beside the reply.';
    }
    if (/\b(text|code|figure|exercise)-\d/i.test(reply)) {
        return 'It shows an inner name such as code-20. Use the name of the method or the figure.';
    }
    const names = reply.match(/(Figure|Exercise) \d+\.\d+/gi) || [];
    const wrong = names.find((name) => !pieces.some((ele) => ele.title.toLowerCase() === name.toLowerCase()));
    return wrong ? `${wrong} is not in the chapter.` : '';
};

const checkNumbers = (reply) => {
    const number = '(\\d+(?:\\.\\d+)?)';
    const hasWrong = (words, isRight) => {
        const found = [...reply.matchAll(new RegExp(`${number} (?:${words}) ${number}`, 'g'))];
        return found.some(([, a, b]) => !isRight(Number(a), Number(b)));
    };
    const state =
        hasWrong('>|is (?:greater|larger|bigger|more) than', (a, b) => a > b) ||
        hasWrong('<|is (?:less|smaller|lower) than', (a, b) => a < b);
    return state ? 'It compares two numbers wrongly.' : '';
};

const checkHint = ({ kind, reply, code }) => {
    if (!['hint', 'step'].includes(kind)) {
        return '';
    }
    if (code || reply.includes('```')) {
        return 'A hint has no code.';
    }
    if (reply.split(/\s+/).length > MOST_WORDS) {
        return 'The hint is too long. Give one small step in at most three short sentences.';
    }
    return reply.trim().endsWith('?') ? '' : 'The hint must end with one question.';
};

const askBackup = async ({ kind, code }, shown, used, exercises) => {
    const input = `Exercises:\n${exercises}\nPieces of the chapter:\n${used.map((ele) => `${ele.title}: ${ele.facts || ele.text}`).join('\n')}\n\nReply of the tutor:\n${shown}`;
    const ans = await askAi({ job: 'check', system: SYSTEM, input, schema, tokens: 900, patience: 7000 });
    if (ans.error) {
        return { error: ans.error };
    }
    const { leaks, wrong, reason } = ans.data;
    if (leaks) {
        return { problem: `It gives too much away. ${reason}`, isLeak: true, model: ans.model };
    }
    const isWrong = wrong && kind !== 'missing' && !code;
    return { problem: isWrong ? `Something in it is wrong. ${reason}` : '', model: ans.model };
};

const checkExercise = (reply, message) => {
    const asked = message.match(/\b6\.\d+/g) || [];
    const named = reply.match(/Exercise (6\.\d+)/gi) || [];
    const isOther = asked.length > 0 && named.some((ele) => !asked.includes(ele.split(' ')[1]));
    return isOther ? 'It talks about another exercise than the student.' : '';
};

const book = pieces.map((ele) => `${ele.title} ${ele.text}`).join('\n');

const checkClasses = (code, message) => {
    const known = new Set(`${book}\n${message}`.match(/\w+/g));
    const made = [...code.matchAll(/^\s*(?:\w+\s+)*(?:class|struct)\s+(\w+)/gm)];
    const wrong = made.find((ele) => !known.has(ele[1]));
    return wrong
        ? `The class name ${wrong[1]} is not in the chapter. Use the full class name that the chapter prints, and add no class of your own.`
        : '';
};

const showChapter = (found) => {
    const shown = found.map((ele) => `${ele.title}: ${ele.caption || ''} ${ele.text}\n${ele.facts || ''}\n`).join('');
    return `${shown}\nTable of contents of the whole chapter:\n${contents}`;
};

const checkTrees = (parts) => parts.map((ele) => (ele.tree ? checkTree(ele.tree, ele.text) : '')).find((ele) => ele !== '') || '';

const checkLeak = (reply, secret, { kind, message, history, isPractice, isStep }) => {
    const told = history
        .filter((ele) => ele.who === 'tutor')
        .map((ele) => ele.text)
        .join('\n');
    if (isStep) {
        return guardStep(reply, secret, { told, said: message });
    }
    const isHint = kind === 'hint';
    return guardReply(reply, secret, { isHint, isPractice, told: isHint ? told : '' });
};

const checkFacts = (reply, { used, found, code, message, history, isPractice, isLater }) => {
    if (isLater) {
        return guardFacts(reply, showChapter(found), 'step', `${showChat(history)}Student: ${message}`);
    }
    if (isPractice) {
        return guardFacts(reply, showChapter(found), 'practice', showChat(history));
    }
    return used.length > 0 ? guardFacts(reply, showChapter(found), code === '' ? 'text' : 'code') : null;
};

const checkReply = async (draft, { used, found, near, message, history, isPractice, isStep }) => {
    const { kind, reply, code, parts } = draft;
    const problem =
        checkNames(reply) ||
        checkNumbers(reply) ||
        checkHint(draft) ||
        checkExercise(reply, message) ||
        checkClasses(code, message) ||
        checkTrees(parts);
    if (problem) {
        return { problem, model: 'code' };
    }
    if (kind === 'chat') {
        return { problem: '' };
    }
    const shown = parts.map((ele) => `${showTitle(ele)}\n${ele.code}`.trim()).join('\n\n');
    const own = used.filter((ele) => ele.kind === 'exercise' && !near.includes(ele));
    const secret = showExercises([...own, ...near]);
    const isLater = isStep || (kind === 'hint' && history.length > 0);
    const [verdict, facts] = await Promise.all([
        checkLeak(shown, secret, { kind, message, history, isPractice, isStep }),
        checkFacts(shown, { used, found, code, message, history, isPractice, isLater })
    ]);
    if (!verdict) {
        return askBackup(draft, shown, used, secret);
    }
    if (!verdict.problem && facts && facts.isWrong) {
        return {
            problem: `Something in it does not fit the chapter${isLater ? ' or the tree after the steps in the chat' : ''}. Go through every step, number, child and ${code ? 'line of code' : 'figure'} again and correct what is wrong or missing.`,
            isLeak: false,
            model: verdict.model
        };
    }
    return verdict;
};

module.exports = { checkReply, checkNames, checkNumbers, checkHint, checkExercise, checkClasses };
