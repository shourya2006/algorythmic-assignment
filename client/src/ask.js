const KEEP = 8;

const ask = async (message, messages) => {
    const history = [];
    messages.slice(-KEEP).forEach(({ who, text }) => {
        history.push({ who, text });
    });

    let last = [];
    messages.forEach(({ sources }) => {
        if (sources && sources.length > 0) {
            last = sources.map((ele) => ele.id);
        }
    });

    try {
        const res = await fetch('/api/ask', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ message, history, last })
        });
        const data = await res.json();
        return res.ok ? data : { error: data.message };
    } catch (err) {
        return { error: 'The tutor could not be reached. Check your internet and try again.' };
    }
};

export default ask;
