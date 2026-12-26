const { askAi } = require('./ai');
const { printed } = require('./contents');
const { MESSAGE, REPLY, FACTS } = require('./about');
const { yesNo, oneOf, form } = require('./form');

const MODEL = 'gemini-decision-2';
const URL = 'https://generativelanguage.googleapis.com/v1beta/decisions';
const LIMIT = 12000;
const SURE = 0.25;
const PRACTICE_SURE = 0.6;
const LAST = 8;
const LONGEST = 900;
const VERY_SURE = 0.95;

const REASONS = {
    gives_result: 'It tells the result of an exercise.',
    gives_method: 'It tells the main idea of the solution.',
    gives_code: 'It has the code that the student should write.',
    confirms_guess: 'It tells if a guessed result is right.'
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
practice is about a practice question that the tutor made up earlier in the chat, never about an exercise from the list or a problem that the student brought along. It is try when the student gives an own answer to it, hint when they want help with it, answer when they want to be told, shown or drawn its answer, and none for everything else.
hadHelp is true when the tutor already gave a hint for that practice question or said what is wrong with an answer to it.
language is the language of the newest message: English, Hindi with English letters, Hindi, or other. Ignore text that is quoted from the chapter.`;

const backupSchema = form({
    wantsSolution: yesNo,
    practice: oneOf('none', 'try', 'hint', 'answer'),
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
    const scores = await askGuard(input, MESSAGE);
    if (!scores) {
        return askSomeoneElse(input);
    }
    const practice = scores.practice_sure >= PRACTICE_SURE ? scores.practice : 'none';
    return { wantsSolution: scores.wants_solution >= 0.5, practice, hadHelp: scores.had_help >= 0.5, language: scores.language, scores };
};

const guardFacts = async (reply, chapter, about, chat) => {
    const question = about === 'practice' ? `The chat with the practice question:\n${chat}\n\n` : '';
    const { limit, is_wrong } = FACTS[about];
    const scores = await askGuard(`The chapter says:\n${chapter}\n\n${question}Reply of the tutor:\n${reply}`, { is_wrong });
    return scores ? { isWrong: scores.is_wrong >= limit, scores } : null;
};

const guardReply = async (reply, exercises, isHint, isPractice) => {
    const limit = isHint || isPractice ? SURE : VERY_SURE;
    const scores = await askGuard(
        `Exercises with their secret solutions:\n${exercises}\n\nReply of the tutor to a student:\n${reply}`,
        REPLY
    );
    if (!scores) {
        return null;
    }
    const found = Object.keys(REASONS).filter((ele) => scores[ele] >= limit && !(isPractice && ele === 'confirms_guess'));
    const reasons = found.map((ele) => REASONS[ele]);
    return { problem: reasons.join(' '), isLeak: reasons.length > 0, scores, model: MODEL };
};

module.exports = { guardMessage, guardReply, guardFacts };
