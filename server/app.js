const express = require('express');
const { answer } = require('./answer');
const { isAllowed } = require('./limit');

const LONGEST = 1000;
const LAST = 8;

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '40kb' }));

const readHistory = (history) => {
    const ans = [];
    if (!Array.isArray(history)) {
        return ans;
    }
    history.slice(-LAST).forEach((ele) => {
        if (ele && typeof ele.text === 'string') {
            ans.push({ who: ele.who === 'student' ? 'student' : 'tutor', text: ele.text.slice(0, LONGEST) });
        }
    });
    return ans;
};

app.post('/api/ask', async (req, res) => {
    const { message, history, last } = req.body || {};

    if (typeof message !== 'string' || message.trim() === '') {
        return res.status(400).json({ message: 'Write a question first.' });
    }
    if (message.length > LONGEST) {
        return res.status(400).json({ message: 'That is too long. Try a shorter question.' });
    }
    if (!isAllowed(req.ip)) {
        return res.status(429).json({ message: 'That was a lot of questions at once. Wait a minute and ask again.' });
    }

    try {
        const ids = Array.isArray(last) ? last.filter((ele) => typeof ele === 'string') : [];
        const { error, kind, reply, code, sources, steps } = await answer({ message: message.trim(), history: readHistory(history), last: ids });
        if (error) {
            console.log('no reply:', error);
            return res.status(503).json({ message: 'The tutor needs a short rest because many people are asking. Try again in a minute.' });
        }
        steps.forEach((ele) => console.log(`${ele.kind} written by ${ele.tutor}, guarded by ${ele.guard || 'nobody'}: ${ele.problem || 'fine'}`));
        return res.status(200).json({ kind, reply, code, sources });
    } catch (err) {
        console.log(err);
        return res.status(500).json({ message: 'Something went wrong on our side. Ask again.' });
    }
});

app.use((err, req, res, next) => {
    return res.status(400).json({ message: 'That message could not be read. Try again.' });
});

module.exports = app;
