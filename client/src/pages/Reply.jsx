import { Fragment } from 'react';
import Box from '../doodle/Box';
import Icon from '../doodle/Icon';
import Code from './Code';
import { readParts } from '../parts';

const KINDS = {
    answer: 'From the chapter',
    hint: 'Hint',
    missing: 'Not in this chapter',
    chat: ''
};

const showWords = (text) => text.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((ele, i) => {
    if (ele.startsWith('`') && ele.length > 2) {
        return <code key={i}>{ele.slice(1, -1)}</code>;
    }
    if (ele.startsWith('**') && ele.length > 4) {
        return <strong key={i}>{ele.slice(2, -2)}</strong>;
    }
    return ele;
});

const readBlocks = (text) => {
    const blocks = [];
    text.split('\n').forEach((line) => {
        const last = blocks[blocks.length - 1];
        const point = line.match(/^\s*([-*]|\d+\.)\s+(.*)/);
        const title = line.match(/^#+\s+(.*)/);

        if (line.trim() === '') {
            return;
        }
        if (title) {
            blocks.push({ kind: 'title', lines: [title[1].replaceAll('**', '')] });
        } else if (point) {
            const kind = /\d/.test(point[1]) ? 'ol' : 'ul';
            if (last && last.kind === kind) {
                last.lines.push(point[2]);
            } else {
                blocks.push({ kind, lines: [point[2]] });
            }
        } else {
            blocks.push({ kind: 'text', lines: [line.trim()] });
        }
    });
    return blocks;
};

const showBlock = ({ kind, lines }, key) => {
    if (kind === 'text') {
        return <p key={key}>{showWords(lines[0])}</p>;
    }
    if (kind === 'title') {
        return <p key={key}><strong>{lines[0]}</strong></p>;
    }
    const List = kind;
    return <List key={key}>{lines.map((ele, i) => <li key={i}>{showWords(ele)}</li>)}</List>;
};

const showText = (text) => text.split(/(```[\s\S]+?```)/).map((bit, i) => {
    const fence = bit.match(/^```([^\n`]*)\n([\s\S]+)```$/);
    if (fence) {
        return <Code key={i} language={fence[1].trim()} code={fence[2].trimEnd()} />;
    }
    return readBlocks(bit).map((ele, j) => showBlock(ele, `${i}-${j}`));
});

const showPart = ({ text, language, code }, i) => (
    <Fragment key={i}>
        {showText(text)}
        {code && <Code language={language} code={code} />}
    </Fragment>
);

const namePages = ({ boxes }) => {
    const pages = [...new Set(boxes.map((ele) => ele.page))];
    if (pages.length === 1) {
        return `Page ${pages[0]}`;
    }
    return pages.length === 2 ? `Pages ${pages[0]} and ${pages[1]}` : `Pages ${pages[0]} to ${pages[pages.length - 1]}`;
};

const Reply = ({ message, open, onOpen, onGrow }) => {
    const { kind, sources = [] } = message;
    const figure = sources.find((ele) => ele.image);

    const body = (
        <>
            {KINDS[kind] && <span className="kind">{KINDS[kind]}</span>}
            {readParts(message).map(showPart)}
            {figure && <img className="figure" src={`/${figure.image}`} alt={`${figure.title} from the book`} onLoad={onGrow} />}
        </>
    );

    return (
        <div className={`reply is-${kind}`}>
            <span className="face"><Icon name="logo" size={24} /></span>
            <div className="said">
                {kind === 'hint' ? <Box className="note" color="var(--sun-line)" fill="var(--sun)" seed={4}>{body}</Box> : body}
                {sources.length > 0 && (
                    <div className="sources">
                        {sources.map((ele, i) => {
                            const isOpen = Boolean(open) && open.id === ele.id;
                            return (
                                <Box as="button" type="button" key={ele.id} className="source" radius={12} seed={i + 11} color={isOpen ? 'var(--green)' : 'var(--line)'} fill={isOpen ? 'var(--mint)' : 'var(--paper)'} aria-pressed={isOpen} onClick={() => onOpen(ele)}>
                                    <Icon name="book" size={18} /><span>{namePages(ele)}</span><small>{ele.title}</small>
                                </Box>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Reply;
