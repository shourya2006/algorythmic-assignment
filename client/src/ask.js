const KEEP = 8;

const joinQuote = (text, quote) => {
    return quote ? `About this part of the chapter, page ${quote.page}:\n"${quote.text}"\n${text}` : text;
};

const ask = async (message, messages, quote) => {
    const history = [];
    messages.slice(-KEEP).forEach(({ who, text, code, quote: old }) => {
        history.push({ who, text: code ? `${text}\n${code}` : joinQuote(text, old) });
    });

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
