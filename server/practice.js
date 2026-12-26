const QUESTION = 'Do you want another hint, or should I show you the answer?';

const wasOffered = (history) => {
    const last = history[history.length - 1];
    return Boolean(last) && last.who === 'tutor' && last.text.trim() === QUESTION;
};

const findStep = (asked, history) => {
    if (!asked) {
        return 'hint';
    }
    const { wantsSolution, work, does, hadHelp } = asked;
    if (does === 'answers' && work !== 'none') {
        return work === 'own' ? 'try' : 'step';
    }
    if (does === 'result' && work === 'own') {
        if (wasOffered(history)) {
            return 'show';
        }
        return hadHelp ? 'offer' : 'hint';
    }
    const wantsHelp = work !== 'none' && ['hint', 'result'].includes(does);
    return wantsHelp || wantsSolution ? 'hint' : 'free';
};

const makeOffer = () => ({
    kind: 'choice',
    reply: QUESTION,
    code: '',
    parts: [{ title: '', text: QUESTION, tree: null, language: '', code: '' }],
    sources: [],
    isSafe: false,
    steps: []
});

module.exports = { findStep, makeOffer, QUESTION };
