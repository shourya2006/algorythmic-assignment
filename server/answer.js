const allPieces = require('../chapter/pieces.json');
const { findPieces } = require('./search');
const { understand } = require('./understand');
const { askTutor } = require('./tutor');
const { checkReply } = require('./check');
const { guardMessage } = require('./guard');
const { findStep, makeOffer } = require('./practice');

const TRIES = 2;
const figures = allPieces.filter((ele) => ele.kind === 'diagram');
const allExercises = allPieces.filter((ele) => ele.kind === 'exercise');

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

const makeSafe = (piece, isHint, isStep) => {
    const isText = piece.kind === 'text';
    const name = isText ? 'this part of the chapter' : piece.title;
    const answer = `I am not sure enough to explain this in my own words. ${isText ? 'This part of the chapter' : piece.title} has what you are looking for, so read it there and ask me about anything that is unclear.`;
    const hint = `I can't give that one away, but I can show you where to start. Look at ${name}. What is the first thing you notice there that could help you?`;
    const step = `Thanks for your answer! I can't say more about it without giving the solution away, so check it yourself with ${name}. Does it fit what you see there?`;
    const reply = isStep ? step : isHint ? hint : answer;
    return {
        kind: isStep ? 'step' : isHint ? 'hint' : 'answer',
        reply,
        sources: [toSource(piece)],
        isSafe: true,
        code: '',
        parts: [{ title: '', text: reply, language: '', code: '' }]
    };
};

const putNamedFirst = ({ used, reply }) => {
    const names = reply.match(/Figure \d+\.\d+/g) || [];
    const named = figures.filter((ele) => names.includes(ele.title));
    return [...new Set([...named, ...used])];
};

const findTalked = (history) => {
    const ids = history.flatMap((ele) => ele.used || []);
    const names = history.flatMap((ele) => ele.text.match(/exercise \d+\.\d+/gi) || []).map((ele) => ele.toLowerCase());
    return allExercises.filter((ele) => ids.includes(ele.id) || names.includes(ele.title.toLowerCase()));
};

const showPlain = (exercises) => exercises.map((ele) => ele.text).join('\n');

const answer = async ({ message, history }) => {
    const meaning = await understand(message, history);
    const { way, scope, pieces: found, known, exercises: near } = await findPieces(meaning);
    const talked = findTalked(history);
    const exercises = [...new Set([...talked, ...near])];
    const asked = await guardMessage(message, history, showPlain(exercises));
    const step = findStep(asked, history);
    if (step === 'offer') {
        return { ...makeOffer(), way, meaning };
    }
    const isShown = step === 'show';
    const isPractice = isShown || step === 'try';
    const isStep = step === 'step';
    let isHint = step === 'hint';
    let pieces = [...new Set([...found, ...talked])];
    const steps = [];
    let note = '';

    for (let i = 0; i < TRIES; i++) {
        const draft = await askTutor({
            message,
            meaning,
            history,
            pieces,
            scope,
            known,
            isHint,
            isStep,
            isShown,
            language: asked && asked.language,
            note
        });
        if (draft.error) {
            return { error: draft.error, steps };
        }
        const { kind, reply, code, parts } = draft;
        const used = putNamedFirst(draft);
        pieces = [...new Set([...pieces, ...used])];
        const needsPiece = ['answer', 'hint', 'step'].includes(kind) && used.length === 0;
        const shown = needsPiece ? [pieces[0]] : used;
        const { problem, isLeak, model, error } = await checkReply(draft, {
            used: shown,
            found: pieces,
            near: exercises,
            message,
            history,
            isPractice,
            isStep
        });
        steps.push({ kind, reply, code, tutor: draft.model, guard: model || '', problem });

        if (error) {
            return { error, steps };
        }
        if (!problem) {
            const sources = kind === 'missing' ? [] : makeSources(shown);
            return { kind, reply, code, parts, sources, isSafe: false, way, meaning, steps };
        }
        isHint = isHint || Boolean(isLeak);
        note = `${problem}\nIt was: ${reply}\n${code}`;
    }

    return { ...makeSafe(pieces[0], isHint, isStep), way, meaning, steps };
};

module.exports = { answer, findTalked };
