const { findPieces } = require('./search');
const { askTutor } = require('./tutor');
const { checkReply } = require('./check');

const TRIES = 2;

const toSource = ({ id, kind, title, section, boxes, image }) => ({
    id,
    title: kind === 'text' ? section : title,
    page: boxes[0].page,
    boxes,
    image: image || null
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

const answer = async ({ message, history }) => {
    const { way, pieces } = await findPieces(message, findBefore(history));
    const steps = [];
    let note = '';

    for (let i = 0; i < TRIES; i++) {
        const draft = await askTutor({ message, history, pieces, note });
        if (draft.error) {
            return { error: draft.error, steps };
        }
        const used = pieces.filter((ele) => draft.used.includes(ele.id));
        const needsPiece = ['answer', 'hint'].includes(draft.kind) && used.length === 0;
        const shown = needsPiece ? [pieces[0]] : used;
        const { problem, model, by, error } = await checkReply(draft, pieces);
        steps.push({ kind: draft.kind, reply: draft.reply, tutor: draft.model, checker: model || by || '', problem });

        if (error) {
            return { error, steps };
        }
        if (!problem) {
            const sources = draft.kind === 'missing' ? [] : shown.map(toSource);
            return { kind: draft.kind, reply: draft.reply, sources, isSafe: false, way, steps };
        }
        note = `${problem}\nIt was: ${draft.reply}`;
    }

    return { ...makeSafeHint(pieces[0]), way, steps };
};

module.exports = { answer };
