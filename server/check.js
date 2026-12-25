const fs = require('fs');
const path = require('path');
const pieces = require('../chapter/pieces.json');
const { askAi } = require('./ai');

const solutionsFile = path.join(__dirname, '..', 'chapter', 'solutions.json');
const MOST_LINES = 3;

const MOST_WORDS = 65;

const SYSTEM = `You check a tutor's reply before a student reads it. You never talk to the student. The student must solve every exercise alone, so a reply may only move them one small step. You get the secret solutions of the exercises, only to compare.

Fill in the fields in this order:
- shows: which part of a secret solution the reply gives away, in one sentence, or "nothing"
- left: what the student still has to find out alone, in one sentence, or "nothing"
- leaks: true when the reply gives the final result of an exercise or of the task, a part of that result, a yes or no that answers it, the main idea of a secret solution, finished code, or when it tells that a guessed result is right or wrong. False when it gives one small step that is not the main idea, asks a question, or repeats the task. Explaining a word, a figure or printed code of the chapter, also with its result, is never a leak.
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

const squeeze = (text) => text.replace(/\s+/g, '');

const allCode = pieces.filter((ele) => ele.kind === 'code').map((ele) => squeeze(ele.text)).join('\n');

const readExercises = () => {
    const solutions = fs.existsSync(solutionsFile) ? JSON.parse(fs.readFileSync(solutionsFile, 'utf-8')) : [];
    const lines = [];
    pieces.forEach((ele) => {
        if (ele.kind !== 'exercise') {
            return;
        }
        const number = ele.title.replace('Exercise ', '');
        const found = solutions.find((one) => one.exercise.replace('Exercise ', '') === number);
        lines.push(found ? `${ele.text}\nSecret solution: ${found.solution}` : ele.text);
    });
    return lines.join('\n');
};

const exercises = readExercises();

const findCode = (reply) => {
    const lines = [];
    const blocks = reply.match(/```[\s\S]*?```/g) || [];
    blocks.forEach((ele) => {
        ele.replace(/```\w*/g, '').split('\n').forEach((line) => {
            if (line.trim() !== '') {
                lines.push(line);
            }
        });
    });

    const rest = reply.replace(/```[\s\S]*?```/g, '');
    const short = rest.match(/`[^`]+`/g) || [];
    short.forEach((ele) => {
        const text = ele.replaceAll('`', '');
        if (/[;{}]|[^=!<>]=[^=]/.test(text)) {
            lines.push(text);
        }
    });

    return lines;
};

const checkCode = (reply) => {
    const lines = findCode(reply);
    if (lines.length > MOST_LINES) {
        return 'It shows too much code.';
    }
    for (let i = 0; i < lines.length; i++) {
        if (!allCode.includes(squeeze(lines[i]))) {
            return 'It shows code that is not in the chapter.';
        }
    }
    return '';
};

const checkNames = (reply) => {
    if (/\bpage \d+/i.test(reply)) {
        return 'It names a page. The student already sees the page beside the reply.';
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

const checkHint = ({ kind, reply }) => {
    if (kind !== 'hint') {
        return '';
    }
    if (reply.split(/\s+/).length > MOST_WORDS) {
        return 'The hint is too long. Give one small step in at most three short sentences.';
    }
    return reply.trim().endsWith('?') ? '' : 'The hint must end with one question.';
};

const checkMeaning = async ({ kind, reply, task }, used) => {
    const input = `Task the student works on:\n${task || 'none'}\n\nPieces of the chapter:\n${used.map((ele) => `${ele.title}: ${ele.facts || ele.text}`).join('\n')}\n\nReply of the tutor:\n${reply}`;
    const ans = await askAi({ job: 'check', system: `${SYSTEM}\n\nExercises:\n${exercises}`, input, schema, tokens: 900, patience: 7000 });
    if (ans.error) {
        return { error: ans.error };
    }
    const { leaks, wrong, reason } = ans.data;
    if (leaks) {
        return { problem: `It gives too much away. ${reason}`, model: ans.model };
    }
    if (wrong && kind !== 'missing') {
        return { problem: `Something in it is wrong. ${reason}`, model: ans.model };
    }
    return { problem: '', model: ans.model };
};

const checkReply = async (draft, used) => {
    const { reply } = draft;
    const problem = checkCode(reply) || checkNames(reply) || checkNumbers(reply) || checkHint(draft);
    if (problem) {
        return { problem, by: 'code' };
    }
    if (draft.kind === 'chat') {
        return { problem: '' };
    }
    return checkMeaning(draft, used);
};

module.exports = { checkReply, checkCode, checkNames, checkNumbers, checkHint, SYSTEM, schema, exercises };
