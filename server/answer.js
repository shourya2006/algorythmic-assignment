const allPieces = require('../chapter/pieces.json');
const { findPieces } = require('./search');
const { understand } = require('./understand');
const { askTutor } = require('./tutor');
const { checkReply } = require('./check');
const { guardMessage } = require('./guard');
const { findStep, makeOffer } = require('./practice');

const TRIES = 2;
const figures = allPieces.filter((ele) => ele.kind === 'diagram');

const toSource = ({ id, kind, title, section, boxes, image }) => ({
    id,
    title: kind === 'text' ? section : title,
    page: boxes[0].page,
    boxes,
    image: image || null
});

const joinBoxes = (boxes) => {
    const sorted = [...boxes].sort((a, b) => a.page - b.page || a.top - b.top);
    const ans = [];
    sorted.forEach((ele) => {
        const last = ans[ans.length - 1];
        if (last && last.page === ele.page && ele.top - last.bottom < 1.5) {
            last.bottom = Math.max(last.bottom, ele.bottom);
        } else {
            ans.push({ ...ele });
        }
    });
    return ans;
};

const makeSources = (used) => {
    const ans = [];
    used.forEach((piece) => {
        const source = toSource(piece);
        const same = ans.find((ele) => ele.title === source.title);
        if (same) {
            same.boxes = joinBoxes([...same.boxes, ...source.boxes]);
            same.page = same.boxes[0].page;
        } else {
            ans.push(source);
        }
    });
    return ans;
};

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

const putNamedFirst = ({ used, reply }) => {
    const names = reply.match(/Figure \d+\.\d+/g) || [];
    const named = figures.filter((ele) => names.includes(ele.title));
    return [...new Set([...named, ...used])];
};

const showPlain = (exercises) => exercises.map((ele) => ele.text).join('\n');

const answer = async ({ message, history }) => {
    const meaning = await understand(message, history);
    const { way, scope, pieces: found, known, exercises } = await findPieces(meaning);
    const asked = await guardMessage(message, history, showPlain(exercises));
    const step = findStep(asked, history);
    if (step === 'offer') {
        return { ...makeOffer(), way, meaning };
    }
    const isShown = step === 'show';
    const isPractice = isShown || step === 'try';
    let isHint = step === 'hint';
    let pieces = found;
    const steps = [];
    let note = '';

    for (let i = 0; i < TRIES; i++) {
        const draft = await askTutor({ message, meaning, history, pieces, scope, known, isHint, isShown, language: asked && asked.language, note });
        if (draft.error) {
            return { error: draft.error, steps };
        }
        const used = putNamedFirst(draft);
        pieces = [...new Set([...pieces, ...used])];
        const needsPiece = ['answer', 'hint'].includes(draft.kind) && used.length === 0;
        const shown = needsPiece ? [pieces[0]] : used;
        const { problem, isLeak, model, error } = await checkReply(draft, { used: shown, found: pieces, near: exercises, message, history, isPractice });
        steps.push({ kind: draft.kind, reply: draft.reply, code: draft.code, tutor: draft.model, guard: model || '', problem });

        if (error) {
            return { error, steps };
        }
        if (!problem) {
            const sources = draft.kind === 'missing' ? [] : makeSources(shown);
            return { kind: draft.kind, reply: draft.reply, code: draft.code, parts: draft.parts, sources, isSafe: false, way, meaning, steps };
        }
        isHint = isHint || Boolean(isLeak);
        note = `${problem}\nIt was: ${draft.reply}\n${draft.code}`;
    }

    const safe = isHint ? makeSafeHint(pieces[0]) : makeSafeAnswer(pieces[0]);
    return { ...safe, code: '', parts: [{ title: '', text: safe.reply, language: '', code: '' }], way, meaning, steps };
};

module.exports = { answer };
