const WHISPER = 'https://api.groq.com/openai/v1/audio/transcriptions';
const GEMINI = 'https://generativelanguage.googleapis.com/v1beta/interactions';
const LIMIT = 15000;
const ENDINGS = { webm: 'webm', ogg: 'ogg', mp4: 'm4a', mpeg: 'mp3', wav: 'wav' };

const findEnding = (type) => {
    const found = Object.keys(ENDINGS).find((ele) => type.startsWith(`audio/${ele}`));
    return found ? ENDINGS[found] : null;
};

const askWhisper = async (audio, type) => {
    const form = new FormData();
    form.append('file', new Blob([audio], { type }), `question.${findEnding(type)}`);
    form.append('model', 'whisper-large-v3-turbo');
    form.append('temperature', '0');

    const res = await fetch(WHISPER, {
        method: 'POST',
        headers: { authorization: `Bearer ${process.env.GROQ_KEY}` },
        body: form,
        signal: AbortSignal.timeout(LIMIT)
    });
    if (!res.ok) {
        throw new Error(`whisper: status ${res.status}`);
    }
    const { text } = await res.json();
    return text.trim();
};

const askGemini = async (audio, type) => {
    const res = await fetch(GEMINI, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_KEY },
        body: JSON.stringify({
            model: 'gemini-transcribe-1',
            store: false,
            input: [{ type: 'audio', mime_type: type.split(';')[0], data: audio.toString('base64') }]
        }),
        signal: AbortSignal.timeout(LIMIT)
    });
    if (!res.ok) {
        throw new Error(`gemini: status ${res.status}`);
    }
    const { output_text: text, steps = [] } = await res.json();
    if (text) {
        return text.trim();
    }
    return steps
        .flatMap((ele) => ele.content || [])
        .map((ele) => ele.text || '')
        .join('')
        .trim();
};

const listen = async (audio, type) => {
    const { GROQ_KEY, GEMINI_KEY } = process.env;
    const services = [
        { key: GROQ_KEY, ask: askWhisper, by: 'whisper' },
        { key: GEMINI_KEY, ask: askGemini, by: 'gemini' }
    ].filter((ele) => ele.key);
    const errors = [];

    for (const { ask, by } of services) {
        try {
            return { text: await ask(audio, type), by };
        } catch (err) {
            errors.push(err.message);
        }
    }
    return { error: errors.join(', ') || 'no key' };
};

module.exports = { listen, findEnding };
