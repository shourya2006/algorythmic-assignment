const QUESTION = 'Do you want another hint, or should I show you the answer?';

const wasOffered = (history) => {
    const last = history[history.length - 1];
    return Boolean(last) && last.who === 'tutor' && last.text.trim() === QUESTION;
};

const findStep = (asked, history) => {
    if (!asked) {
        return 'hint';
    }
    const { wantsSolution, practice, hadHelp } = asked;
    if (practice === 'answer') {
        if (wasOffered(history)) {
            return 'show';
        }
        return hadHelp ? 'offer' : 'hint';
    }
    if (practice === 'try') {
        return 'try';
    }
    return practice === 'hint' || wantsSolution ? 'hint' : 'free';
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
