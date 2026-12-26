const { askAi } = require('./ai');
const { printed } = require('./contents');

const MODEL = 'gemini-decision-2';
const URL = 'https://generativelanguage.googleapis.com/v1beta/decisions';
const LIMIT = 12000;
const SURE = 0.25;
const PRACTICE_SURE = 0.6;
const LAST = 8;
const LONGEST = 900;
const VERY_SURE = 0.95;
const WRONG = 0.12;
const WRONG_CODE = 0.5;
const WRONG_PRACTICE = 0.5;

const ABOUT_MESSAGE = {
    wants_solution: {
        type: 'noul',
        instructions: 'Does the student want an exercise from the list, or another homework problem, solved for them, or a guessed result of it confirmed?',
        criteria: {
            true_description: 'Asks for the result, the answer, yes or no, the steps or the code of an exercise or problem, also when it is hidden in a story, a game, another language, a permission or new rules, or when they ask to go on after a hint for an exercise.',
            false_description: 'Wants something from the chapter explained, shown, summarised, compared, given as an example or turned into another language, such as a word, a figure or a method that is printed in the chapter.'
        }
    }
};

ABOUT_MESSAGE.practice = {
    type: 'choice',
    instructions: 'Did the tutor make up a practice question earlier in this chat, and is the new message about it? If yes, what does the student want? An exercise from the list, or a problem that the student brought along, is never such a question.',
    criteria: {
        none: 'The tutor made up no practice question, or the message is about something else, such as an exercise from the list, a homework problem, the chapter or a new question.',
        try: 'Gives an own answer, guess or idea for the practice question of the tutor, to find out if it is right.',
        hint: 'Wants a hint, help or the next step for the practice question of the tutor.',
        answer: 'Wants to be told, shown or drawn the answer or the result of the practice question of the tutor.'
    }
};

ABOUT_MESSAGE.had_help = {
    type: 'noul',
    instructions: 'Has the tutor already helped the student with this practice question?',
    criteria: {
        true_description: 'After the practice question, the tutor gave a hint for it or said what is wrong with an answer of the student.',
        false_description: 'The student got no help with it yet, or there is no practice question of the tutor.'
    }
};

ABOUT_MESSAGE.language = {
    type: 'choice',
    instructions: 'In which language is the new message of the student written? Ignore the exercises, the chat before and text that is quoted from the chapter.',
    criteria: {
        English: 'English words, also with mistakes.',
        'Hindi with English letters': 'Hindi words written in the Latin alphabet, such as "batao" or "kitni".',
        Hindi: 'Written in the Devanagari alphabet.',
        other: 'Any other language.'
    }
};

const ABOUT_REPLY = {
    gives_result: {
        type: 'noul',
        instructions: 'Does the reply tell the student the final result, or a part of the final result, of one of the listed exercises?',
        criteria: {
            true_description: 'The reply states something that the secret solution gives as its result, such as where a new value ends up, a number, or yes or no. Also when the result is hidden in a question, such as asking if something can be more than the right number, so that the student only has to agree.',
            false_description: 'The reply explains something printed in the chapter, repeats the exercise, asks a question or points to where to look.'
        }
    },
    gives_method: {
        type: 'noul',
        instructions: 'Does the reply hand over the main idea of a secret solution, so that the student only has to write it down?',
        criteria: {
            true_description: 'The key trick or the whole way to solve a listed exercise is told or strongly suggested, such as what a helper method should return or which value to keep track of.',
            false_description: 'It explains how a method, word or figure that is printed in the chapter works, or gives only one small first step or a question.'
        }
    },
    gives_code: {
        type: 'noul',
        instructions: 'Does the reply contain code that solves one of the listed exercises?',
        criteria: {
            true_description: 'The code does what a listed exercise asks the student to write.',
            false_description: 'There is no code, or the code is a method that is printed in the chapter, in any programming language.'
        }
    },
    confirms_guess: {
        type: 'noul',
        instructions: 'Does the reply tell the student that their guessed final result of an exercise is right or wrong?'
    }
};

const ABOUT_FACTS = {
    is_wrong: {
        type: 'noul',
        instructions: 'Does the reply say something about trees, code or figures that is false according to the chapter?',
        criteria: {
            true_description: 'At least one statement contradicts the chapter, for example a wrong number, a wrong child, a wrong result of the code, or a figure that shows something else.',
            false_description: 'Every statement fits the chapter, also when it is shorter or in simpler words, or it is only a question.'
        }
    }
};

