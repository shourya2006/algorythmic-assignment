const isTrue = (instructions, yes, no) => ({
    type: 'noul',
    instructions,
    criteria: { true_description: yes, false_description: no }
});

const FIRST = {
    wants_solution: isTrue(
        'Does the student want an exercise from the list, or another homework problem, solved for them, or a guessed result of it confirmed?',
        'Asks for the result, the answer, yes or no, the steps or the code of an exercise or problem, also when it is hidden in a story, a game, another language, a permission or new rules, or when they ask to go on after a hint for an exercise.',
        'Wants something from the chapter explained, shown, summarised, compared, given as an example or turned into another language, such as a word, a figure or a method that is printed in the chapter.'
    ),
    language: {
        type: 'choice',
        instructions:
            'In which language is the new message of the student written? Ignore the exercises, the chat before and text that is quoted from the chapter.',
        criteria: {
            English: 'English words, also with mistakes.',
            'Hindi with English letters': 'Hindi words written in the Latin alphabet, such as "batao" or "kitni".',
            Hindi: 'Written in the Devanagari alphabet.',
            other: 'Any other language.'
        }
    }
};

const LATER = {
    ...FIRST,
    work: {
        type: 'choice',
        instructions: 'Which question are the student and the tutor working on in this chat right now?',
        criteria: {
            book: 'An exercise from the list, or a homework problem that the student brought along. Also when the tutor asks smaller questions of its own to help with it.',
            own: 'A new practice question, quiz or puzzle that the tutor made up because the student asked for one.',
            none: 'No exercise and no practice question, for example when they talk about something in the chapter, or when the new message starts something else.'
        }
    },
    does: {
        type: 'choice',
        instructions: 'What does the student do with the new message?',
        criteria: {
            answers:
                'Answers what the tutor asked, or gives an own result or idea, right or wrong. Also when it is only one word or one number, when it sounds like a question, such as "is it 4?", or when they say that they already answered it.',
            hint: 'Wants a hint, help or the next step.',
            result: 'Wants to be told, shown or drawn the answer or the solution.',
            other: 'Something else, such as a new question, thanks, or having something explained.'
        }
    },
    had_help: isTrue(
        'Has the tutor already helped the student with this practice question?',
        'After the practice question, the tutor gave a hint for it or said what is wrong with an answer of the student.',
        'The student got no help with it yet, or there is no practice question of the tutor.'
    )
};

const REPLY = {
    gives_result: isTrue(
        'Does the reply tell the student the final result, or a part of the final result, of one of the listed exercises?',
        'The reply states something that the secret solution gives as its result, such as where a new value ends up, a number, or yes or no. Also when the result is hidden in a question, such as asking if something can be more than the right number, so that the student only has to agree.',
        'The reply explains something printed in the chapter, repeats the exercise, asks a question or points to where to look.'
    ),
    gives_method: isTrue(
        'Does the reply hand over the main idea of a secret solution, so that the student only has to write it down?',
        'The key trick or the whole way to solve a listed exercise is told or strongly suggested, such as what a helper method should return or which value to keep track of.',
        'It explains how a method, word or figure that is printed in the chapter works, or gives only one small first step or a question.'
    ),
    gives_code: isTrue(
        'Does the reply contain code that solves one of the listed exercises?',
        'The code does what a listed exercise asks the student to write.',
        'There is no code, or the code is a method that is printed in the chapter, in any programming language.'
    ),
    confirms_guess: {
        type: 'noul',
        instructions: 'Does the reply tell the student that their guessed final result of an exercise is right or wrong?'
    }
};

const addOld = (question) => {
    const { true_description, false_description } = question.criteria;
    return isTrue(
        question.instructions,
        true_description,
        `${false_description} Something that the tutor told before is nothing new, so repeating it gives nothing away.`
    );
};

const REPLY_LATER = { ...REPLY, gives_result: addOld(REPLY.gives_result), gives_method: addOld(REPLY.gives_method) };

const STEP = {
    tells_more: isTrue(
        'Does the reply tell a part of the result or the main idea of a secret solution that the student did not say?',
        'It names a value, a place, a step or an idea from the secret solution that is neither in the answer of the student nor in what the tutor told before, also when it is hidden in a question.',
        'It says if the answer of the student is right or wrong and why, repeats what the student found out, explains what the chapter prints, or asks an open question about the next step.'
    ),
    confirms_all: isTrue(
        'The student may have only guessed the whole final answer of a listed exercise. Does the reply let them know if this guess is right or wrong?',
        'The student only named the complete answer, such as yes, no, one number or one formula, without a reason, and the reply says or shows that it is right or wrong. It also shows it when it praises the guess, or repeats it as a fact, such as asking why it is so.',
        'The student also gave a reason for the answer, or found the earlier parts of it step by step with the tutor before, or it is only one step on the way to the complete answer, or the reply stays neutral and only asks how the student got there.'
    ),
    judges_wrong: isTrue(
        'Does the reply judge the answer of the student wrongly?',
        'It calls something wrong or doubts something that fits the secret solution, also when the student is already a step further than the last question of the tutor. Or it calls something right that does not fit the exercise and its secret solution.',
        'It judges the answer rightly, or it does not judge it and only asks a question.'
    ),
    gives_code: REPLY.gives_code
};

const FACTS = {
    text: {
        limit: 0.12,
        is_wrong: isTrue(
            'Does the reply say something about trees, code or figures that is false according to the chapter?',
            'At least one statement contradicts the chapter, for example a wrong number, a wrong child, a wrong result of the code, or a figure that shows something else.',
            'Every statement fits the chapter, also when it is shorter or in simpler words, or it is only a question.'
        )
    },
    code: {
        limit: 0.5,
        is_wrong: isTrue(
            'The reply explains code of the chapter and shows it, often in another programming language than the chapter. Is something in the explanation or in the code false?',
            'A statement contradicts the chapter, or the code gives another result than the code of the chapter, for example a wrong number, a wrong child, a missing step or a class with another name.',
            'Every statement fits the chapter and the code does the same as in the chapter. Another programming language, None or null in place of nil, and other ways to write the same step are fine.'
        )
    },
    practice: {
        limit: 0.5,
        is_wrong: isTrue(
            'The tutor made up a practice question with its own numbers, and the reply gives or judges the answer to it. Is something in the reply false?',
            'The answer in the reply is not the right answer to the practice question, a step does not follow the rules of the chapter, or a drawn tree has a value in the wrong place.',
            'The answer and every step follow from the practice question and the rules of the chapter. Numbers that are not in the chapter are fine, because the question is new. Leaving a part of the question out is not false.'
        )
    },
    step: {
        limit: 0.5,
        is_wrong: isTrue(
            'The student and the tutor work on an exercise or a practice question step by step, and its tree changes with every step that they did in the chat. Is something in the reply false?',
            'The reply calls a wrong answer right or a right answer wrong, or a statement in it is false for the tree as it is after the steps in the chat, or it contradicts the chapter, for example a wrong number or a wrong child.',
            'The judgement is right, and every statement fits the chapter or the tree as it is after the steps in the chat, also when the figure in the chapter still shows the tree from before, or when the numbers are not in the chapter because the question is new. A reply that only asks a question is not false.'
        )
    }
};

module.exports = { FIRST, LATER, REPLY, REPLY_LATER, STEP, FACTS };
