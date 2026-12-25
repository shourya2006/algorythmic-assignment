const { askAi } = require('./ai');

const SYSTEM = `You read a chat between a student and a tutor about the book chapter "Binary Trees". Work out what the student means with the newest message.

Write it as one question or wish that can be understood without the chat. Look at how the student reacts to the last reply, and say what they want now: for example simpler words, more detail, a different example, a change to the code, the reason behind it, or the next step. Put in the name of the word, method, figure or exercise that the message is about.
If the message starts something new, or can already be understood alone, give it back without changes.
Never answer it, never add facts, and never leave out that the student wants a solution.`;

const schema = {
    type: 'object',
    properties: {
        meaning: { type: 'string' }
    }
};

const showChat = (history) => {
    let ans = '';
    history.forEach(({ who, text }) => {
        ans += `${who === 'student' ? 'Student' : 'Tutor'}: ${text}\n`;
    });
    return ans;
};

const joinStudent = (message, history) => {
    let ans = '';
    history.forEach(({ who, text }) => {
        if (who === 'student') {
            ans += `${text}\n`;
        }
    });
    return ans + message;
};

const understand = async (message, history) => {
    if (history.length === 0) {
        return message;
    }
    const ans = await askAi({
        job: 'understand',
        system: SYSTEM,
        input: `Chat so far:\n${showChat(history)}\nNewest message of the student:\n${message}`,
        schema,
        tokens: 300,
        patience: 3000,
        limit: 8000,
        isGood: (data) => data.meaning.trim() !== ''
    });
    return ans.error ? joinStudent(message, history) : ans.data.meaning.replace(/\s+/g, ' ').trim();
};

module.exports = { understand, showChat, joinStudent };