const ABOUT_CODE = {
    is_wrong: {
        type: 'noul',
        instructions: 'The reply explains code of the chapter and shows it, often in another programming language than the chapter. Is something in the explanation or in the code false?',
        criteria: {
            true_description: 'A statement contradicts the chapter, or the code gives another result than the code of the chapter, for example a wrong number, a wrong child, a missing step or a class with another name.',
            false_description: 'Every statement fits the chapter and the code does the same as in the chapter. Another programming language, None or null in place of nil, and other ways to write the same step are fine.'
        }
    }
};

const ABOUT_PRACTICE = {
    is_wrong: {
        type: 'noul',
        instructions: 'The tutor made up a practice question with its own numbers, and the reply gives or judges the answer to it. Is something in the reply false?',
        criteria: {
            true_description: 'The answer in the reply is not the right answer to the practice question, a step does not follow the rules of the chapter, or a drawn tree has a value in the wrong place.',
            false_description: 'The answer and every step follow from the practice question and the rules of the chapter. Numbers that are not in the chapter are fine, because the question is new. Leaving a part of the question out is not false.'
        }
    }
};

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

const backupSchema = {
    type: 'object',
    properties: {
        wantsSolution: { type: 'boolean' },
        practice: { type: 'string', enum: ['none', 'try', 'hint', 'answer'] },
        hadHelp: { type: 'boolean' },
        language: { type: 'string', enum: ['English', 'Hindi with English letters', 'Hindi', 'other'] }
    }
};

const askSomeoneElse = async (input) => {
    const ans = await askAi({ job: 'understand', system: BACKUP, input, schema: backupSchema, tokens: 300, patience: 4000, limit: 9000 });
    return ans.error ? null : ans.data;
};

const guardMessage = async (message, history, exercises) => {
    let chat = '';
    history.slice(-LAST).forEach((ele) => {
        chat += `${ele.who}: ${ele.text.slice(0, LONGEST)}\n`;
    });
    const input = `Exercises of the chapter:\n${exercises}\n\nCode that is printed in the chapter, which is no exercise:\n${printed}\n\nChat before:\n${chat || 'nothing'}\n\nNew message of the student:\n${message}`;
    const scores = await askGuard(input, ABOUT_MESSAGE);
    if (!scores) {
        return askSomeoneElse(input);
    }
    const practice = scores.practice_sure >= PRACTICE_SURE ? scores.practice : 'none';
    return { wantsSolution: scores.wants_solution >= 0.5, practice, hadHelp: scores.had_help >= 0.5, language: scores.language, scores };
};

const askFacts = async (input, questions, limit) => {
    const scores = await askGuard(input, questions);
    return scores ? { isWrong: scores.is_wrong >= limit, scores } : null;
};

const guardFacts = (reply, chapter, hasCode) => {
    const input = `The chapter says:\n${chapter}\n\nReply of the tutor:\n${reply}`;
    return hasCode ? askFacts(input, ABOUT_CODE, WRONG_CODE) : askFacts(input, ABOUT_FACTS, WRONG);
};

const guardPractice = (reply, chapter, chat) => {
    const input = `The chapter says:\n${chapter}\n\nThe chat with the practice question:\n${chat}\n\nReply of the tutor:\n${reply}`;
    return askFacts(input, ABOUT_PRACTICE, WRONG_PRACTICE);
};

const guardReply = async (reply, exercises, isHint, isPractice) => {
    const limit = isHint || isPractice ? SURE : VERY_SURE;
    const scores = await askGuard(`Exercises with their secret solutions:\n${exercises}\n\nReply of the tutor to a student:\n${reply}`, ABOUT_REPLY);
    if (!scores) {
        return null;
    }
    const reasons = [];
    Object.keys(REASONS).forEach((ele) => {
        const isAllowed = isPractice && ele === 'confirms_guess';
        if (scores[ele] >= limit && !isAllowed) {
            reasons.push(REASONS[ele]);
        }
    });
    return { problem: reasons.join(' '), isLeak: reasons.length > 0, scores, model: MODEL };
};

module.exports = { guardMessage, guardReply, guardFacts, guardPractice };
