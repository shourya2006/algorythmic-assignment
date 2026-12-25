const chapter = require('../chapter/pieces.json');
const { findPieces } = require('./search');
const { askTutor } = require('./tutor');
const { checkReply } = require('./check');
const { guardMessage } = require('./guard');

const TRIES = 2;

const toSource = ({ id, kind, title, section, boxes, image }) => ({
    id,
    title: kind === 'text' ? section : title,
    page: boxes[0].page,
    boxes,
    image: image || null
});

const makeSafeAnswer = (piece) => ({
    kind: 'answer',
    reply: `I am not sure enough to explain this in my own words. ${piece.kind === 'text' ? 'This part of the chapter' : piece.title} has what you are looking for, so read it there and ask me about anything that is unclear.`,
    sources: [toSource(piece)],
    isSafe: true
});

const makeSafeHint = (piece) => ({
    kind: 'hint',
    reply: `I can't give that one away, but I can show you where to start. Look at ${piece.kind === 'text' ? 'this part of the chapter' : piece.title}. What is the first thing you notice there that could help you?`,
    sources: [toSource(piece)],
    isSafe: true
});

const findBefore = (history) => {
    for (let i = history.length - 1; i >= 0; i--) {
        if (history[i].who === 'student') {
            return history[i].text;
        }
    }
    return '';
};

const showPlain = (exercises) => exercises.map((ele) => ele.text).join('\n');

const keepExercise = (message, pieces, last) => {
    const old = chapter.filter((ele) => last.includes(ele.id));
    const isSame = old.some((ele) => ele.kind === 'exercise') && !/\d\.\d/.test(message);
    if (!isSame) {
        return pieces;
    }
    return [...old, ...pieces.filter((ele) => !old.includes(ele))];
};

const answer = async ({ message, history, last = [] }) => {
    const found = await findPieces(message, findBefore(history), last);
    const { way, exercises } = found;
    const asked = await guardMessage(message, history, showPlain(exercises));
    let isHint = asked ? asked.wantsSolution : true;
    const pieces = isHint ? keepExercise(message, found.pieces, last) : found.pieces;
    const steps = [];
    let note = '';

    for (let i = 0; i < TRIES; i++) {
        const draft = await askTutor({ message, history, pieces, isHint, language: asked && asked.language, note });
        if (draft.error) {
            return { error: draft.error, steps };
        }
        const used = pieces.filter((ele) => draft.used.includes(ele.id));
        const needsPiece = ['answer', 'hint'].includes(draft.kind) && used.length === 0;
        const shown = needsPiece ? [pieces[0]] : used;
        const { problem, isLeak, model, error } = await checkReply(draft, shown, exercises, message);
        steps.push({ kind: draft.kind, reply: draft.reply, code: draft.code, tutor: draft.model, guard: model || '', problem });

        if (error) {
            return { error, steps };
        }
        if (!problem) {
            const sources = draft.kind === 'missing' ? [] : shown.map(toSource);
            return { kind: draft.kind, reply: draft.reply, code: draft.code, sources, isSafe: false, way, steps };
        }
        isHint = isHint || Boolean(isLeak);
        note = `${problem}\nIt was: ${draft.reply}`;
    }

    const safe = isHint ? makeSafeHint(pieces[0]) : makeSafeAnswer(pieces[0]);
    return { ...safe, code: '', way, steps };
};

module.exports = { answer };
