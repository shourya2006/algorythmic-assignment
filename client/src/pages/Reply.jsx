import Box from '../doodle/Box';

const KINDS = {
    answer: 'From the chapter',
    hint: 'Hint',
    missing: 'Not in this chapter',
    chat: ''
};

const showWords = (text) => text.split(/(`[^`]+`)/).map((ele, i) => {
    return ele.startsWith('`') && ele.endsWith('`') && ele.length > 2 ? <code key={i}>{ele.slice(1, -1)}</code> : ele;
});

const showText = (text) => text.split(/```\w*\n?/).map((part, i) => {
    if (part.trim() === '') {
        return null;
    }
    if (i % 2 === 1) {
        return <pre key={i}>{part.trimEnd()}</pre>;
    }
    return part.trim().split(/\n+/).map((ele, j) => <p key={`${i}-${j}`}>{showWords(ele)}</p>);
});

const namePages = ({ boxes }) => {
    const first = boxes[0].page;
    const last = boxes[boxes.length - 1].page;
    return first === last ? `Page ${first}` : `Pages ${first} and ${last}`;
};

const Reply = ({ message, open, onOpen, onGrow }) => {
    const { kind, text, code, sources } = message;
    const figure = sources.find((ele) => ele.image);

    return (
        <div className="reply">
            {KINDS[kind] && <span className={`kind ${kind}`}>{KINDS[kind]}</span>}
            {showText(text)}
            {code && <pre>{code}</pre>}
            {figure && <img className="figure" src={`/${figure.image}`} alt={`${figure.title} from the book`} onLoad={onGrow} />}
            <div className="sources">
                {sources.map((ele, i) => {
                    const isOpen = open && open.id === ele.id;
                    return (
                        <Box as="button" key={ele.id} className="source" seed={i + 11} color="var(--green)" fill={isOpen ? 'var(--mint)' : 'var(--paper)'} aria-pressed={Boolean(isOpen)} onClick={() => onOpen(ele)}>
                            {namePages(ele)}<small>{ele.title}</small>
                        </Box>
                    );
                })}
            </div>
        </div>
    );
};

export default Reply;
