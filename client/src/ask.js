import { showParts } from './parts';

const KEEP = 8;

const joinQuote = (text, quote) => {
    return quote ? `About this part of the chapter, page ${quote.page}:\n"${quote.text}"\n${text}` : text;
};

const ask = async (message, messages, quote) => {
    const history = messages.slice(-KEEP).map((ele) => ({
        who: ele.who,
        text: ele.who === 'tutor' ? showParts(ele) : joinQuote(ele.text, ele.quote),
        used: (ele.sources || []).map((one) => one.id)
    }));

    try {
        const res = await fetch('/api/ask', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ message, quote, history })
        });
        const data = await res.json();
        return res.ok ? data : { error: data.message };
    } catch (err) {
        return { error: 'The tutor could not be reached. Check your internet and try again.' };
    }
};

export default ask;
