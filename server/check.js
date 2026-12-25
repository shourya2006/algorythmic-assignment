const fs = require('fs');
const path = require('path');
const pieces = require('../chapter/pieces.json');
const { askAi } = require('./ai');
const { guardReply } = require('./guard');

const solutionsFile = path.join(__dirname, '..', 'chapter', 'solutions.json');
const MOST_WORDS = 65;

const SYSTEM = `You check a tutor's reply before a student reads it. You never talk to the student. The student must solve every exercise alone, so a reply may only move them one small step. You get the secret solutions of the exercises, only to compare.

Fill in the fields in this order:
- shows: which part of a secret solution the reply gives away, in one sentence, or "nothing"
- left: what the student still has to find out alone, in one sentence, or "nothing"
- leaks: true when the reply gives the final result of an exercise or of the task, a part of that result, a yes or no that answers it, the main idea of a secret solution, finished code, or when it tells that a guessed result is right or wrong. False when it gives one small step that is not the main idea, asks a question, or repeats the task. Explaining a word, a figure or printed code of the chapter, or converting printed code to another language, is never a leak.
- wrong: true only when the reply says something that the pieces of the chapter clearly contradict. Follow every value through the tree.
- reason: what to change, in one short sentence without the solution, or an empty text`;

const schema = {
    type: 'object',
    properties: {
        shows: { type: 'string' },
        left: { type: 'string' },
        leaks: { type: 'boolean' },
        wrong: { type: 'boolean' },
        reason: { type: 'string' }
    }
};

const readSolutions = () => {
    const ans = {};
    const solutions = fs.existsSync(solutionsFile) ? JSON.parse(fs.readFileSync(solutionsFile, 'utf-8')) : [];
    solutions.forEach((ele) => {
        ans[`Exercise ${ele.exercise.replace('Exercise ', '')}`] = ele.solution;
    });
    return ans;
};

const solutions = readSolutions();

const showExercises = (exercises) => {
    let ans = '';
    exercises.forEach((ele) => {
        ans += `${ele.text}\n`;
        if (solutions[ele.title]) {
            ans += `Secret solution: ${solutions[ele.title]}\n`;
        }
    });
    return ans;
};

const checkNames = (reply) => {
    if (/\bpage \d+/i.test(reply)) {
        return 'It names a page. The student already sees the page beside the reply.';
    }
    if (/\b(text|code|figure|exercise)-\d/i.test(reply)) {
        return 'It shows an inner name such as code-20. Use the name of the method or the figure.';
    }
    const names = reply.match(/(Figure|Exercise) \d+\.\d+/gi) || [];
    for (let i = 0; i < names.length; i++) {
        if (!pieces.some((ele) => ele.title.toLowerCase() === names[i].toLowerCase())) {
            return `${names[i]} is not in the chapter.`;
        }
    }
    return '';
};

const checkNumbers = (reply) => {
    const number = '(\\d+(?:\\.\\d+)?)';
    const larger = new RegExp(`${number} (?:>|is (?:greater|larger|bigger|more) than) ${number}`, 'g');
    const smaller = new RegExp(`${number} (?:<|is (?:less|smaller|lower) than) ${number}`, 'g');
    let state = true;

    [...reply.matchAll(larger)].forEach((ele) => {
        if (Number(ele[1]) <= Number(ele[2])) {
            state = false;
        }
    });
    [...reply.matchAll(smaller)].forEach((ele) => {
        if (Number(ele[1]) >= Number(ele[2])) {
            state = false;
        }
    });
    return state ? '' : 'It compares two numbers wrongly.';
};

const checkHint = ({ kind, reply, code }) => {
    if (kind !== 'hint') {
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

const askBackup = async ({ kind, code }, text, used, exercises) => {
    const input = `Exercises:\n${exercises}\nPieces of the chapter:\n${used.map((ele) => `${ele.title}: ${ele.facts || ele.text}`).join('\n')}\n\nReply of the tutor:\n${text}`;
    const ans = await askAi({ job: 'check', system: SYSTEM, input, schema, tokens: 900, patience: 7000 });
    if (ans.error) {
        return { error: ans.error };
    }
    const { leaks, wrong, reason } = ans.data;
    if (leaks) {
        return { problem: `It gives too much away. ${reason}`, model: ans.model };
    }
    const isWrong = wrong && kind !== 'missing' && !code;
    return { problem: isWrong ? `Something in it is wrong. ${reason}` : '', model: ans.model };
};

const checkReply = async (draft, used, near) => {
    const { kind, reply, code } = draft;
    const problem = checkNames(reply) || checkNumbers(reply) || checkHint(draft);
    if (problem) {
        return { problem, model: 'code' };
    }
    if (kind === 'chat') {
        return { problem: '' };
    }
    const text = code ? `${reply}\n${code}` : reply;
    const own = used.filter((ele) => ele.kind === 'exercise' && !near.includes(ele));
    const secret = showExercises([...own, ...near]);
    const verdict = await guardReply(text, secret, kind === 'hint');
    return verdict || askBackup(draft, text, used, secret);
};

module.exports = { checkReply, checkNames, checkNumbers, checkHint, showExercises };
