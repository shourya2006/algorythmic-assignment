import { Fragment } from 'react';
import Box from '../doodle/Box';
import Icon from '../doodle/Icon';
import Drawing from '../doodle/Drawing';
import Code from './Code';
import Choice from './Choice';
import { readParts } from '../parts';
import { countLetters, cutParts } from '../live';
import useLive from '../useLive';

const KINDS = {
    answer: 'From the chapter',
    hint: 'Hint',
    step: 'Step by step',
    missing: 'Not in this chapter',
    chat: '',
    choice: 'Your choice'
};

const showInk = (text) =>
    text.split(/(\s+)/).map((ele, i) =>
        ele.trim() === '' ? (
            ele
        ) : (
            <span key={i} className="ink">
                {ele}
            </span>
        )
    );

const showWords = (text, isLive) =>
    text.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((ele, i) => {
        const show = isLive ? showInk : String;
        if (ele.startsWith('`') && ele.length > 2) {
            return <code key={i}>{show(ele.slice(1, -1))}</code>;
        }
        if (ele.startsWith('**') && ele.length > 4) {
            return <strong key={i}>{show(ele.slice(2, -2))}</strong>;
        }
        return <Fragment key={i}>{show(ele)}</Fragment>;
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

const showBlock = ({ kind, lines }, key, isLive) => {
    if (kind === 'text') {
        return <p key={key}>{showWords(lines[0], isLive)}</p>;
    }
    if (kind === 'title') {
        return (
            <p key={key}>
                <strong>{isLive ? showInk(lines[0]) : lines[0]}</strong>
            </p>
        );
    }
    const List = kind;
    return (
        <List key={key}>
            {lines.map((ele, i) => (
                <li key={i}>{showWords(ele, isLive)}</li>
            ))}
        </List>
    );
};

const showText = (text, isLive) =>
    text.split(/(```[\s\S]+?```)/).map((bit, i) => {
        const fence = bit.match(/^```([^\n`]*)\n([\s\S]+)```$/);
        if (fence) {
            return <Code key={i} language={fence[1].trim()} code={fence[2].trimEnd()} />;
        }
        return readBlocks(bit).map((ele, j) => showBlock(ele, `${i}-${j}`, isLive));
    });

const showPart = ({ title, text, tree, language, code }, i, isLive) => (
    <Fragment key={i}>
        {title && <h3 className="idea">{showWords(title, isLive)}</h3>}
        {showText(text, isLive)}
        {tree && <Drawing tree={tree} />}
        {code && <Code language={language} code={code} />}
    </Fragment>
);

const namePages = ({ boxes }) => {
    const pages = [...new Set(boxes.map((ele) => ele.page))];
    const last = pages[pages.length - 1];
    if (pages.length === 1) {
        return `Page ${last}`;
    }
    return `Pages ${pages[0]} ${pages.length === 2 ? 'and' : 'to'} ${last}`;
};

const Reply = ({ message, isNew, open, onOpen, onGrow, onPick }) => {
    const { kind, sources = [] } = message;
    const parts = readParts(message);
    const { count, isLive } = useLive(countLetters(parts), isNew, onGrow);
    const shown = isLive ? cutParts(parts, count) : parts;
    const figure = parts.some((ele) => ele.tree) ? null : sources.find((ele) => ele.image);

    const body = (
        <>
            {KINDS[kind] && <span className="kind">{KINDS[kind]}</span>}
            {shown.map((ele, i) => showPart(ele, i, isLive))}
            {figure && !isLive && <img className="figure" src={`/${figure.image}`} alt={`${figure.title} from the book`} onLoad={onGrow} />}
        </>
    );

    return (
        <div className={`reply is-${kind}`} aria-busy={isLive}>
            <span className="face">
                <Icon name="logo" size={24} />
            </span>
            <div className={`said ${isLive ? 'live' : ''} ${isNew ? 'fresh' : ''}`}>
                {['hint', 'step'].includes(kind) ? (
                    <Box className="note" color="var(--sun-line)" fill="var(--sun)" seed={4}>
                        {body}
                    </Box>
                ) : (
                    body
                )}
                {kind === 'choice' && onPick && !isLive && <Choice onPick={onPick} />}
                {sources.length > 0 && !isLive && (
                    <div className="sources">
                        {sources.map((ele, i) => {
                            const isOpen = Boolean(open) && open.id === ele.id;
                            return (
                                <Box
                                    as="button"
                                    type="button"
                                    key={ele.id}
                                    className="source"
                                    radius={12}
                                    seed={i + 11}
                                    color={isOpen ? 'var(--green)' : 'var(--line)'}
                                    fill={isOpen ? 'var(--mint)' : 'var(--paper)'}
                                    aria-pressed={isOpen}
                                    onClick={() => onOpen(ele)}
                                >
                                    <Icon name="book" size={18} />
                                    <span>{namePages(ele)}</span>
                                    <small>{ele.title}</small>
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
