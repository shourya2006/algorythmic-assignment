const MODEL = 'models/gemini-embedding-001';
const URL = `https://generativelanguage.googleapis.com/v1beta/${MODEL}:batchEmbedContents`;
const SIZE = 768;
const LIMIT = 15000;

const joinPiece = ({ title, section, names = [], caption = '', lead = '', text }) => {
    return [title, section, names.join(', '), caption, lead, text].filter((ele) => ele !== '').join('\n');
};

const makeEven = (values) => {
    const length = Math.hypot(...values);
    return values.map((ele) => Math.round((ele / length) * 100000) / 100000);
};

const toVectors = async (texts, taskType) => {
    const key = process.env.GEMINI_KEY;
    if (!key) {
        return null;
    }
    const requests = texts.map((text) => ({
        model: MODEL,
        content: { parts: [{ text }] },
        taskType,
        outputDimensionality: SIZE
    }));

    try {
        const res = await fetch(URL, {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
            body: JSON.stringify({ requests }),
            signal: AbortSignal.timeout(LIMIT)
        });
        if (!res.ok) {
            return null;
        }
        const { embeddings } = await res.json();
        return embeddings.map((ele) => makeEven(ele.values));
    } catch (err) {
        return null;
    }
};

const compare = (a, b) => {
    let sum = 0;
    for (let i = 0; i < a.length; i++) {
        sum += a[i] * b[i];
    }
    return sum;
};

module.exports = { toVectors, joinPiece, compare };
