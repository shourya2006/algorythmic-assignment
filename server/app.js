const express = require('express');
const { answer } = require('./answer');
const { isAllowed } = require('./limit');
const { listen, findEnding } = require('./voice');

const LONGEST = 1000;
const LONGEST_QUOTE = 1200;
const LONGEST_OLD = 6000;
const LAST = 8;

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '100kb' }));

const readHistory = (history) => {
    const ans = [];
    if (!Array.isArray(history)) {
        return ans;
    }
    history.slice(-LAST).forEach((ele) => {
        if (ele && typeof ele.text === 'string') {
            const used = Array.isArray(ele.used) ? ele.used : [];
            ans.push({ who: ele.who === 'student' ? 'student' : 'tutor', text: ele.text.slice(0, LONGEST_OLD), used });
        }
    });
    return ans;
};

const addQuote = (message, quote) => {
    if (!quote || typeof quote.text !== 'string' || quote.text.trim() === '') {
        return message;
    }
    const page = Number.isInteger(quote.page) ? `, page ${quote.page}` : '';
    return `About this part of the chapter${page}:\n"${quote.text.trim().slice(0, LONGEST_QUOTE)}"\n${message}`;
};

app.post('/api/ask', async (req, res) => {
    const { message, quote, history } = req.body || {};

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
        const { error, kind, reply, parts, sources, steps } = await answer({
            message: addQuote(message.trim(), quote),
            history: readHistory(history)
        });
        if (error) {
            console.log('no reply:', error);
            return res.status(503).json({ message: 'The tutor needs a short rest because many people are asking. Try again in a minute.' });
        }
        steps.forEach((ele) =>
            console.log(
                `${ele.kind} written by ${ele.tutor}, guarded by ${ele.guard || 'nobody'}: ${ele.problem ? `${ele.problem} It was: ${ele.reply}` : 'fine'}`
            )
        );
        return res.status(200).json({ kind, reply, parts, sources });
    } catch (err) {
        console.log(err);
        return res.status(500).json({ message: 'Something went wrong on our side. Ask again.' });
    }
});

app.post('/api/voice', express.raw({ type: 'audio/*', limit: '4mb' }), async (req, res) => {
    const type = req.headers['content-type'] || '';

    if (!Buffer.isBuffer(req.body) || req.body.length === 0 || !findEnding(type)) {
        return res.status(400).json({ message: 'That recording could not be read. Try again or type your question.' });
    }
    if (!isAllowed(`voice ${req.ip}`)) {
        return res.status(429).json({ message: 'That was a lot of recordings at once. Wait a minute or type your question.' });
    }

    const { error, text, by } = await listen(req.body, type);
    if (error) {
        console.log('not heard:', error);
        return res.status(503).json({ message: 'I could not listen just now. Try again or type your question.' });
    }
    if (text === '') {
        return res.status(422).json({ message: 'I did not hear anything. Try again a little closer to the microphone.' });
    }
    console.log(`heard by ${by}`);
    return res.status(200).json({ text });
});

app.use((err, req, res, next) => {
    return res.status(400).json({ message: 'That message could not be read. Try again.' });
});

module.exports = app;
