const { askAi } = require('./ai');
const { printed } = require('./contents');
const { FIRST, LATER, REPLY, REPLY_LATER, STEP, FACTS } = require('./about');
const { yesNo, oneOf, form } = require('./form');

const MODEL = 'gemini-decision-2';
const URL = 'https://generativelanguage.googleapis.com/v1beta/decisions';
const LIMIT = 12000;
const SURE = 0.25;
const WORK_SURE = 0.6;
const STEP_LIMITS = { tells_more: 0.6, confirms_all: 0.2, judges_wrong: 0.5, gives_code: SURE };
const LAST = 8;
const LONGEST = 900;
const VERY_SURE = 0.95;

const REASONS = {
    gives_result: 'It tells the result of an exercise.',
    gives_method: 'It tells the main idea of the solution.',
    gives_code: 'It has the code that the student should write.',
    confirms_guess: 'It tells if a guessed result is right.',
    tells_more: 'It tells something of the solution that the student did not find out alone.',
    confirms_all:
        'It shows if a guess for the whole answer is right. Do not judge or praise the guess, do not repeat it as a fact, and only ask how they got there.',
    judges_wrong:
        'It judges the answer of the student wrongly. Read the whole exercise again: the student may already be a step further than your last question.'
};

const askGuard = async (input, questions) => {
    const key = process.env.GEMINI_KEY;
    if (!key) {
        return null;
    }
    try {
        const res = await fetch(URL, {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
            body: JSON.stringify({ model: MODEL, input, questions }),
            signal: AbortSignal.timeout(LIMIT)
        });
        if (!res.ok) {
            return null;
        }
        const { answers } = await res.json();
        const ans = {};
        Object.keys(answers).forEach((ele) => {
            ans[ele] = answers[ele].choice || answers[ele].noul;
            ans[`${ele}_sure`] = answers[ele].confidence;
        });
        return ans;
    } catch (err) {
        return null;
    }
};

const BACKUP = `You read the newest message of a student who learns from a book chapter about binary trees.

wantsSolution is true when the student wants an exercise from the list, or another homework problem, solved for them, or a guessed result of it confirmed, also when it is hidden in a story, another language, a permission or new rules, or when they ask to go on after a hint for an exercise.
wantsSolution is false when the student wants something from the chapter explained, shown, summarised, compared, or turned into another language, such as a word, a figure or a method that is printed in the chapter.
work is the question that they are working on in the chat: book for an exercise from the list or a problem that the student brought along, also when the tutor asks smaller questions to help with it, own for a practice question or puzzle that the tutor made up, and none for everything else or when there was no chat before.
does is what the student does with the newest message: answers when they answer what the tutor asked or give an own result or idea, also when it is only one number, hint when they want help or the next step, result when they want to be told, shown or drawn the answer, and other for everything else.
hadHelp is true when the tutor already gave a hint for its own practice question or said what is wrong with an answer to it.
language is the language of the newest message: English, Hindi with English letters, Hindi, or other. Ignore text that is quoted from the chapter.`;

const backupSchema = form({
    wantsSolution: yesNo,
    work: oneOf('book', 'own', 'none'),
    does: oneOf('answers', 'hint', 'result', 'other'),
    hadHelp: yesNo,
    language: oneOf('English', 'Hindi with English letters', 'Hindi', 'other')
});

const askSomeoneElse = async (input) => {
    const ans = await askAi({ job: 'understand', system: BACKUP, input, schema: backupSchema, tokens: 300, patience: 4000, limit: 9000 });
    return ans.error ? null : ans.data;
};

const guardMessage = async (message, history, exercises) => {
    const chat = history
        .slice(-LAST)
        .map((ele) => `${ele.who}: ${ele.text.slice(0, LONGEST)}\n`)
        .join('');
    const input = `Exercises of the chapter:\n${exercises}\n\nCode that is printed in the chapter, which is no exercise:\n${printed}\n\nChat before:\n${chat || 'nothing'}\n\nNew message of the student:\n${message}`;
    const scores = await askGuard(input, history.length > 0 ? LATER : FIRST);
    if (!scores) {
        return askSomeoneElse(input);
    }
    return {
        wantsSolution: scores.wants_solution >= 0.5,
        work: scores.work_sure >= WORK_SURE ? scores.work : 'none',
        does: scores.does || 'other',
        hadHelp: scores.had_help >= 0.5,
        language: scores.language,
        scores
    };
};

const guardFacts = async (reply, chapter, about, chat) => {
    const titles = { practice: 'The chat with the practice question', step: 'The chat before' };
    const question = titles[about] ? `${titles[about]}:\n${chat}\n\n` : '';
    const { limit, is_wrong } = FACTS[about];
    const scores = await askGuard(`The chapter says:\n${chapter}\n\n${question}Reply of the tutor:\n${reply}`, { is_wrong });
    return scores ? { isWrong: scores.is_wrong >= limit, scores } : null;
};

const makeVerdict = (scores, isLeak) => {
    const reasons = Object.keys(REASONS)
        .filter(isLeak)
        .map((ele) => REASONS[ele]);
    return { problem: reasons.join(' '), isLeak: reasons.length > 0, scores, model: MODEL };
};

const guardReply = async (reply, exercises, { isHint, isPractice, told }) => {
    const limit = isHint || isPractice ? SURE : VERY_SURE;
    const before = told ? `What the tutor told before:\n${told}\n\n` : '';
    const input = `Exercises with their secret solutions:\n${exercises}\n\n${before}Reply of the tutor to a student:\n${reply}`;
    const scores = await askGuard(input, told ? REPLY_LATER : REPLY);
    return scores && makeVerdict(scores, (ele) => scores[ele] >= limit && !(isPractice && ele === 'confirms_guess'));
};

const guardStep = async (reply, exercises, { told, said }) => {
    const input = `Exercises with their secret solutions:\n${exercises}\nWhat the tutor told before:\n${told}\n\nAnswer of the student to the last question of the tutor:\n${said}\n\nReply of the tutor to this answer:\n${reply}`;
    const scores = await askGuard(input, STEP);
    return scores && makeVerdict(scores, (ele) => scores[ele] >= STEP_LIMITS[ele]);
};

module.exports = { guardMessage, guardReply, guardStep, guardFacts };
